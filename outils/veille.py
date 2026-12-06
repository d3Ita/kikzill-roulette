# -*- coding: utf-8 -*-
"""
Veille des nouvelles Warframes et des nouvelles armes.

    python outils/veille.py rapport
    python outils/veille.py ajouter armes Aeolak Astilla
    python outils/veille.py ajouter armes --tout
    python outils/veille.py ajouter frames Excalibur Narin

Pourquoi : les listes de data/ etaient tenues a la main. Entre deux mises
a jour du jeu, la roulette prenait du retard sans que personne ne le voie.

Le tri est STRUCTUREL : il s'appuie sur la categorisation du jeu, pas sur
une liste de noms a maintenir. C'est ce qui lui permet de tenir face aux
nouveautes que personne n'a encore vues. Les criteres sont juste en
dessous : c'est la qu'il faut venir le jour ou l'API change de forme.
"""
import argparse
import io
import json
import os
import re
import sys
import urllib.parse
import urllib.request

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

API = "https://api.warframestat.us"

# Les visuels. Chaque entree porte un champ `imageName` ; cette adresse
# redirige vers l'image correspondante, en 512x512. C'est plus fiable que
# `wikiaThumbnail`, absent d'un tiers des entrees.
IMAGES = "https://cdn.warframestat.us/img/"

# On se presente, sans jamais donner l'identite de qui que ce soit.
AGENT = "kikzill-roulette-veille/1.0"


# ------------------------------------------------------------------
# LE TRI. Tout ce qui suit a ete etabli en comparant l'API a la main.
# ------------------------------------------------------------------

# Warframes : la seule categorie qui contienne des frames jouables.
# Elle ecarte d'un coup Helminth (pas de categorie, ce n'est pas une
# frame), les Necramechs Bonewidow et Voidrig (MechSuits), et le doublon
# « Orion & Sirius » (SpecialItems) dont la vraie entree est
# « Sirius & Orion ».
FRAMES_CATEGORIE = {"Suits"}

# Armes : les trois categories d'armes de Warframe. Elle ecarte les amps
# d'operateur (OperatorAmps, par exemple Sirocco), qui ne sont pas des
# armes de Warframe.
ARMES_CATEGORIES = {"Pistols", "LongGuns", "Melee"}

# Les Zaws sont des armes modulaires : « Balla » est une lame, pas une
# arme. Tirer au sort un composant n'aurait aucun sens a l'ecran.
ARMES_TYPES_EXCLUS = {"Zaw Component"}

# Variantes : la roulette tire des armes de base. Une Prime ou une Kuva
# est la meme arme, et doublerait les chances de la voir sortir.
VARIANTES = (
    "Prime", "Umbra", "Wraith", "Vandal", "Prisma", "Kuva", "Tenet",
    "Mk1-", "Dex ", "Rakta", "Telos", "Secura", "Synoid", "Sancti",
    "Vaykor", "Carmine", "Ceti", "Mara ",
)

# Au-dela, on n'ajoute plus rien tout seul : un tel saut veut dire que le
# filtre est casse ou que l'API a change de forme, pas que Digital
# Extremes a sorti trente armes dans la semaine.
SEUIL_ALERTE = 30

# Les images tiennent dans ce carre, en gardant leurs proportions.
BOITE = 192

COTES = {
    "frames": {
        "label":   "Warframes",
        "api":     "/warframes",
        "data":    os.path.join("data", "warframes.js"),
        "variable": "warframes",
        "assets":  os.path.join("assets", "warframes"),
        "titre":   "LISTE DES WARFRAMES",
        "source":  "assets/warframes/",
    },
    "armes": {
        "label":   "armes",
        "api":     "/weapons",
        "data":    os.path.join("data", "armes-warframe.js"),
        "variable": "armesWarframe",
        "assets":  os.path.join("assets", "armes-warframe"),
        "titre":   "LISTE DES ARMES WARFRAME",
        "source":  "assets/armes-warframe/",
    },
}


# ------------------------------------------------------------------
# Lecture
# ------------------------------------------------------------------

def recuperer(chemin):
    """Interroge l'API. Leve une exception plutot que de rendre du vide :
    une veille qui echoue en silence ferait croire qu'il n'y a rien de
    nouveau, ce qui est exactement le contraire de son role."""
    requete = urllib.request.Request(API + chemin, headers={"User-Agent": AGENT})
    with urllib.request.urlopen(requete, timeout=90) as reponse:
        return json.loads(reponse.read().decode("utf-8"))


