/* ============================================================
   KIKZILL ROULETTE — FABRIQUE D'OVERLAY
   ------------------------------------------------------------
   createOverlay() construit tout l'overlay a partir d'une
   description : un rail, deux rails ou plus, sans toucher au JS.
   Ajouter un jeu = un fichier de donnees + un dossier d'images
   + un appel a createOverlay().
   ============================================================ */
(function (global) {
  "use strict";

  const K = global.Kikzill = global.Kikzill || {};

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  /**
   * @param {object}   spec
   * @param {string}   spec.title     titre affiche dans le panneau
   * @param {string}  [spec.resultTitle] intitule au-dessus des cartes
   * @param {string}   spec.trigger   phrase a reperer dans le chat
   * @param {object[]} spec.rails     [{ key, label, items, assets }]
   * @param {function} spec.announce  (resultats) => message pour le chat
   * @param {object}  [spec.timing]   surcharge ponctuelle de config.timing
   */
  K.createOverlay = function createOverlay(spec) {
    const cfg    = K.config;
    const timing = Object.assign({}, cfg.timing, spec.timing || {});

    if (!spec.rails || !spec.rails.length) {
      throw new Error("createOverlay : au moins un rail est requis.");
    }

    /* ---------------------------------------------------------
       Construction du DOM
       --------------------------------------------------------- */
    const stage = el("div", "k-stage");

    const panel = el("section", "k-panel k-bevel");
    panel.hidden = true;
    panel.setAttribute("aria-label", spec.title || "Roulette");

    const inner = el("div", "k-panel__inner k-bevel");
    ["tl", "tr", "bl", "br"].forEach(corner => {
      inner.appendChild(el("div", "k-ornament k-ornament--" + corner));
    });

    if (spec.title) inner.appendChild(el("h1", "k-title", spec.title));

    const railsBox = el("div", "k-rails");
    inner.appendChild(railsBox);

    /* --- Un objet Roulette par rail --- */
    const rails = spec.rails.map(railSpec => new K.Roulette(railSpec));
    rails.forEach(rail => rail.build(railsBox));

    /* --- Zone de resultat : une carte par rail --- */
    const result = el("div", "k-result");
    result.setAttribute("role", "status");
    result.setAttribute("aria-live", "polite");
    result.setAttribute("aria-atomic", "true");

    const resultTitle = spec.resultTitle ||
      (spec.rails.length > 1 ? "Configuration determinee" : "Resultat du tirage");
    result.appendChild(el("h2", "k-result__title", resultTitle));

    const cardsBox = el("div", "k-cards");
    const cards = rails.map((rail, index) => {
      if (index > 0) cardsBox.appendChild(el("div", "k-plus", "+"));

      const card  = el("article", "k-card k-bevel");
      const cInner = el("div", "k-card__inner");

      const img = el("img", "k-card__img");
      img.alt = "";
      img.width = 104;
      img.height = 104;
      img.decoding = "async";

      const name = el("div", "k-card__name", "—");

      cInner.append(img, el("div", "k-card__label", rail.label), name);
      card.appendChild(cInner);
      cardsBox.appendChild(card);

      return { card: card, img: img, name: name, rail: rail, timer: null };
    });

    result.appendChild(cardsBox);

    /* Phrase complete pour les lecteurs d'ecran. */
    const srText = el("p", "k-sr-only");
    result.appendChild(srText);

    inner.appendChild(result);
    /* Signature. Le lien est la pour le spectateur qui voit la roulette
       et veut la meme : c'est l'assistant qu'il lui faut, pas le code.
       Il reste discret : il s'affiche en direct, derriere le jeu. */
    const marque = el("div", "k-watermark");
    marque.appendChild(el("span", "k-watermark__nom", "kikzill"));
    marque.appendChild(el("span", "k-watermark__lien",
                          "d3ita.github.io/kikzill-roulette"));
    inner.appendChild(marque);

    panel.appendChild(inner);
    stage.appendChild(panel);
    document.body.appendChild(stage);

    /* ---------------------------------------------------------
       Etat
       --------------------------------------------------------- */
    const state = { busy: false, cooldownUntil: 0 };

    function showPanel() {
      panel.hidden = false;
      /* Deux images successives : le navigateur applique le display
         avant la transition d'opacite. */
      requestAnimationFrame(() => requestAnimationFrame(() => {
        panel.classList.add("is-visible");
      }));
    }

    function hidePanel() {
      panel.classList.remove("is-visible");
      /* Laisse la transition de --k-t-slow se jouer avant de retirer
         l'element du flux. */
      return K.wait(700).then(() => { panel.hidden = true; });
    }

    function resetVisuals() {
      result.classList.remove("is-visible");
      srText.textContent = "";
      cards.forEach(entry => {
        if (entry.timer) { clearTimeout(entry.timer); entry.timer = null; }
        entry.img.onload = entry.img.onerror = null;
        entry.card.classList.remove("is-revealed");
        entry.name.textContent = "…";
        entry.name.style.fontSize = "";
        entry.name.style.whiteSpace = "";
        entry.img.removeAttribute("src");
      });
      rails.forEach(rail => rail.reset());
    }

    /* Affiche la carte d'un rail une fois son image prete.
       Un garde-fou de REVEAL_FALLBACK_MS revele la carte meme si le
       navigateur n'envoie ni load ni error : le nom tire au sort doit
       s'afficher dans tous les cas. */
    const REVEAL_FALLBACK_MS = 600;

    /* La carte de resultat fait 196px de large et le nom s'affiche en
       32px : au-dela d'une dizaine de caracteres, « ViperWraith » se
       coupait en « ViperWrai / th » en plein milieu du mot. C'est
       l'element le plus regarde de l'overlay, en direct.

       On reduit donc la taille selon la longueur. Les paliers sont
       deduits de la police, qui est fixe : pas de mesure a l'execution,
       donc pas de scintillement au moment ou la carte se revele. */
    const NOM_PX_MAX = 32;   // la taille de reference, dans tokens.css
    const NOM_PX_MIN = 14;   // en dessous, illisible a l'antenne

    function ajusterNom(node, texte) {
      node.textContent = texte;
      node.style.fontSize = "";

      /* On mesure au lieu de deviner : « PrismaTwinGremlins » et
         « FocusedNosamCutter » font tous deux 18 caracteres et n'ont pas
         la meme largeur. Une table par longueur se trompe forcement.

         La comparaison se fait contre la largeur utile du PARENT, pas
         contre celle du nom : il est centre dans une colonne flex, donc
         sa propre largeur suit son contenu et ne deborde jamais
         d'elle-meme. Mesure-le sur lui et on ne detecte rien. */
      node.style.whiteSpace = "nowrap";

      const boite = node.parentNode;
      const style = global.getComputedStyle(boite);
      const dispo = boite.clientWidth
                  - parseFloat(style.paddingLeft || 0)
                  - parseFloat(style.paddingRight || 0);

      let px = NOM_PX_MAX;
      while (px > NOM_PX_MIN && node.scrollWidth > dispo) {
        px -= 1;
        node.style.fontSize = px + "px";
      }

      /* Un nom qui ne rentre toujours pas au plus petit revient a la
         ligne : mieux vaut deux lignes que du texte coupe hors cadre. */
      if (node.scrollWidth > dispo) node.style.whiteSpace = "";
    }

    function revealCard(entry, name) {
      ajusterNom(entry.name, String(name));
      result.classList.add("is-visible");

      const url = entry.rail.imageUrl(name);
      let done = false;

      function reveal() {
        if (done) return;
        done = true;
        if (entry.timer) { clearTimeout(entry.timer); entry.timer = null; }
        entry.card.classList.add("is-revealed");
      }

      entry.img.onload  = reveal;
      entry.img.onerror = () => {
        console.warn("[kikzill] image de resultat manquante :", url);
        entry.img.removeAttribute("src");
        reveal();                       /* on revele quand meme la carte */
      };

      entry.timer = setTimeout(reveal, REVEAL_FALLBACK_MS);
      entry.img.src = url;
    }

    /* ---------------------------------------------------------
       Deroulement d'un tirage
       --------------------------------------------------------- */
    async function run(ctx) {
      const channel = ctx && ctx.channel;

      if (state.busy) return;
      if (Date.now() < state.cooldownUntil) {
        const left = Math.ceil((state.cooldownUntil - Date.now()) / 60000);
        K.twitch.say(channel, `La roulette est en temps mort (encore ~${left} min).`);
        return;
      }

      state.busy = true;
      if (testButton) testButton.disabled = true;

      try {
        resetVisuals();
        showPanel();
        await K.wait(120);

        const results = {};

        /* Tous les rails partent ensemble mais s'arretent l'un apres
           l'autre : la duree croit de rail en rail. */
        await Promise.all(rails.map((rail, index) => {
          const duration = timing.spinMs + index * timing.betweenRailsMs;
          return rail.spin(duration).then(name => {
            results[rail.key] = name;
            revealCard(cards[index], name);
          });
        }));

        const summary = spec.announce
          ? spec.announce(results)
          : rails.map(rail => `${rail.label} : ${results[rail.key]}`).join(" — ");

        srText.textContent = summary;
        K.twitch.say(channel, summary);
        console.log("[kikzill] resultat :", results);

        await K.wait(timing.resultVisibleMs);
      } catch (err) {
        console.error("[kikzill] le tirage a echoue :", err);
      } finally {
        /* Quoi qu'il arrive, l'overlay se referme et se libere :
           pas de verrou coince jusqu'au rechargement. */
        await hidePanel();
        resetVisuals();
        state.cooldownUntil = Date.now() + timing.cooldownMs;
        state.busy = false;
        if (testButton) testButton.disabled = false;
      }
    }

    /* ---------------------------------------------------------
       Mode test : ?test=1 ajoute un bouton, sans toucher au chat
       --------------------------------------------------------- */
    let testButton = null;
    const params = new URLSearchParams(global.location.search);
    if (params.get("test") === "1" || params.get("test") === "true") {
      testButton = el("button", "k-test-btn", "Tester l'animation");
      testButton.type = "button";
      testButton.addEventListener("click", () => run({ channel: null }));
      document.body.appendChild(testButton);
      console.log("[kikzill] mode test actif : le temps mort est ignore.");
      state.cooldownUntil = 0;
      /* En test, pas d'attente de 10 minutes entre deux essais. */
      timing.cooldownMs = 0;
    }

    /* ---------------------------------------------------------
       Branchements
       --------------------------------------------------------- */
    K.twitch.onTrigger(spec.trigger, run);

    /* ---------------------------------------------------------
       Perte de la parole dans le chat
       ---------------------------------------------------------
       Ce bandeau s'affiche DANS OBS, donc potentiellement a l'antenne.
       Il reste court, discret, et ne nomme ni le compte ni le jeton :
       le streamer doit comprendre, les spectateurs n'ont rien a y lire
       d'embarrassant. --------------------------------------------- */
    K.twitch.onDowngrade(function () {
      const avis = el("aside", "k-notice");
      avis.setAttribute("role", "status");

      avis.appendChild(el("strong", "k-notice__title",
        "Annonces dans le chat désactivées"));
      avis.appendChild(el("span", "k-notice__text",
        "Le jeton du bot a été refusé par Twitch. La roulette continue de " +
        "tirer et d'afficher normalement. Pour retrouver les annonces, " +
        "refais le jeton sur twitchapps.com/tmi."));

      document.body.appendChild(avis);

      /* Laisse le temps de le lire, puis s'efface : un bandeau colle a
         l'ecran pour le reste du direct serait pire que le probleme. */
      global.setTimeout(function () {
        avis.classList.add("is-leaving");
        global.setTimeout(function () {
          if (avis.parentNode) avis.parentNode.removeChild(avis);
        }, 600);
      }, 20000);
    });

    /* En mode test on ne se connecte pas au chat : on regle l'animation
       sans risquer d'ecrire sur la chaine. ?test=1&chat=1 force la
       connexion pour verifier toute la chaine. */
    if (testButton && params.get("chat") !== "1") {
      console.log("[kikzill] mode test : pas de connexion au chat (ajoute &chat=1 pour la forcer).");
    } else {
      K.twitch.connect();
    }

    if (K.checkVersion) K.checkVersion();

    /* Recalcule les positions si la source OBS change de taille. */
    global.addEventListener("resize", () => {
      if (!state.busy) rails.forEach(rail => rail.reset());
    });

    return { run: run, rails: rails, state: state, timing: timing, panel: panel };
  };
})(window);
