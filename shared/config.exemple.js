/* ============================================================
   KIKZILL ROULETTE — TES REGLAGES  (modele a copier)
   ------------------------------------------------------------
   1. Copie ce fichier a cote, sous le nom  config.js
         Windows :  copy shared\config.exemple.js shared\config.js
   2. Ouvre  shared/config.js  et remplis au moins "channel".
   3. C'est le SEUL fichier a modifier. Il n'est pas suivi par git :
      ton jeton reste chez toi, et une mise a jour du projet ne
      l'ecrasera jamais.

   Tu peux aussi le faire remplir par la page d'accueil du projet
   (index.html, bloc « Generer ma configuration »).

   Tout reglage absent d'ici garde sa valeur d'usine :
   voir shared/config.defaults.js pour la liste complete.
   ============================================================ */
window.Kikzill = window.Kikzill || {};

window.Kikzill.configUser = {

  twitch: {
    /* La chaine a ecouter. Seul champ vraiment obligatoire. */
    channel: "ma_chaine",

    /* Le compte qui ecrit dans le chat, et son jeton OAuth.
       Laisse les deux vides : la roulette lira le chat et se
       declenchera normalement, sans ecrire de message. */
    username: "",
    password: ""
  },

  /* Qui peut lancer un tirage, en plus du proprietaire de la chaine. */
  operators: ["own3d"],
  allowMods: false,

  /* Une phrase DIFFERENTE par mode, sinon deux overlays ouverts
     en meme temps dans OBS partiront ensemble. */
  triggers: {
    "warframe:warframe": "redeemed Roulette Warframe",
    "warframe:arme":     "redeemed Roulette Arme",
    "warframe:duo":      "redeemed Roulette Equipement"
  },

  /* Ce que la roulette annonce dans le chat. {cle} = resultat du rail. */
  announces: {
    "warframe:warframe": "Warframe tiree au sort : {warframe} !",
    "warframe:arme":     "Arme tiree au sort : {arme} !",
    "warframe:duo":      "Configuration : {warframe} avec l'arme {arme} !"
  },

  timing: {
    cooldownMs:      10 * 60 * 1000,
    spinMs:                7000,
    betweenRailsMs:        2200,
    resultVisibleMs: 45 * 1000
  }
};
