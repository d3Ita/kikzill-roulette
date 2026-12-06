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

  /* --- Rythme ----------------------------------------------------
     resultVisibleMs etait a 45 s. Avec les 9 s de rotation, l'overlay
     restait pres d'une minute devant le jeu : bien trop long en
     direct. 12 s suffisent pour lire le resultat.
     Reglable dans l'adresse OBS avec ?affichage=<secondes>.
     --------------------------------------------------------------- */
  timing: {
    cooldownMs:       10 * 60 * 1000,  // temps mort apres un tirage
    spinMs:                 7000,      // duree de rotation d'un rail
    betweenRailsMs:         2200,      // suspense entre deux rails
    resultVisibleMs:  12 * 1000        // affichage du resultat
  },

  /* --- Place prise a l'ecran ------------------------------------
     L'overlay est un bandeau : il prend toute la largeur et se colle
     a un bord. Il ne masque donc qu'une bande, et le jeu reste
     visible de part et d'autre.

     echelle : 0.4 a 1. Elle regle la HAUTEUR de la barre, pas sa
               largeur, qui reste pleine. 0.75 donne environ 128 px
               sur une source 1080p.
     coin    : le bord ou se poser, "haut" ou "bas".
     Dans l'adresse OBS : ?taille=0.75&coin=bas
     --------------------------------------------------------------- */
  layout: {
    echelle: 1,
    coin:    "haut"
  },

  /* --- Mise a jour ----------------------------------------------
     Vide = aucune verification de version au chargement.
     --------------------------------------------------------------- */
  version:    "3.7.1",
  versionUrl: ""
};
