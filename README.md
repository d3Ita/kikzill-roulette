<p align="center">
  <img src="docs/logo.png" alt="" width="200">
</p>

<h1 align="center">Kikzill Roulette</h1>

<p align="center">
  <strong>Des roulettes de tirage au sort pour OBS, en place en deux minutes.</strong><br>
  Un lien a ouvrir, quelques reponses, une adresse a coller dans OBS.<br>
  Rien a telecharger, rien a installer, aucun fichier a modifier.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/version-3.8.0-35c8f0" alt="Version 3.8.0">
  <img src="https://img.shields.io/badge/installation-aucune-2ea043" alt="Aucune installation">
  <img src="https://img.shields.io/badge/OBS-28%2B-302E31?logo=obsstudio&logoColor=white" alt="OBS Studio 28 ou plus">
  <img src="https://img.shields.io/badge/Twitch-chat-9146FF?logo=twitch&logoColor=white" alt="Twitch">
  <br>
  <img src="https://img.shields.io/badge/Warframe-65%20warframes%20%C2%B7%20288%20armes-1b6ca8" alt="65 Warframes et 288 armes">
  <img src="https://img.shields.io/badge/-HTML-E34F26?logo=html5&logoColor=white" alt="HTML">
  <img src="https://img.shields.io/badge/-CSS-1572B6?logo=css&logoColor=white" alt="CSS">
  <img src="https://img.shields.io/badge/-JavaScript-F7DF1E?logo=javascript&logoColor=black" alt="JavaScript">
  <img src="https://img.shields.io/badge/d%C3%A9pendances-0-555" alt="Aucune dependance">
</p>

<p align="center">
  <a href="https://d3ita.github.io/kikzill-roulette/"><strong>Mettre en place ma roulette</strong></a> ·
  <a href="#les-trois-modes">Les trois modes</a> ·
  <a href="#lancer-la-roulette">Declencher</a> ·
  <a href="#mode-test">Mode test</a> ·
  <a href="#ajouter-une-warframe-ou-une-arme">Ajouter une entree</a> ·
  <a href="#ajouter-un-jeu">Ajouter un jeu</a> ·
  <a href="#les-reglages-dans-ladresse">Reglages</a> ·
  <a href="#questions-frequentes">FAQ</a>
</p>

<p align="center">
  <img src="docs/apercu.png" alt="La roulette en cours : un rail de Warframes et un rail d'armes, chacun arrete sur son gagnant encadre d'or">
</p>

<p align="center"><em>Le fond est transparent dans OBS : seul le bandeau se voit, par-dessus ton jeu.</em></p>

---

## En deux minutes

<table>
<tr>
<td width="33%" valign="top">

**1. Ouvre le lien**

