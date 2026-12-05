/* ============================================================
   JEU — WARFRAME
   ------------------------------------------------------------
   Decrit ce qu'on peut tirer au sort, et les modes disponibles.
   Rien de technique ici : c'est de la description.

   sources : les listes tirables. Une source = un rail.
     label  intitule affiche au-dessus du rail
     data   nom de la liste dans data/  (window.Kikzill.data.<data>)
     assets dossier des images, relatif a la racine du projet

   modes : les combinaisons proposees. Un mode = un overlay.
     sources  les listes a faire tourner, dans l'ordre d'arret
     trigger  phrase par defaut a reperer dans le chat
     announce message par defaut ; {cle} = resultat du rail

   trigger et announce sont remplaces par ceux de shared/config.js
   s'ils y sont definis, sous la cle "<jeu>:<mode>".
   ============================================================ */
window.Kikzill = window.Kikzill || {};
window.Kikzill.games = window.Kikzill.games || {};

window.Kikzill.games.warframe = {

  key:   "warframe",
  label: "Warframe",
  page:  "overlays/warframe/index.html",

  defaultMode: "duo",

  sources: {
    warframe: {
      label:  "Warframe",
      data:   "warframes",
      assets: "assets/warframes/"
    },
    arme: {
      label:  "Arme",
      data:   "armesWarframe",
      assets: "assets/armes-warframe/"
    }
  },

  modes: {

    warframe: {
      label:    "Warframe seule",
      title:    "Roulette Warframe",
      desc:     "Tire une Warframe parmi toutes celles du jeu.",
      sources:  ["warframe"],
      trigger:  "redeemed Roulette Warframe",
      announce: "Warframe tiree au sort : {warframe} !"
    },

    arme: {
      label:    "Arme seule",
      title:    "Roulette Arme",
      desc:     "Tire une arme parmi toutes celles du jeu.",
      sources:  ["arme"],
      trigger:  "redeemed Roulette Arme",
      announce: "Arme tiree au sort : {arme} !"
    },

    duo: {
      label:    "Warframe + arme",
      title:    "Roulette Equipement",
      desc:     "Tire une Warframe puis une arme, l'une apres l'autre.",
      sources:  ["warframe", "arme"],
      trigger:  "redeemed Roulette Equipement",
      announce: "Configuration : {warframe} avec l'arme {arme} !"
    }
  }
};