def aplatir(nom):
    """Pour comparer des noms ecrits differemment de part et d'autre :
    le projet ecrit « Sirius&Orion », l'API « Sirius & Orion »."""
    return re.sub(r"[\s&'-]+", "", nom).lower()


def est_variante(nom):
    return any(marque in nom for marque in VARIANTES)


def retenues(cote, brut):
    """Applique le tri structurel et rend {nom aplati: entree}."""
    gardees = {}
    for item in brut:
        nom = item.get("name") or ""
        if not nom or est_variante(nom):
            continue

        if cote == "frames":
            if item.get("productCategory") not in FRAMES_CATEGORIE:
                continue
        else:
            if item.get("productCategory") not in ARMES_CATEGORIES:
                continue
            if item.get("type") in ARMES_TYPES_EXCLUS:
                continue

        cle = aplatir(nom)
        # L'API sert parfois deux fois la meme entree : on garde la
        # premiere, elles ne different que par des champs annexes.
        gardees.setdefault(cle, item)
    return gardees


def lire_liste(chemin):
    """Les noms deja presents dans un data/*.js."""
    texte = io.open(os.path.join(RACINE, chemin), encoding="utf-8").read()
    corps = texte.split("= [", 1)[1].rsplit("]", 1)[0]
    return re.findall(r'"([^"]+)"', corps)


def ecrire_liste(cote, noms):
    """Reecrit un data/*.js dans le style du fichier : quatre noms par
    ligne, le compte dans l'en-tete. Un fichier genere qui ne ressemble
    pas a celui qu'il remplace rend toute relecture penible."""
    info = COTES[cote]
    noms = sorted(set(noms), key=lambda n: n.lower())

    lignes = []
    for debut in range(0, len(noms), 4):
        groupe = ", ".join('"%s"' % n for n in noms[debut:debut + 4])
        lignes.append("  " + groupe + ",")
    if lignes:
        lignes[-1] = lignes[-1].rstrip(",")

    contenu = (
        "/* ============================================================\n"
        "   KIKZILL ROULETTE — %s\n"
        "   ------------------------------------------------------------\n"
        "   Genere depuis %s : un nom = une image.\n"
        "   Pour ajouter une entree : depose l'image dans ce dossier\n"
        "   puis ajoute son nom (sans extension) dans la liste.\n"
        "   %d entrees.\n"
        "   ============================================================ */\n"
        "window.Kikzill = window.Kikzill || {};\n"
        "window.Kikzill.data = window.Kikzill.data || {};\n"
        "\n"
        "window.Kikzill.data.%s = [\n"
        "%s\n"
        "];\n"
    ) % (info["titre"], info["source"], len(noms), info["variable"], "\n".join(lignes))

    io.open(os.path.join(RACINE, info["data"]), "w",
            encoding="utf-8", newline="\n").write(contenu)


# ------------------------------------------------------------------
# Images
# ------------------------------------------------------------------

def convertir(octets, destination):
    """PNG du wiki -> .webp au format des images existantes.

    Trois voies, de la meilleure a la pire. Le projet lui-meme reste sans
    dependance : c'est un outil de maintenance, pas l'overlay. Si rien
    n'est disponible, on le dit au lieu de deposer une image qui
    detonnerait dans la roulette."""
    try:
        from PIL import Image
    except ImportError:
        return deporter_sur_cwebp(octets, destination)

    import tempfile
    with Image.open(io.BytesIO(octets)) as image:
        image = image.convert("RGBA")
        image.thumbnail((BOITE, BOITE), Image.LANCZOS)
        image.save(destination, "WEBP", quality=90, method=6)
    return True


def deporter_sur_cwebp(octets, destination):
    import shutil
    import subprocess
    import tempfile

    outil = shutil.which("cwebp")
    if not outil:
        return False

    with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as tmp:
        tmp.write(octets)
        source = tmp.name
    try:
        subprocess.run(
            [outil, "-quiet", "-q", "90", "-resize", str(BOITE), "0",
             source, "-o", destination],
            check=True)
        return True
    finally:
        os.unlink(source)


def image_de(item):
    """L'adresse du visuel d'une entree, ou None."""
    nom = item.get("imageName")
    if nom:
        return IMAGES + urllib.parse.quote(nom)
    return item.get("wikiaThumbnail")


def telecharger(url):
    requete = urllib.request.Request(url, headers={"User-Agent": AGENT})
    with urllib.request.urlopen(requete, timeout=90) as reponse:
        return reponse.read()


# ------------------------------------------------------------------
# Rapport
# ------------------------------------------------------------------