[**d3ita.github.io/kikzill-roulette**](https://d3ita.github.io/kikzill-roulette/)

L'assistant pose quelques questions : ta chaine, comment tu veux lancer la roulette, ce qu'elle doit tirer.

</td>
<td width="33%" valign="top">

**2. Copie l'adresse**

Il fabrique une adresse qui contient tous tes reglages. Un bouton **Tester maintenant** te montre le resultat avant d'aller plus loin.

</td>
<td width="33%" valign="top">

**3. Colle dans OBS**

**+** → **Navigateur**, l'adresse dans le champ **URL**, **1920 x 1080**.

C'est fini. Tu n'y retoucheras plus jamais.

</td>
</tr>
</table>

> **Ne coche pas « Fichier local »** dans OBS. Ce champ ne sait pas lire une adresse avec des reglages : c'est le champ **URL** qu'il faut remplir.

## Pourquoi comme ca

La plupart des overlays de ce genre demandent de telecharger un dossier, de le ranger quelque part, puis d'ouvrir un fichier de code pour y ecrire sa chaine et son jeton. Une erreur de virgule, et l'ecran reste noir sans rien expliquer.

Ici, **tes reglages voyagent dans l'adresse de ta source OBS**. Il n'y a aucun fichier a editer, donc rien a casser. Et comme la page est hebergee, une correction arrive chez tout le monde sans que personne ait a retelecharger quoi que ce soit.

| | Kikzill Roulette | Un overlay classique |
|---|---|---|
| Installation | un lien | telecharger, dezipper, ranger |
| Reglages | des questions en francais | editer un fichier `.js` |
| Jeton Twitch | facultatif | souvent obligatoire |
| Mise a jour | automatique | retelecharger |
| Si le jeton expire | la roulette continue, sans parler | la roulette s'arrete |

## Les trois modes

Un overlay, trois facons de tirer. L'assistant te donne l'adresse correspondante.

| Mode | Ce qu'il tire | Adresse |
|---|---|---|
| **Warframe seule** | une Warframe parmi 65 | `…/overlays/warframe/index.html?mode=warframe` |
| **Arme seule** | une arme parmi 288 | `…?mode=arme` |
| **Warframe + arme** | les deux, l'une apres l'autre | `…?mode=duo` |

Les trois peuvent tourner **en meme temps** dans OBS, chacune dans sa source — a condition de donner une **phrase declencheuse differente** a chacune. L'assistant te previent si deux phrases risquent de se confondre.

## Lancer la roulette

Deux facons, au choix dans l'assistant.

**Avec une recompense de points de chaine.** Un viewer depense ses points, le robot de ta chaine l'annonce dans le chat, la roulette part. Tu donnes le nom exact de ta recompense et tu choisis le robot qui l'annonce (Own3D, StreamElements, Nightbot, Streamlabs, Moobot, ou un autre).

**Avec une commande dans le chat.** Tu ecris `!roulette` et c'est parti. Tu peux autoriser tes moderateurs. Le proprietaire de la chaine peut toujours la lancer.

> Si la roulette ne part pas, c'est presque toujours que le robot n'ecrit pas la phrase attendue. Regarde ce qu'il ecrit vraiment dans ton chat et recopie-le dans l'assistant, bloc **« Regle la phrase a la main »**.

## Le jeton Twitch est facultatif

Sans rien renseigner, la roulette **lit** le chat, se declenche et affiche le resultat a l'ecran. Elle n'ecrit simplement pas de message. Pour la plupart des chaines, c'est suffisant, et il n'y a donc aucun jeton a gerer.

Si tu veux qu'elle annonce le resultat dans le chat, donne-lui un compte et son jeton. Un bouton **Verifier la connexion** te dit tout de suite si ca marche.

Et si ce jeton cesse un jour d'etre accepte — mot de passe Twitch change, autorisation retiree — **la roulette ne s'arrete pas** : elle repasse toute seule en lecture seule. Elle continue a tirer au sort et a afficher le resultat, elle perd seulement la parole.

Et elle te le dit : un bandeau discret apparait quelques secondes dans un coin de l'overlay pour expliquer pourquoi le chat est devenu muet. Il ne montre jamais le jeton, et il s'efface tout seul.

## Mode test

Ajoute `&test=1` a l'adresse d'un overlay :

```
…/overlays/warframe/index.html?mode=duo&chaine=ma_chaine&test=1
```

Tu obtiens un bouton **Tester l'animation**, aucun temps mort entre deux essais, et **aucune connexion au chat** : rien ne part sur ta chaine. Ajoute `&chat=1` pour forcer la connexion et verifier toute la chaine.

Dans un navigateur le fond est blanc : c'est normal, l'overlay est transparent pour OBS.

## Ajouter une Warframe ou une arme

Le plus souvent, tu n'as rien a faire : une veille hebdomadaire suit l'export public de Digital Extremes et ajoute les nouvelles armes toute seule. Les nouvelles Warframes, elles, ouvrent une issue et attendent ton accord — elles sont rares, tres visibles a l'ecran, et c'est la que la source s'est deja montree trompeuse.

```
python outils/veille.py rapport                  # ce qui est nouveau
python outils/veille.py ajouter frames Narin     # ajoute une Warframe
```

Le script telecharge l'image, la convertit en WebP a la bonne taille et met a jour `data/`. Il refuse d'ajouter plus de 30 entrees d'un coup sans `--forcer` : un tel saut signale un filtre casse, pas une avalanche de nouveautes.

**A la main**, si tu preferes :

1. Depose l'image dans `assets/warframes/` ou `assets/armes-warframe/` — **WebP**, fond transparent, environ 192 px de cote.
2. Ajoute son nom dans `data/warframes.js` ou `data/armes-warframe.js`.

Le nom du fichier doit etre **exactement** le nom de l'entree : `Excalibur` → `assets/warframes/Excalibur.webp`. Une image manquante n'arrete pas la roulette : la case reste vide et la console le signale.

Les visuels proviennent du wiki Warframe et appartiennent a Digital Extremes.

## Ajouter un jeu

Quatre choses, sans toucher a la mecanique :

| | |
|---|---|
| `assets/<jeu>/` | les images |
| `data/<jeu>.js` | les noms, dans `window.Kikzill.data.<liste>` |
| `games/<jeu>.js` | les sources et les modes (copie `games/warframe.js`) |
| `overlays/<jeu>/index.html` | copie celui de Warframe, change la derniere ligne en `Kikzill.mount("<jeu>", { root: "../../" })` |

L'assistant et les modes se mettent a jour tout seuls.

## Les reglages dans l'adresse

L'assistant les ecrit pour toi, mais rien n'empeche de les ajuster a la main.

| Reglage | Ce que c'est |
|---|---|
| `mode` | `warframe`, `arme` ou `duo` |
| `chaine` | la chaine a ecouter |
| `phrase` | la phrase a reperer dans le chat |
| `qui` | comptes autorises en plus du proprietaire, separes par des virgules |
| `mods` | `1` pour autoriser tous les moderateurs |
| `message` | le message annonce ; `{warframe}` et `{arme}` sont remplaces par le resultat |
| `tempsmort` | attente entre deux tirages, en minutes |
| `duree` | duree de la rotation, en secondes |
| `suspense` | attente entre deux rails, en secondes |
| `affichage` | duree d'affichage du resultat, en secondes |
| `test` | `1` pour le bouton de test, sans connexion au chat |

Deux reglages ne sont **pas** dans cette moitie de l'adresse. Ils se placent apres un `#` :

| Reglage | Ce que c'est |
|---|---|
| `bot` | le compte qui ecrit dans le chat |
| `jeton` | son jeton OAuth |

Un navigateur n'envoie jamais au serveur ce qui suit le `#`. Tout ce qui est avant part dans la requete et se retrouve dans les journaux d'acces de l'hebergeur ; ce qui est apres reste sur ta machine. C'est la raison pour laquelle le flux OAuth de Twitch renvoie lui-meme ses jetons dans un fragment. L'assistant s'en occupe tout seul : copie simplement l'adresse en entier.

Pour fixer des valeurs par defaut communes a plusieurs overlays, copie `shared/config.exemple.js` en `shared/config.js`. Ce fichier n'est pas suivi par git, et l'adresse l'emporte sur lui.

## Comment c'est construit

Du HTML, du CSS et du JavaScript, sans compilation ni dependance. Un seul fichier exterieur : [tmi.js](https://tmijs.com/), pour parler a Twitch.

```
index.html                 l'assistant : questions -> adresse a coller dans OBS
shared/
  config.defaults.js       reglages d'usine
  config.exemple.js        modele du fichier de reglages personnel
  settings.js              fusionne usine < fichier < adresse de la page
  roulette.js              un rail de defilement
  overlay.js               le panneau et le deroulement d'un tirage
  mount.js                 jeu + mode -> overlay
  twitch.js                lien avec le chat
  hub.js                   l'assistant
  css/                     tokens.css (couleurs, tailles), overlay.css, hub.css
  polices/                 la police, servie depuis le depot (licence OFL)
games/warframe.js          les sources et les modes du jeu
data/                      les noms tirables
assets/                    les images, en WebP
assets/habillage/          les textures du panneau
overlays/warframe/         l'overlay, pour les trois modes
outils/version.py          estampille une version avant publication
```

Quelques choix, pour que ca tienne sur une source OBS :

- **Le gagnant est tire avant l'animation**, puis le train est anime pour atterrir dessus. Le tirage est uniforme sur toute la liste, et rien n'est mesure dans le DOM pendant le defilement.
- **Le train n'affiche qu'un echantillon** de la liste : 488 wagons au lieu de 864 pour les 288 armes, pour un defilement identique a l'oeil.
- **Images en WebP** : 70 Mo d'images d'origine ramenes a 3,3 Mo.
- **La police est dans le depot**, pas sur un CDN : une source OBS qui demarre avant le reseau affichait la roulette dans la police de secours le temps du chargement. 40 Ko pour quatre graisses.
- **Les noms longs se coupent aux mots** : « FuraxWraith » est un seul mot pour le navigateur, qui ne pouvait que le trancher n'importe ou ou le reduire jusqu'a l'illisible. On lui indique ou sont les mots, et le nom passe a la ligne en gardant sa taille. Les 484 noms tiennent en pleine taille, aucun ne deborde.
- **C'est un bandeau, pas un panneau** : retour d'usage, un panneau centre de 900 px masquait l'essentiel du jeu pendant pres d'une minute. L'overlay prend maintenant toute la largeur et environ 170 px de haut — un sixieme de l'image au lieu des quatre cinquiemes — et se colle au bord haut ou bas (`?coin=bas`), a la hauteur qu'on veut (`?taille=0.7`).
- **Les rails et le resultat partagent la meme bande** : ils se croisent en fondu au lieu de s'empiler, donc la barre garde exactement la meme hauteur du debut a la fin. Le cadrage du jeu ne bouge jamais.
- **Le verrou est toujours relache**, meme si un tirage echoue : pas d'overlay fige jusqu'au rechargement.
- **Mouvement reduit respecte** : avec le reglage systeme correspondant, le resultat s'affiche sans animation.

## Questions frequentes

**Est-ce que plusieurs streamers peuvent utiliser le meme lien ?**
Oui. Le site ne fait que distribuer des fichiers : chaque roulette tourne dans l'OBS de son streamer, avec ses reglages a lui, et se connecte directement a sa chaine. Rien n'est partage, rien ne transite par un serveur.

**Faut-il remettre ses reglages a chaque stream ?**
Non. OBS garde l'adresse avec ta scene. Tu la colles une fois, et tu n'y touches plus.

**Ou va mon jeton ?**
Dans l'adresse de ta source OBS, sur ton PC, apres le `#`. Cette partie-la n'est jamais transmise au serveur qui heberge la page : elle ne sort pas de ton navigateur, et n'apparait dans aucun journal d'acces. La page parle directement a Twitch, sans intermediaire.

Il reste lisible a deux endroits, et c'est inevitable sans serveur : dans les proprietes de ta source OBS, et dans une collection de scenes exportee. Evite donc d'ouvrir ces proprietes pendant un direct, et utilise un compte de bot dedie plutot que ton compte principal. Si ca te gene, laisse le jeton vide : la roulette tire et affiche le resultat sans lui.

**Et sans internet ?**
Un overlay heberge a besoin de la connexion. Telecharge le depot en ZIP et ouvre `index.html` : le meme code fonctionne en local, et l'assistant fabrique alors une adresse `file:///`.

**Une image reste blanche.**
Elle manque dans `assets/`, ou son nom ne correspond pas exactement a la liste. Le reste de la roulette continue de fonctionner.

## Publier une mise a jour

Pour celui qui maintient le depot : estampille une version avant de pousser, sinon les navigateurs peuvent servir l'ancienne depuis leur cache.

```bash
python outils/version.py 3.1.1
```

---

<p align="center">
  <sub>Projet non affilie a Digital Extremes, Twitch ou OBS Project. Les noms et images de Warframe appartiennent a Digital Extremes.</sub>
</p>
