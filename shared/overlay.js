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

    /* Place prise a l'ecran : le bandeau se colle en haut ou en bas,
       et son echelle regle sa hauteur. On passe par un attribut et
       une variable CSS, donc toute la mise en place reste dans la
       feuille de style. */
    const layout = Object.assign({ echelle: 1, coin: "haut" }, cfg.layout || {});
    stage.setAttribute("data-coin", layout.coin);
    if (layout.echelle !== 1) {
      stage.style.setProperty("--k-echelle", String(layout.echelle));
    }

    /* Plus de k-bevel ici : le biseau coupait les quatre angles d'un
       panneau. Une barre qui va d'un bord a l'autre n'a que deux
       angles visibles, et les entailler ferait un accroc au bord de
       l'image. Les wagons et les cartes, eux, le gardent. */
    const panel = el("section", "k-panel");
    panel.hidden = true;
    panel.setAttribute("aria-label", spec.title || "Roulette");

    const inner = el("div", "k-panel__inner");

    if (spec.title) {
      /* Le texte est dans son propre element : le titre porte un degrade
         decoupe sur la lettre, et ce decoupage effacerait les deux traits
         lateraux s'ils etaient dans le meme element. */
      const titre = el("h1", "k-title");
      titre.appendChild(el("span", "k-title__texte", spec.title));
      inner.appendChild(titre);
    }

    /* Les rails et le resultat se superposent dans une meme case :
       la barre garde ainsi une hauteur constante, et l'un remplace
       l'autre en fondu au lieu de pousser le reste. */
    const zone = el("div", "k-zone");
    inner.appendChild(zone);

    const railsBox = el("div", "k-rails");
    zone.appendChild(railsBox);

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
      img.width = 84;
      img.height = 84;
      img.decoding = "async";

      const name = el("div", "k-card__name", "—");

      /* La carte est couchee : l'image a gauche, l'intitule et le nom
         empiles a droite. D'ou ce bloc, qui n'existait pas quand tout
         etait centre les uns sous les autres. */
      const bloc = el("div", "k-card__bloc");
      bloc.append(el("div", "k-card__label", rail.label), name);

      cInner.append(img, bloc);
      card.appendChild(cInner);
      cardsBox.appendChild(card);

      return { card: card, img: img, name: name, rail: rail, timer: null, pret: null };
    });

    result.appendChild(cardsBox);

    /* Phrase complete pour les lecteurs d'ecran. */
    const srText = el("p", "k-sr-only");
    result.appendChild(srText);

    zone.appendChild(result);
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
      panel.classList.remove("est-resultat");
      result.classList.remove("is-visible");
      srText.textContent = "";
      cards.forEach(entry => {
        if (entry.timer) { clearTimeout(entry.timer); entry.timer = null; }
        entry.img.onload = entry.img.onerror = null;
        entry.card.classList.remove("is-revealed");
        entry.card.style.animationDelay = "";
        entry.pret = null;
        entry.name.textContent = "…";
        entry.name.style.fontSize = "";
        entry.name.style.whiteSpace = "";
        entry.img.removeAttribute("src");
      });
      rails.forEach(rail => rail.reset());
    }

    /* Un garde-fou : si le navigateur n'envoie ni load ni error, on
       montre quand meme la carte. Le nom tire au sort doit s'afficher
       dans tous les cas, image ou pas. */
    const REVEAL_FALLBACK_MS = 600;

    /* Les cartes n'apparaissent pas ensemble a la milliseconde : un
       court decalage les fait arriver l'une derriere l'autre, comme
       une annonce qu'on deroule. */
    const DECALAGE_CARTE_MS = 130;

    /* Le nom tire au sort est l'element le plus regarde de l'overlay, en
       direct. Son bloc est borne a 290 px dans la carte : « ViperWraith »
       s'y coupait en « ViperWrai / th », en plein milieu du mot.

       Une table de paliers par longueur ne marche pas : « PrismaTwin-
       Gremlins » et « FocusedNosamCutter » font tous deux 18 caracteres
       et n'ont pas la meme largeur. On mesure donc, une fois, au moment
       de reveler la carte. */
    const NOM_PX_MAX = 28;   // la taille de reference, dans tokens.css
    const NOM_PX_MIN = 16;   // en dessous, illisible a l'antenne
    const NOM_LIGNES = 2;    // au-dela, la carte s'etire pour rien

    function ajusterNom(node, texte) {
      const coupe = K.pointsDeCoupe(texte);
      node.textContent = coupe;

      /* Deux cas, et un seul critere ne peut pas couvrir les deux.

         « Ambassador » n'a aucun point de coupe : le couper donnerait
         « Ambassad / or ». Il doit donc tenir sur UNE ligne, quitte a
         retrecir.

         « AdvancedNosamCutter » en a trois : il peut s'etaler sur deux
         lignes a pleine taille plutot que de descendre a 21 px.

         D'ou : on compte les morceaux, et on autorise autant de lignes
         qu'il y a de quoi couper. */
      const morceaux = coupe.split(/[\s\u200B]+/).filter(Boolean).length;
      const lignesMax = morceaux > 1 ? NOM_LIGNES : 1;

      let px = NOM_PX_MAX;
      for (; px > NOM_PX_MIN; px -= 1) {
        node.style.fontSize = px + "px";

        /* La hauteur d'une ligne est MESUREE, pas calculee. scrollHeight
           porte deux ou trois pixels de rab que « taille x interligne »
           ne prevoit pas : avec la formule, meme « Ash » paraissait
           deborder et tombait a 21 px. */
        node.style.whiteSpace = "nowrap";
        const uneLigne = node.scrollHeight;
        node.style.whiteSpace = "";

        if (node.scrollHeight <= uneLigne * lignesMax + 2) break;
      }
    }

    /* Prepare la carte d'un rail des qu'il s'arrete : le nom est pose
       et l'image part en chargement, mais rien ne s'affiche encore.

       Le decoupage en deux temps vient du bandeau. Les rails et les
       cartes y occupent la meme case : montrer la carte du premier
       rail pendant que le second tourne encore la poserait PAR-DESSUS
       la rotation en cours. On charge donc tot, et on montre tard. */
    function chargerCarte(entry, name) {
      ajusterNom(entry.name, String(name));

      const url = entry.rail.imageUrl(name);
      entry.pret = new Promise(resolve => {
        entry.img.onload  = resolve;
        entry.img.onerror = () => {
          console.warn("[kikzill] image de resultat manquante :", url);
          entry.img.removeAttribute("src");
          resolve();
        };
        entry.timer = setTimeout(resolve, REVEAL_FALLBACK_MS);
      }).then(() => {
        if (entry.timer) { clearTimeout(entry.timer); entry.timer = null; }
      });

      entry.img.src = url;
    }

    /* Toutes les cartes d'un coup, une fois les rails ranges. */
    function montrerCartes() {
      result.classList.add("is-visible");
      cards.forEach((entry, index) => {
        entry.card.style.animationDelay = (index * DECALAGE_CARTE_MS) + "ms";
        entry.card.classList.add("is-revealed");
      });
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
            chargerCarte(cards[index], name);
          });
        }));

        /* Les images ont eu le temps du dernier rail pour arriver ;
           ce qui manque encore est borne par REVEAL_FALLBACK_MS. */
        await Promise.all(cards.map(entry => entry.pret));

        /* Les rails ont fini de servir : ils s'effacent, et le
           resultat prend leur place dans la meme bande, pour toute
           la duree d'affichage — la phase la plus longue. */
        panel.classList.add("est-resultat");
        montrerCartes();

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
