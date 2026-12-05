/* ============================================================
   KIKZILL ROULETTE — MISE EN PLACE D'UN OVERLAY
   ------------------------------------------------------------
   Kikzill.mount("warframe", { root: "../../" })

   Lit le mode dans l'adresse ( ?mode=warframe | arme | duo ),
   assemble les rails decrits par games/<jeu>.js, recupere la
   phrase declencheuse et le message d'annonce dans config.js,
   puis passe le tout a createOverlay().

   Une page = un mode. Trois sources OBS peuvent donc tourner
   cote a cote avec trois phrases differentes.

   Si quelque chose manque (configuration absente, mode inconnu,
   liste vide), l'overlay affiche le probleme a l'ecran au lieu
   de rester noir.
   ============================================================ */
(function (global) {
  "use strict";

  const K = global.Kikzill = global.Kikzill || {};

  /* Remplace {cle} par le resultat du rail correspondant.
     Une cle qui n'existe pas dans ce mode est retiree : mieux vaut une
     phrase un peu courte dans le chat qu'un "{arme}" affiche tel quel. */
  function fill(template, results) {
    const text = String(template).replace(/\{(\w+)\}/g, function (whole, key) {
      if (Object.prototype.hasOwnProperty.call(results, key)) return results[key];
      console.warn('[kikzill] le message annonce contient "' + whole +
                   '", qui ne correspond a aucun rail de ce mode.');
      return "";
    });
    return text.replace(/\s{2,}/g, " ").trim();
  }

  /* Panneau de secours : explique ce qui bloque, en clair. */
  function showProblems(messages) {
    messages.forEach(message => console.error("[kikzill] " + message));

    const box = document.createElement("section");
    box.className = "k-setup";
    box.setAttribute("role", "alert");

    const title = document.createElement("h1");
    title.className = "k-setup__title";
    title.textContent = "Configuration a terminer";
    box.appendChild(title);

    const list = document.createElement("ul");
    list.className = "k-setup__list";
    messages.forEach(message => {
      const line = document.createElement("li");
      line.textContent = message;
      list.appendChild(line);
    });
    box.appendChild(list);

    const help = document.createElement("p");
    help.className = "k-setup__help";
    help.textContent = "Ouvre index.html a la racine du projet : tout y est explique.";
    box.appendChild(help);

    document.body.appendChild(box);
    return null;
  }

  K.mount = function mount(gameKey, options) {
    options = options || {};
    const root     = options.root || "";
    const cfg      = K.config || {};
    const problems = (K.configProblems || []).slice();

    const game = K.games && K.games[gameKey];
    if (!game) {
      problems.push('Le jeu "' + gameKey + '" n\'est pas decrit : il manque games/' + gameKey + '.js.');
      return showProblems(problems);
    }

    /* --- Quel mode ? --------------------------------------------- */
    const params    = new global.URLSearchParams(global.location.search);
    const asked     = params.get("mode");
    const available = Object.keys(game.modes);
    const modeKey   = asked || options.mode || game.defaultMode || available[0];
    const mode      = game.modes[modeKey];

    if (!mode) {
      problems.push(
        'Mode "' + modeKey + '" inconnu pour ' + game.label + '. ' +
        "Modes disponibles : " + available.join(", ") + "."
      );
      return showProblems(problems);
    }

    /* --- Les rails ----------------------------------------------- */
    const rails = [];
    mode.sources.forEach(sourceKey => {
      const source = game.sources[sourceKey];
      if (!source) {
        problems.push('La source "' + sourceKey + '" du mode "' + modeKey + '" n\'est pas decrite dans games/' + gameKey + '.js.');
        return;
      }
      const items = K.data && K.data[source.data];
      if (!Array.isArray(items) || !items.length) {
        problems.push('La liste "' + source.data + '" est vide ou absente : verifie data/ et l\'ordre des <script>.');
        return;
      }
      rails.push({
        key:    sourceKey,
        label:  source.label,
        items:  items,
        assets: root + source.assets,
        ext:    source.ext
      });
    });

    if (problems.length) return showProblems(problems);

    /* --- Phrase et annonce : config.js gagne, sinon le jeu -------- */
    const id        = gameKey + ":" + modeKey;
    const triggers  = cfg.triggers  || {};
    const announces = cfg.announces || {};

    /* L'adresse gagne, puis config.js, puis la description du jeu. */
    const urlTrigger  = params.get("phrase");
    const urlMessage  = params.get("message");

    const trigger  = (urlTrigger && urlTrigger.trim())  || triggers[id]  || mode.trigger;
    const template = (urlMessage && urlMessage.trim())  || announces[id] || mode.announce;

    if (!trigger) {
      problems.push(
        "Aucune phrase declencheuse pour ce mode. Ouvre index.html a la " +
        "racine du projet pour refaire l'adresse a coller dans OBS."
      );
      return showProblems(problems);
    }

    document.title = (mode.title || game.label) + " — Kikzill Roulette";
    console.log('[kikzill] ' + game.label + " / mode " + modeKey + ' — phrase : "' + trigger + '"');

    return K.createOverlay({
      title:       mode.title || game.label,
      resultTitle: mode.resultTitle,
      trigger:  trigger,
      rails:    rails,
      announce: template ? (results => fill(template, results)) : null
    });
  };
})(window);
