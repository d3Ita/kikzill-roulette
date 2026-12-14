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
dessous : c'est la qu'il faut venir le jour ou la source change de forme.
"""
import argparse
import io
import json
import lzma
import os
import re
import sys
import urllib.parse
import urllib.request

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# ------------------------------------------------------------------
# LA SOURCE : l'export public de Digital Extremes.
# ------------------------------------------------------------------
# On lisait api.warframestat.us, un miroir communautaire. Il est pratique
# — noms nettoyes, images servies toutes pretes — mais il est DERIVE de
# l'export officiel, et il ne se reconstruit que quand ses mainteneurs
# s'en occupent.
#
# Le 2026-12-14, cinq jours apres la sortie de la mise a jour Tau, le
# miroir ignorait encore Brysko, Dabormu, Rain & Shine et Vondar, quand
# l'export officiel les avait tous. Une veille en retard de cinq jours
# sur le jeu ne remplit pas son role.
#
# On lit donc la source, et on refait ici le nettoyage que le miroir
# faisait pour nous. C'est le prix a payer, il est paye juste en dessous.
BASE = "https://content.warframe.com/PublicExport"

# On se presente, sans jamais donner l'identite de qui que ce soit.
AGENT = "kikzill-roulette-veille/1.0"


# ------------------------------------------------------------------
# LE TRI. Tout ce qui suit a ete etabli en comparant l'export a la main.
# ------------------------------------------------------------------

# Warframes : la seule categorie qui contienne des frames jouables.
# Elle ecarte d'un coup les Archwings (SpaceSuits), les Necramechs
# Bonewidow et Voidrig (MechSuits), et le doublon « Orion & Sirius »
# (SpecialItems) dont la vraie entree est « Sirius & Orion ».
FRAMES_CATEGORIE = {"Suits"}

# Armes : les trois categories d'armes de Warframe. Elle ecarte les amps
# d'operateur, les armes de sentinelle et celles d'Archwing.
ARMES_CATEGORIES = {"Pistols", "LongGuns", "Melee"}

# L'export est BRUT : la ou le miroir communautaire servait 635 armes, il
# en sert 847, pieces detachees comprises. Ces trois marqueurs, lus dans
# le chemin interne (`uniqueName`), retirent 180 entrees qui ne sont pas
# des armes qu'on peut tirer au sort :
#
#   /Lotus/Types/        armes de compagnon, de vehicule, objets divers
#   OperatorAmplifiers   pieces d'amp d'operateur (Prism, Scaffold, Brace)
#   Modular              pieces d'armes modulaires : Zaws, Kitguns
#
# Le chemin interne plutot que le nom : « Balla » est une lame de Zaw et
# « Catchmoon » un canon de Kitgun, mais rien dans ces deux noms ne le
# dit. Le chemin, lui, le dit toujours.
ARMES_CHEMINS_EXCLUS = ("/Lotus/Types/", "OperatorAmplifiers", "Modular")

# Variantes : la roulette tire des armes de base. Une Prime ou une Kuva
# est la meme arme, et doublerait les chances de la voir sortir.
VARIANTES = (
    "Prime", "Umbra", "Wraith", "Vandal", "Prisma", "Kuva", "Tenet",
    "Mk1-", "Dex ", "Rakta", "Telos", "Secura", "Synoid", "Sancti",
    "Vaykor", "Carmine", "Ceti", "Mara ",
)

# Au-dela, on n'ajoute plus rien tout seul : un tel saut veut dire que le
# filtre est casse ou que l'export a change de forme, pas que Digital
# Extremes a sorti trente armes dans la semaine.
SEUIL_ALERTE = 30

# Les images tiennent dans ce carre, en gardant leurs proportions.
BOITE = 192

COTES = {
    "frames": {
        "label":    "Warframes",
        "manifeste": "ExportWarframes_en.json",
        "cle":       "ExportWarframes",
        "data":    os.path.join("data", "warframes.js"),
        "variable": "warframes",
        "assets":  os.path.join("assets", "warframes"),
        "titre":   "LISTE DES WARFRAMES",
        "source":  "assets/warframes/",
    },
    "armes": {
        "label":    "armes",
        "manifeste": "ExportWeapons_en.json",
        "cle":       "ExportWeapons",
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

def _telecharger_brut(url):
    """Leve une exception plutot que de rendre du vide : une veille qui
    echoue en silence ferait croire qu'il n'y a rien de nouveau, ce qui
    est exactement le contraire de son role."""
    requete = urllib.request.Request(url, headers={"User-Agent": AGENT})
    with urllib.request.urlopen(requete, timeout=90) as reponse:
        return reponse.read()


def index_export():
    """La liste des manifestes publies, avec l'empreinte du jour.

    Le fichier est un flux LZMA_ALONE sans marqueur de fin : Python
    refuse de le decompresser et rend « Corrupt input data ». On declare
    donc la taille inconnue (les huit octets de taille passes a 0xFF) et
    on garde ce qui sort avant l'erreur de fin de flux, qui est tout le
    contenu. C'est le contournement d'usage pour ces flux-la."""
    brut = _telecharger_brut(BASE + "/index_en.txt.lzma")
    truque = brut[:5] + b"\xff" * 8 + brut[13:]
    decompresseur = lzma.LZMADecompressor(format=lzma.FORMAT_ALONE)
    try:
        sortie = decompresseur.decompress(truque)
    except lzma.LZMAError:
        sortie = b""
    if not sortie:
        raise RuntimeError("index de l'export illisible")

    lignes = [l for l in sortie.decode("utf-8", "replace").splitlines() if l.strip()]
    return {l.split("!")[0]: l for l in lignes}


def manifeste(nom_fichier, cle):
    """Un manifeste de l'export, par son nom court (l'empreinte change a
    chaque publication, on la lit dans l'index).

    strict=False : ces fichiers contiennent des caracteres de controle
    bruts dans les descriptions, que le JSON interdit. Le parseur strict
    s'arrete dessus ; nous n'avons besoin que des noms et des chemins."""
    url = BASE + "/Manifest/" + urllib.parse.quote(nom_fichier, safe="!+-_.~")
    texte = _telecharger_brut(url).decode("utf-8", "replace")
    return json.loads(texte, strict=False).get(cle, [])


def recuperer(cote):
    info = COTES[cote]
    return manifeste(index_export()[info["manifeste"]], info["cle"])


def nettoyer_nom(nom):
    """L'export etiquette certains noms : « <ARCHWING> Veritux ». Le
    miroir communautaire retirait ces etiquettes ; sans ce nettoyage,
    treize armes deja presentes dans le projet ressortaient a chaque
    passage comme disparues."""
    return re.sub(r"^<[^>]*>\s*", "", nom or "").strip()


def aplatir(nom):
    """Pour comparer des noms ecrits differemment de part et d'autre :
    le projet ecrit « Sirius&Orion », l'export « Sirius & Orion »."""
    return re.sub(r"[\s&'-]+", "", nom).lower()