def comparer(cote):
    info    = COTES[cote]
    brut    = recuperer(info["api"])
    gardees = retenues(cote, brut)
    deja    = lire_liste(info["data"])
    plats   = {aplatir(n) for n in deja}

    nouveaux = sorted(
        (item["name"] for cle, item in gardees.items() if cle not in plats),
        key=lambda n: n.lower())

    # « Disparu » se mesure contre l'API ENTIERE, pas contre le tri :
    # sinon une variante gardee volontairement, comme ViperWraith,
    # ressortirait a chaque passage comme une anomalie.
    tous = {aplatir(x.get("name") or "") for x in brut}
    disparus = sorted(n for n in deja if aplatir(n) not in tous)

    return {"nouveaux": nouveaux, "disparus": disparus,
            "gardees": gardees, "deja": deja, "retenu": len(gardees)}


def rapport():
    souci = False
    for cote in ("frames", "armes"):
        info = COTES[cote]
        etat = comparer(cote)

        print("")
        print("--- %s ---" % info["label"])
        print("  dans le projet : %d" % len(etat["deja"]))
        print("  retenues par le tri : %d" % etat["retenu"])

        if etat["nouveaux"]:
            souci = True
            print("  NOUVEAU (%d) :" % len(etat["nouveaux"]))
            for nom in etat["nouveaux"]:
                image = image_de(etat["gardees"][aplatir(nom)]) or "(pas d'image)"
                print("    %-24s %s" % (nom, image))
        else:
            print("  rien de nouveau.")

        if etat["disparus"]:
            print("  PLUS DANS L'API (%d) : %s" % (
                len(etat["disparus"]), ", ".join(etat["disparus"])))

    return 1 if souci else 0


# ------------------------------------------------------------------
# Ajout
# ------------------------------------------------------------------

def ajouter(cote, demandes, tout=False, forcer=False):
    info = COTES[cote]
    etat = comparer(cote)

    if tout:
        demandes = etat["nouveaux"]
    if not demandes:
        print("Rien a ajouter.")
        return 0

    if len(demandes) > SEUIL_ALERTE and not forcer:
        print("STOP : %d entrees d'un coup, au-dela du seuil de %d."
              % (len(demandes), SEUIL_ALERTE), file=sys.stderr)
        print("Un tel saut veut dire que le filtre est casse ou que l'API a",
              file=sys.stderr)
        print("change de forme. Relis le rapport. Si c'est bien voulu, "
              "relance avec --forcer.", file=sys.stderr)
        return 2

    dossier = os.path.join(RACINE, info["assets"])
    ajoutes, rates = [], []

    for nom in demandes:
        item = etat["gardees"].get(aplatir(nom))
        if not item:
            rates.append((nom, "inconnu ou ecarte par le tri"))
            continue

        url = image_de(item)
        if not url:
            rates.append((nom, "pas d'image dans l'API"))
            continue

        cible = os.path.join(dossier, item["name"] + ".webp")
        try:
            if not convertir(telecharger(url), cible):
                rates.append((nom, "aucun convertisseur webp disponible"))
                continue
        except Exception as erreur:            # noqa: BLE001
            rates.append((nom, str(erreur)))
            continue

        ajoutes.append(item["name"])
        print("  + %s" % item["name"])

    if ajoutes:
        ecrire_liste(cote, etat["deja"] + ajoutes)
        print("%d %s ajoutees." % (len(ajoutes), info["label"]))

    for nom, raison in rates:
        print("  ! %-24s %s" % (nom, raison), file=sys.stderr)

    return 0 if not rates else 1


# ------------------------------------------------------------------

def main():
    analyseur = argparse.ArgumentParser(description=__doc__)
    sous = analyseur.add_subparsers(dest="commande", required=True)

    sous.add_parser("rapport", help="dit ce qui est nouveau, sans rien changer")

    ajout = sous.add_parser("ajouter", help="telecharge et met a jour data/")
    ajout.add_argument("cote", choices=sorted(COTES))
    ajout.add_argument("noms", nargs="*")
    ajout.add_argument("--tout", action="store_true",
                       help="toutes les nouveautes du rapport")
    ajout.add_argument("--forcer", action="store_true",
                       help="passe outre le seuil de %d" % SEUIL_ALERTE)

    args = analyseur.parse_args()
    if args.commande == "rapport":
        return rapport()
    return ajouter(args.cote, args.noms, args.tout, args.forcer)


if __name__ == "__main__":
    sys.exit(main())
