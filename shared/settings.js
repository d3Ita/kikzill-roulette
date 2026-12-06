/* ============================================================
   KIKZILL ROULETTE — ASSEMBLAGE DES REGLAGES
   ------------------------------------------------------------
   Fusionne  config.defaults.js  (usine)  et  config.js  (le tien)
   en un seul objet :  Kikzill.config

   Ce que tu ecris dans config.js gagne, reglage par reglage.
   Un reglage que tu n'as pas ecrit garde sa valeur d'usine : un
   config.js incomplet ne casse donc jamais l'overlay.

   Les problemes reperes (chaine manquante, fichier absent...) sont
   rassembles dans Kikzill.configProblems et affiches a l'ecran par
   l'overlay, plutot que de le laisser muet.
   ============================================================ */
(function (global) {
  "use strict";

  const K = global.Kikzill = global.Kikzill || {};

  function isPlainObject(value) {
    return !!value && typeof value === "object" && !Array.isArray(value);
  }

  /* Fusion en profondeur. Les tableaux sont remplaces, pas concatenes :
     operators: [] dans ton config.js veut bien dire "personne". */
  function merge(base, override) {
    const out = {};
    for (const key in base) {
      if (Object.prototype.hasOwnProperty.call(base, key)) out[key] = base[key];
    }
    if (!isPlainObject(override)) return out;

    for (const key in override) {
      if (!Object.prototype.hasOwnProperty.call(override, key)) continue;
      const next = override[key];
      if (next === undefined) continue;
      out[key] = isPlainObject(next) && isPlainObject(out[key])
        ? merge(out[key], next)
        : next;
    }
    return out;
  }

  /* ------------------------------------------------------------
     Reglages lus dans l'adresse de la page
     ------------------------------------------------------------
     C'est la voie normale pour un streamer : l'assistant (index.html)
     fabrique une adresse complete a coller dans OBS, et il n'y a
     aucun fichier a editer. Ce qui est dans l'adresse gagne sur
     config.js, qui gagne sur les valeurs d'usine.

       ?chaine=    la chaine a ecouter
       &qui=       autres comptes autorises, separes par des virgules
       &mods=1     autoriser tous les moderateurs
       &phrase=    phrase declencheuse de ce mode
       &message=   message annonce dans le chat
       &tempsmort= temps mort en minutes
       &duree=     rotation en secondes
       &suspense=  attente entre deux rails, en secondes
       &affichage= duree d'affichage du resultat, en secondes

     Et apres le # , parce qu'un navigateur ne l'envoie pas au serveur :

       #bot=       compte qui ecrit dans le chat   (facultatif)
       &jeton=     son jeton OAuth                 (facultatif)
     ------------------------------------------------------------ */
  /* Les reglages se lisent dans les DEUX moities de l'adresse.

     Apres le « ? » : ce qui n'a rien de secret (chaine, mode, durees).
     Apres le « # » : le compte du bot et son jeton. Un navigateur
     n'envoie jamais le fragment au serveur, donc ce qui s'y trouve
     n'apparait pas dans les journaux d'acces de l'hebergeur.

     On lit quand meme le jeton apres le « ? » : les adresses fabriquees
     avant ce changement sont deja collees dans des OBS, elles doivent
     continuer a marcher. Le fragment gagne en cas de doublon. */
  function readParams() {
    const p = new global.URLSearchParams(global.location.search);

    const hash = String(global.location.hash || "").replace(/^#/, "");
    if (hash) {
      const h = new global.URLSearchParams(hash);
      h.forEach(function (valeur, cle) { p.set(cle, valeur); });
    }
    return p;
  }

  function urlConfig() {
    const p   = readParams();
    const out = {};

    const text = key => {
      const value = p.get(key);
      return value === null ? null : String(value).trim();
    };

    const twitch = {};
    const channel = text("chaine");
    if (channel) twitch.channel = channel.replace(/^#/, "").replace(/^.*twitch\.tv\//i, "");
    if (text("bot")   !== null) twitch.username = text("bot");
    if (text("jeton") !== null) twitch.password = text("jeton").replace(/^oauth:/i, "");
    if (Object.keys(twitch).length) out.twitch = twitch;

    if (text("qui") !== null) {
      out.operators = text("qui").split(",").map(name => name.trim()).filter(Boolean);
    }
    if (p.has("mods")) {
      out.allowMods = p.get("mods") === "1" || p.get("mods") === "true";
    }

    const timing  = {};
    const seconds = (key, field, factor) => {
      const value = parseFloat(p.get(key));
      if (Number.isFinite(value) && value >= 0) timing[field] = Math.round(value * factor);
    };
    seconds("tempsmort", "cooldownMs",      60000);
    seconds("duree",     "spinMs",           1000);
    seconds("suspense",  "betweenRailsMs",   1000);
    seconds("affichage", "resultVisibleMs",  1000);
    if (Object.keys(timing).length) out.timing = timing;

    /* Place prise a l'ecran. L'echelle regle la hauteur du bandeau et
       reste bornee : au-dela de 1 les rails deborderaient de la barre,
       en dessous de 0.4 les noms ne sont plus lisibles a l'antenne.
       Une valeur hors bornes est ramenee dans les bornes plutot
       qu'ignoree : le streamer qui tape 2 veut manifestement le plus
       grand possible. */
    const layout = {};
    const echelle = parseFloat(p.get("taille"));
    if (Number.isFinite(echelle)) {
      layout.echelle = Math.min(1, Math.max(0.4, echelle));
    }
    /* Un bandeau pleine largeur n'a que deux bords ou se poser. */
    const COINS = ["haut", "bas"];
    const coin = text("coin");
    if (coin && COINS.indexOf(coin) !== -1) layout.coin = coin;
    if (Object.keys(layout).length) out.layout = layout;

    return out;
  }

  const problems = [];

  if (!K.configDefaults) {
    problems.push("shared/config.defaults.js n'est pas charge : verifie l'ordre des balises <script>.");
  }

  const fromUrl = urlConfig();
  const config  = merge(merge(K.configDefaults || {}, K.configUser || {}), fromUrl);

  /* D'ou viennent les reglages ? Utile pour expliquer un probleme. */
  K.configSource = fromUrl.twitch && fromUrl.twitch.channel ? "adresse"
                 : K.configUser                             ? "fichier"
                 : "usine";

  if (!config.twitch || !config.twitch.channel) {
    problems.push(
      "Aucune chaine Twitch indiquee. Ouvre index.html a la racine du projet : " +
      "l'assistant fabrique l'adresse a coller dans OBS."
    );
  }

  /* Un jeton vide n'est pas une erreur : la lecture du chat marche en
     anonyme. On coupe simplement l'annonce, pour ne pas promettre un
     message qui ne partira jamais. */
  config.anonymous = !config.twitch.username || !config.twitch.password;
  if (config.anonymous && config.twitch.announce) {
    config.twitch.announce = false;
    console.info(
      "[kikzill] pas de compte de bot : la roulette lit le chat et se declenche, " +
      "mais elle n'ecrira pas de message."
    );
  }

  K.config = config;
  K.configProblems = problems;

  /* On ne crie rien ici : sur la page d'installation, « pas de chaine »
     est l'etat normal avant d'avoir repondu. C'est l'overlay qui signale
     le probleme, a l'ecran et dans la console. */
})(window);