def est_variante(nom):
    """Sans tenir compte de la casse : le projet notait « Mk1- » quand
    l'export ecrit « MK1- », et les cinq MK1 passaient au travers."""
    bas = nom.lower()
    return any(marque.lower() in bas for marque in VARIANTES)


def retenues(cote, brut):
    """Applique le tri structurel et rend {nom aplati: entree}.

    L'entree rendue porte son nom NETTOYE : tout ce qui suit (comparaison,
    nom du fichier image, ecriture dans data/) doit voir le meme nom que
    le projet, pas l'etiquette interne de l'export."""
    gardees = {}
    for item in brut:
        nom = nettoyer_nom(item.get("name"))
        if not nom or est_variante(nom):
            continue

        if cote == "frames":
            if item.get("productCategory") not in FRAMES_CATEGORIE:
                continue
        else:
            if item.get("productCategory") not in ARMES_CATEGORIES:
                continue
            chemin = item.get("uniqueName") or ""
            if any(marque in chemin for marque in ARMES_CHEMINS_EXCLUS):
                continue

        cle = aplatir(nom)
        # L'export sert parfois deux fois la meme entree (Mausolon y est
        # trois fois) : on garde la premiere, elles ne different que par
        # des champs annexes.
        gardees.setdefault(cle, dict(item, name=nom))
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
    """PNG de l'export -> .webp au format des images existantes.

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


# Le miroir communautaire servait les images sur une adresse construite a
# partir d'un champ `imageName`. L'export, lui, tient un manifeste a part
# qui associe chaque chemin interne a sa texture. On le lit une fois pour
# toute la session : il pese 20 000 entrees, c'est une requete, pas une
# par image.
_TEXTURES = None


def textures():
    global _TEXTURES
    if _TEXTURES is None:
        entrees = manifeste(index_export()["ExportManifest.json"], "Manifest")
        _TEXTURES = {e.get("uniqueName"): e.get("textureLocation") for e in entrees}
    return _TEXTURES


def image_de(item):
    """L'adresse du visuel d'une entree, ou None.

    Les icones de boutique sont en PNG 512x512 a fond transparent, soit
    exactement ce que convertir() attend en entree."""
    chemin = textures().get(item.get("uniqueName"))
    if not chemin:
        return None
    return BASE + urllib.parse.quote(chemin, safe="/!+-_.~")


def telecharger(url):
    requete = urllib.request.Request(url, headers={"User-Agent": AGENT})
    with urllib.request.urlopen(requete, timeout=90) as reponse:
        return reponse.read()


# ------------------------------------------------------------------
# Rapport
# ------------------------------------------------------------------

def comparer(cote):
    info    = COTES[cote]
    brut    = recuperer(cote)
    gardees = retenues(cote, brut)
    deja    = lire_liste(info["data"])
    plats   = {aplatir(n) for n in deja}

    nouveaux = sorted(
        (item["name"] for cle, item in gardees.items() if cle not in plats),
        key=lambda n: n.lower())

    # « Disparu » se mesure contre l'export ENTIER, pas contre le tri :
    # sinon une variante gardee volontairement, comme ViperWraith,
    # ressortirait a chaque passage comme une anomalie. Les noms y sont
    # nettoyes pour la meme raison qu'ailleurs : « <ARCHWING> Veritux »
    # et « Veritux » doivent se reconnaitre.
    tous = {aplatir(nettoyer_nom(x.get("name"))) for x in brut}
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
            print("  PLUS DANS L'EXPORT (%d) : %s" % (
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
        print("Un tel saut veut dire que le filtre est casse ou que l'export a",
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
            rates.append((nom, "pas d'image dans l'export"))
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
