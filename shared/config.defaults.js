/* ============================================================
   KIKZILL ROULETTE — REGLAGES D'USINE
   ------------------------------------------------------------
   NE PAS MODIFIER CE FICHIER.

   Il donne une valeur de depart a chaque reglage, pour que
   l'overlay fonctionne meme si tu n'as rien configure.

   Tes reglages a toi vont dans  shared/config.js
   (copie de  shared/config.exemple.js).
   Tout ce que tu ecris la-bas remplace ce qui est ici.
   ============================================================ */
window.Kikzill = window.Kikzill || {};

window.Kikzill.configDefaults = {

  /* --- Connexion au chat Twitch ---------------------------------
     channel  : la chaine a ecouter (obligatoire).
     username : le compte qui ECRIT dans le chat. Laisse vide si tu
                ne veux pas que la roulette parle.
     password : le jeton OAuth de ce compte (https://twitchapps.com/tmi/).
                Vide = connexion anonyme : la roulette LIT le chat et
                se declenche, mais n'ecrit rien.
     --------------------------------------------------------------- */
  twitch: {
    channel:  "",
    username: "",
    password: "",
    debug:    false,
    announce: true
  },

  /* --- Qui peut declencher une roulette -------------------------
     operators        : logins Twitch en minuscules. Le nom affiche
                        est aussi accepte, par securite.
     allowBroadcaster : le proprietaire de la chaine peut toujours.
     allowMods        : tous les moderateurs peuvent.
     --------------------------------------------------------------- */
  operators:        [],
  allowBroadcaster: true,
  allowMods:        false,

  /* --- Phrases a reperer dans le chat ---------------------------
     Une cle "<jeu>:<mode>" par overlay. Les valeurs par defaut sont
     definies dans games/<jeu>.js ; ce que tu mets ici gagne.
     Chaque mode doit avoir une phrase DIFFERENTE.
     --------------------------------------------------------------- */
  triggers: {},

  /* --- Messages annonces dans le chat ---------------------------
     Meme principe. {cle} est remplace par le resultat du rail
     correspondant, par exemple {warframe} ou {arme}.
     --------------------------------------------------------------- */
  announces: {},

  /* --- Rythme ---------------------------------------------------- */
  timing: {
    cooldownMs:       10 * 60 * 1000,  // temps mort apres un tirage
    spinMs:                 7000,      // duree de rotation d'un rail
    betweenRailsMs:         2200,      // suspense entre deux rails
    resultVisibleMs:  45 * 1000        // affichage du resultat
  },

  /* --- Mise a jour ----------------------------------------------
     Vide = aucune verification de version au chargement.
     --------------------------------------------------------------- */
  version:    "3.1.1",
  versionUrl: ""
};
