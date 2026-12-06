/* ============================================================
   KIKZILL ROULETTE — CLASSE ROULETTE
   ------------------------------------------------------------
   Un rail = une instance. Independante de Twitch et du jeu.

   Principe : le gagnant est tire au sort AVANT l'animation, puis
   le train est anime pour atterrir exactement dessus.
     - tirage reellement uniforme sur toute la liste ;
     - aucune mesure du DOM pendant l'animation (l'ancienne version
       appelait getBoundingClientRect() sur des centaines de wagons
       a chaque arret, ce qui forcait un recalcul de mise en page) ;
     - arrivee au pixel, donc plus de "recalage" visible.

   Le train n'affiche qu'un echantillon de la liste (96 entrees au
   plus par tour) : le defilement est identique a l'oeil, mais il y
   a bien moins d'elements a peindre. Le tirage reste fait sur la
   liste complete.
   ============================================================ */
(function (global) {
  "use strict";

  const K = global.Kikzill = global.Kikzill || {};

  const CYCLE_MAX = 96;   // entrees affichees par tour de train
  const COPIES    = 5;    // tours de train rendus
  const TAIL      = 8;    // wagons de queue, pour ne jamais voir le vide

  /* Montre au navigateur ou sont les mots dans « FuraxWraith ».

     Sans ca, c'est UN SEUL mot pour lui : il ne peut que le tronquer a
     l'ellipse ou le trancher n'importe ou. Une espace de largeur nulle
     avant chaque majuscule interieure lui donne le droit de passer a la
     ligne entre « Furax » et « Wraith ». Rien ne change au texte copie.

     Definie ici parce que roulette.js se charge avant overlay.js, et que
     les deux en ont besoin : les cases du rail et les cartes de resultat
     coupent les noms au meme endroit. */
  function pointsDeCoupe(texte) {
    return String(texte).replace(/([a-z0-9&\-])([A-Z])/g, "$1\u200B$2");
  }

  /* Lit une variable CSS numerique (ex: "112px" -> 112). */
  function cssNumber(name, fallback) {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(name);
    const value = parseFloat(raw);
    return Number.isFinite(value) ? value : fallback;
  }

  function prefersReducedMotion() {
    return !!(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }

  /* Melange en place (Fisher-Yates). */
  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = list[i]; list[i] = list[j]; list[j] = tmp;
    }
    return list;
  }

  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

  class Roulette {
    /**
     * @param {object}   spec
     * @param {string}   spec.key     identifiant court ("warframe", "arme"...)
     * @param {string}   spec.label   intitule affiche au-dessus du rail
     * @param {string[]} spec.items   noms des entrees
     * @param {string}   spec.assets  dossier des images, termine par "/"
     * @param {string}  [spec.ext]    extension des images (".webp" par defaut)
     */
    constructor(spec) {
      this.key    = spec.key;
      this.label  = spec.label;
      this.items  = spec.items;
      this.assets = spec.assets;
      this.ext    = spec.ext || ".webp";

      if (!Array.isArray(this.items) || this.items.length === 0) {
        throw new Error(`Roulette "${this.key}" : liste d'entrees vide ou invalide.`);
      }

      this.cycleLength = Math.min(this.items.length, CYCLE_MAX);

      this.wagonSize = cssNumber("--k-wagon-size", 112);
      this.wagonGap  = cssNumber("--k-wagon-gap", 14);
      this.itemWidth = this.wagonSize + this.wagonGap;

      this.frame    = null;
      this.winnerEl = null;
      this.pending  = null;
      this.offset   = 0;
    }

    /* ---------------------------------------------------------
       Construction du DOM
       --------------------------------------------------------- */
    build(parent) {
      const block = document.createElement("div");
      block.className = "k-rail-block";

      const label = document.createElement("div");
      label.className = "k-rail-label";
      label.textContent = this.label;
      block.appendChild(label);

      this.rail = document.createElement("div");
      this.rail.className = "k-rail";
      /* Decoration pure : le resultat est annonce par la zone aria-live. */
      this.rail.setAttribute("aria-hidden", "true");

      const scan = document.createElement("div");
      scan.className = "k-rail__scan";
      this.rail.appendChild(scan);

      const marker = document.createElement("div");
      marker.className = "k-rail__marker";
      this.rail.appendChild(marker);

      this.track = document.createElement("div");
      this.track.className = "k-track";
      this.rail.appendChild(this.track);

      block.appendChild(this.rail);
      parent.appendChild(block);

      this.prepare();
      return block;
    }

    /* ---------------------------------------------------------
       Prepare le prochain tirage : choisit le gagnant, compose le
       train autour de lui et place le rail a sa position de depart.
       --------------------------------------------------------- */
    prepare() {
      const n           = this.items.length;
      const winnerIndex = Math.floor(Math.random() * n);
      const winnerName  = this.items[winnerIndex];
      const L           = this.cycleLength;

      /* Un tour de train : le gagnant + un echantillon aleatoire
         du reste de la liste, melanges. */
      let cycle;
      if (n <= L) {
        cycle = shuffle(this.items.slice());
      } else {
        const others = this.items.filter((_, i) => i !== winnerIndex);
        shuffle(others);
        cycle = others.slice(0, L - 1);
        cycle.push(winnerName);
        shuffle(cycle);
      }

      const posInCycle = cycle.indexOf(winnerName);

      this.renderWagons(cycle);

      this.pending = {
        name:       winnerName,
        startIndex: L + posInCycle,                 // un tour complet a gauche
        endIndex:   (COPIES - 1) * L + posInCycle   // la queue remplit la droite
      };

      this.cancel();
      this.rail.classList.remove("is-spinning");
      this.offset = this.translateFor(this.pending.startIndex);
      this.track.style.transform = `translate3d(${this.offset}px, 0, 0)`;
      this.rail.style.setProperty("--k-rail-w", this.rail.clientWidth + "px");

      return winnerName;
    }

    /* --- Cree les wagons. createElement (et non innerHTML) pour que
           les noms contenant & ou des espaces passent sans encombre. --- */
    renderWagons(cycle) {
      const fragment = document.createDocumentFragment();
      const total    = COPIES * cycle.length + TAIL;

      for (let i = 0; i < total; i++) {
        const name  = cycle[i % cycle.length];
        const wagon = document.createElement("div");
        wagon.className = "k-wagon";

        const img = document.createElement("img");
        img.src = this.imageUrl(name);
        img.alt = "";                     // decoratif : le nom est juste dessous
        img.width = 68;
        img.height = 68;
        img.decoding = "async";
        img.addEventListener("error", function () {
          this.dataset.missing = "1";
          this.removeAttribute("src");
        }, { once: true });

        const span = document.createElement("span");
        span.textContent = pointsDeCoupe(name);
        span.title = name;

        wagon.appendChild(img);
        wagon.appendChild(span);
        fragment.appendChild(wagon);
      }

      /* innerHTML = "" plutot que replaceChildren : compatible avec les
         versions de CEF embarquees dans les anciens OBS. */
      this.track.innerHTML = "";
      this.track.appendChild(fragment);
      this.winnerEl = null;
    }

    /* --- Position (en px) qui centre le wagon d'indice `index`. --- */
    translateFor(index) {
      const railWidth   = this.rail.clientWidth;
      const wagonCenter = this.wagonGap + index * this.itemWidth + this.wagonSize / 2;
      return railWidth / 2 - wagonCenter;
    }

    reset() {
      this.prepare();
    }

    cancel() {
      if (this.frame !== null) {
        cancelAnimationFrame(this.frame);
        this.frame = null;
      }
    }

    /**
     * Lance la roulette et resout avec le nom tire.
     * @param {number} durationMs duree totale de la rotation
     * @returns {Promise<string>}
     */
    spin(durationMs) {
      if (!this.pending) this.prepare();

      const plan = this.pending;
      const from = this.translateFor(plan.startIndex);
      const to   = this.translateFor(plan.endIndex);

      this.winnerEl = this.track.children[plan.endIndex];
      this.offset   = from;
      this.track.style.transform = `translate3d(${from}px, 0, 0)`;

      /* Mouvement reduit : on va droit au resultat, sans defilement. */
      if (prefersReducedMotion()) {
        this.offset = to;
        this.track.style.transform = `translate3d(${to}px, 0, 0)`;
        return wait(350).then(() => {
          this.markWinner();
          return plan.name;
        });
      }

      this.rail.classList.add("is-spinning");

      return new Promise(resolve => {
        const startTime = performance.now();
        const distance  = to - from;

        const step = now => {
          const t = Math.min(1, (now - startTime) / durationMs);
          /* Deceleration quartique : depart rapide, arrivee en douceur. */
          const eased = 1 - Math.pow(1 - t, 4);

          this.offset = from + distance * eased;
          this.track.style.transform = `translate3d(${this.offset}px, 0, 0)`;

          if (t < 1) {
            this.frame = requestAnimationFrame(step);
            return;
          }

          this.frame = null;
          this.rail.classList.remove("is-spinning");
          this.markWinner();
          resolve(plan.name);
        };

        this.frame = requestAnimationFrame(step);
      });
    }

    markWinner() {
      if (this.winnerEl) this.winnerEl.classList.add("is-winner");
    }

    /* --- URL de l'image d'une entree. encodeURIComponent pour les noms
           contenant un espace ou un & (ex: "Ack & Brunt"). --- */
    imageUrl(name) {
      return this.assets + encodeURIComponent(name) + this.ext;
    }
  }

  K.Roulette = Roulette;
  K.pointsDeCoupe = pointsDeCoupe;
  K.wait = wait;
  K.prefersReducedMotion = prefersReducedMotion;
})(window);
