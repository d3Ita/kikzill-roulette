# -*- coding: utf-8 -*-
"""
Estampille une version sur les fichiers du projet.

    python outils/version.py 3.0.2

Pourquoi : un navigateur garde en cache les .css et .js. Sans marque de
version, OBS peut continuer a afficher l'ancienne roulette apres une mise
a jour. En ajoutant ?v=<version> aux balises <link> et <script>, l'adresse
change a chaque publication, donc le fichier est forcement recharge.

A lancer avant chaque publication. C'est la seule chose a faire.
"""
import io
import os
import re
import sys

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

PAGES = ["index.html", os.path.join("overlays", "warframe", "index.html")]
CONFIG = os.path.join("shared", "config.defaults.js")

# src="..." ou href="..." qui pointe vers un .css / .js du projet
LIEN = re.compile(r'((?:src|href)=")([^"]+\.(?:css|js))(\?v=[^"]*)?(")')


def estampiller(version):
    total = 0
    for page in PAGES:
        chemin = os.path.join(RACINE, page)
        texte = io.open(chemin, encoding="utf-8").read()

        def remplace(m):
            cible = m.group(2)
            if cible.startswith(("http://", "https://", "//")):
                return m.group(0)
            return m.group(1) + cible + "?v=" + version + m.group(4)

        neuf, n = LIEN.subn(remplace, texte)
        io.open(chemin, "w", encoding="utf-8", newline="\n").write(neuf)
        print("  %-36s %d fichier(s) marque(s)" % (page, n))
        total += n

    chemin = os.path.join(RACINE, CONFIG)
    texte = io.open(chemin, encoding="utf-8").read()
    neuf, n = re.subn(r'(version:\s*)"[^"]*"', r'\1"%s"' % version, texte)
    io.open(chemin, "w", encoding="utf-8", newline="\n").write(neuf)
    print("  %-36s version = %s" % (CONFIG, version))
    return total


if __name__ == "__main__":
    if len(sys.argv) != 2 or not re.match(r"^\d+\.\d+\.\d+$", sys.argv[1]):
        print("usage : python outils/version.py 3.0.2")
        sys.exit(1)
    print("Estampillage en %s" % sys.argv[1])
    print("%d references marquees." % estampiller(sys.argv[1]))
