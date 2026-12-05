# Roulette de <img src=".asset_kikzill/logo.png" alt="" width="35" height="35" />

![Overlay](https://img.shields.io/badge/%20-OVERLAY-302525?logo=twitch) ![HTML](https://img.shields.io/badge/-HTML-181717?logo=html5) ![CSS](https://img.shields.io/badge/-CSS-181717?logo=css) ![JavaScript](https://img.shields.io/badge/-JAVASCRIPT-181717?logo=javascript)

Roulettes de tirage au sort pour OBS. Une phrase dans le chat, un train d'images
qui defile, un resultat affiche a l'ecran.

Aucune installation, aucune compilation, aucun serveur : ce sont des fichiers
HTML que tu ouvres directement. Chaque streamer garde ses propres reglages dans
un seul fichier, qui n'est pas partage.

**Version 3.0.0**

---

## Demarrage

**Double-clique `index.html`.** L'assistant pose quelques questions et te donne
une adresse a coller dans OBS. Il n'y a aucun fichier a modifier.

1. ton nom de chaine
2. comment tu lances la roulette : une recompense de points de chaine, ou une
   commande que tu tapes dans le chat
3. ce que la roulette doit tirer
4. tu copies l'adresse, et dans OBS : **+** &rarr; **Navigateur**, l'adresse dans
   le champ **URL**, **1920 x 1080**

> **Ne coche pas « Fichier local »** dans OBS : ce champ refuse les adresses avec
> des reglages. C'est le champ **URL** qu'il faut utiliser.

Tes reponses restent dans ton navigateur : reviens sur `index.html` quand tu veux,
elles y seront encore. Le bouton **Tester maintenant** ouvre la roulette avec un
bouton de declenchement, sans toucher a ton chat.

Un recapitulatif tient dans `LIRE-MOI.txt`, a la racine du dossier.

### Ou sont les reglages

Tous les reglages voyagent **dans l'adresse** que l'assistant fabrique. C'est ce
qui rend une copie du dossier utilisable telle quelle par n'importe qui : rien
a editer, rien qui traine dans les fichiers, et une mise a jour du projet ne
touche a rien.

```
overlays/warframe/index.html?mode=duo&chaine=ma_chaine&phrase=redeemed%20Roulette&qui=own3d
```

| Dans l'adresse | Ce que c'est |
|---|---|
| `mode` | ce qui est tire au sort : `warframe`, `arme` ou `duo` |
| `chaine` | la chaine a ecouter |
| `phrase` | la phrase a reperer dans le chat |
| `qui` | comptes autorises en plus du proprietaire, separes par des virgules |
| `mods` | `1` pour autoriser tous les moderateurs |
| `bot` / `jeton` | le compte qui ecrit dans le chat, et son jeton OAuth |
| `message` | le message annonce ; `{warframe}` et `{arme}` sont remplaces |
| `tempsmort` | attente entre deux tirages, en minutes |
| `duree` / `suspense` / `affichage` | rotation, attente entre rails, affichage du resultat, en secondes |
| `test` | `1` pour le bouton de test, sans connexion au chat |

Le proprietaire de la chaine peut toujours declencher. Sans `bot` ni `jeton`, la
connexion est anonyme : la roulette lit le chat et se declenche, elle n'ecrit
simplement rien.

### Pour celui qui tient le depot

`shared/config.js` existe toujours, pour fixer des valeurs par defaut sans les
mettre dans l'adresse. Il est **ignore par git** et prend le pas sur les valeurs
d'usine de `shared/config.defaults.js`, mais l'adresse prend le pas sur lui.
Modele : `shared/config.exemple.js`.

## Les modes

Un overlay = un jeu + un mode. Le mode se choisit dans l'adresse :

| Mode | Adresse | Ce qu'il tire |
|---|---|---|
| Warframe seule | `overlays/warframe/index.html?mode=warframe` | une Warframe |
| Arme seule | `overlays/warframe/index.html?mode=arme` | une arme |
| Warframe + arme | `overlays/warframe/index.html?mode=duo` | les deux, l'une apres l'autre |

Les trois peuvent tourner **en meme temps** dans OBS, chacune dans sa source,
a condition que chaque mode ait sa **propre phrase declencheuse** — sinon un
message du chat lancerait les trois d'un coup. Refais l'assistant une fois par
mode pour obtenir les trois adresses.

Sans `?mode=`, c'est `duo` qui part (`defaultMode` dans `games/warframe.js`).

---

## Reglages par fichier

> Tu n'as pas besoin de cette section : l'assistant (`index.html`) couvre tous ces
> reglages. Elle sert a fixer des valeurs par defaut pour plusieurs overlays d'un
> coup, sans les repeter dans chaque adresse.

Les trois couches, de la plus faible a la plus forte :

1. `shared/config.defaults.js` — valeurs d'usine, suivi par git, jamais modifie
2. `shared/config.js` — tes valeurs, **ignore par git** (modele : `shared/config.exemple.js`)
3. l'adresse de la source OBS — gagne sur tout le reste

Ce que tu n'ecris pas garde la valeur de la couche du dessous.

### Chaine Twitch

| Reglage | Role |
|---|---|
| `twitch.channel` | la chaine a ecouter. **Le seul champ obligatoire.** |
| `twitch.username` | le compte qui ecrit dans le chat |
| `twitch.password` | son jeton OAuth, obtenu sur [twitchapps.com/tmi](https://twitchapps.com/tmi/) |
| `twitch.announce` | `false` = la roulette tourne sans ecrire dans le chat |
| `twitch.debug` | `true` = journaux tmi.js detailles dans la console |

Si tu laisses `username` et `password` vides, la connexion est **anonyme** :
la roulette lit le chat et se declenche normalement, elle n'ecrit simplement
aucun message. C'est suffisant pour commencer.

Et si un jeton finit par ne plus etre accepte (mot de passe Twitch change,
autorisation retiree), la roulette **ne s'arrete pas** : elle repasse toute seule
en lecture seule. Elle continue a tirer au sort et a afficher le resultat, elle
perd seulement la parole dans le chat, et le dit dans la console.

### Qui peut lancer un tirage

| Reglage | Role |
|---|---|
| `operators` | logins Twitch autorises, en minuscules. Le nom affiche est aussi accepte. |
| `allowBroadcaster` | `true` (defaut) = le proprietaire de la chaine peut toujours |
| `allowMods` | `true` = tous les moderateurs peuvent |

Si la roulette est branchee a une recompense de points de chaine, c'est le **bot**
qui ecrit le message dans le chat : c'est son login qu'il faut mettre dans
`operators` (`own3d`, `streamelements`, `nightbot`…).

### Phrases et annonces

Une cle `"<jeu>:<mode>"` par overlay. La phrase n'a pas besoin d'etre le message
entier : il suffit qu'elle y soit **contenue**.

```js
triggers: {
  "warframe:warframe": "redeemed Roulette Warframe",
  "warframe:arme":     "redeemed Roulette Arme",
  "warframe:duo":      "redeemed Roulette Equipement"
},

announces: {
  "warframe:duo": "Configuration : {warframe} avec l'arme {arme} !"
}
```

Dans `announces`, `{cle}` est remplace par le resultat du rail correspondant :
`{warframe}`, `{arme}`.

### Rythme

| Reglage | Defaut | Role |
|---|---|---|
| `timing.cooldownMs` | 10 min | temps mort apres un tirage |
| `timing.spinMs` | 7 s | duree de rotation d'un rail |
| `timing.betweenRailsMs` | 2,2 s | suspense entre deux rails |
| `timing.resultVisibleMs` | 45 s | affichage du resultat avant disparition |

---

## Mode test

Ajoute `?test=1` a l'adresse d'un overlay :

```
overlays/warframe/index.html?mode=duo&test=1
```

Tu obtiens un bouton **Tester l'animation**, aucun temps mort, et **aucune
connexion au chat** — rien ne part sur ta chaine. Ajoute `&chat=1` pour forcer
la connexion et verifier toute la chaine de bout en bout.

Le fond est blanc dans un navigateur : c'est normal, l'overlay est transparent
pour OBS.

---

## Ajouter une entree

1. Depose l'image dans `assets/<liste>/`, en **WebP**, fond transparent,
   environ 192 px de cote.
2. Ajoute son nom dans le fichier correspondant de `data/`.

Le nom du fichier doit etre **exactement** le nom de l'entree : `Excalibur` →
`assets/warframes/Excalibur.webp`. Une image manquante n'arrete pas la roulette :
la case reste vide et la console le signale.

---

## Ajouter un jeu

Quatre choses, sans toucher a la mecanique :

1. `assets/<jeu>/` — les images
2. `data/<jeu>.js` — les noms, dans `window.Kikzill.data.<liste>`
3. `games/<jeu>.js` — les sources et les modes (copie `games/warframe.js`)
4. `overlays/<jeu>/index.html` — copie celui de Warframe, change la derniere
   ligne en `Kikzill.mount("<jeu>", { root: "../../" })`

La page d'accueil et les modes se mettent a jour toute seuls.

---

## Structure du depot

```
LIRE-MOI.txt               le minimum, en clair, pour un nouveau streamer
index.html                 l'assistant : questions -> adresse a coller dans OBS
shared/
  config.defaults.js       reglages d'usine — ne pas modifier
  config.exemple.js        modele a copier en config.js
  config.js                TES reglages (ignore par git)
  settings.js              fusionne usine + fichier + adresse de la page
  roulette.js              un rail de defilement
  overlay.js               construction du panneau et deroulement d'un tirage
  mount.js                 jeu + mode -> overlay
  twitch.js                lien avec le chat
  version.js               verification de version
  hub.js                   l'assistant
  css/                     tokens.css (couleurs, tailles), overlay.css, hub.css
  vendor/tmi.min.js        client Twitch
games/
  warframe.js              sources et modes du jeu Warframe
data/
  warframes.js             65 noms
  armes-warframe.js        288 noms
assets/
  warframes/               65 images WebP
  armes-warframe/          288 images WebP
overlays/
  warframe/index.html      l'overlay, pour les trois modes
```

### Deux overlays pas encore repris

Une roulette d'armes Monster Hunter et une file d'attente Fashion Frame existent
sur l'ancienne mecanique, chacune avec sa propre copie de tmi.js et ses reglages
ecrits dans le code. Elles ne font pas partie de ce depot : elles seront ajoutees
une fois portees sur `shared/`, pour etre reglables depuis l'assistant comme le
reste.

---

## Mise a jour

- Ouvre **GitHub Desktop**
- Appuie sur **FETCH ORIGIN**

<img src=".asset_kikzill/image.png" alt="" width="400"/>

- Puis sur **Pull origin**

<img src=".asset_kikzill/image2.png" alt="" width="400"/>

Rien a refaire apres une mise a jour : tes reglages sont dans l'adresse de ta
source OBS, et `shared/config.js` n'est pas suivi par git.
