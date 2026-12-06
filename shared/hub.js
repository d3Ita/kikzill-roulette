/* ============================================================
   KIKZILL ROULETTE — ASSISTANT DE MISE EN PLACE
   ------------------------------------------------------------
   Transforme quelques questions en une adresse complete a coller
   dans OBS. Aucune edition de fichier pour le streamer : tous les
   reglages voyagent dans l'adresse, lue par shared/settings.js.

   Les choix de mode viennent de games/*.js : un nouveau jeu ou un
   nouveau mode apparait ici sans toucher a cette page.
   ============================================================ */
(function (global) {
  "use strict";

  const K     = global.Kikzill || {};
  const cfg   = K.config || {};
  const games = K.games  || {};

  const doc   = document;
  const $     = sel => doc.querySelector(sel);
  const field = name => doc.querySelector('[name="' + name + '"]');

  const STORE = "kikzill.assistant";

  /* Sur un fichier ouvert directement, certains navigateurs refusent la
     memoire locale. On verifie plutot que de promettre a tort. */
  const storage = (function () {
    try {
      global.localStorage.setItem(STORE + ".essai", "1");
      global.localStorage.removeItem(STORE + ".essai");
      return global.localStorage;
    } catch (err) {
      return null;
    }
  })();

  /* Racine du projet, telle que le navigateur la voit. On ne decode pas :
     un dossier nomme « Mes jeux » doit ressortir en Mes%20jeux, sinon
     l'adresse se coupe au premier espace une fois collee dans OBS. */
  const base = global.location.href.replace(/[^/?#]*(?:[?#].*)?$/, "");

  /* ------------------------------------------------------------
     Les modes disponibles, a plat
     ------------------------------------------------------------ */
  const entries = [];
  Object.keys(games).forEach(gameKey => {
    const game = games[gameKey];
    Object.keys(game.modes).forEach(modeKey => {
      entries.push({
        gameKey: gameKey,
        modeKey: modeKey,
        game:    game,
        mode:    game.modes[modeKey]
      });
    });
  });

  /* ------------------------------------------------------------
     Les cartes de l'etape 3
     ------------------------------------------------------------ */
  const modesBox = $("#modes");

  entries.forEach((entry, index) => {
    const label = doc.createElement("label");
    label.className = "w-choice";

    const input = doc.createElement("input");
    input.type  = "radio";
    input.name  = "mode";
    input.value = entry.gameKey + ":" + entry.modeKey;
    input.checked = index === 0;

    const box = doc.createElement("span");
    box.className = "w-choice__box";

    const strong = doc.createElement("strong");
    strong.textContent = entry.game.label + " — " + (entry.mode.label || entry.modeKey);
    const em = doc.createElement("em");
    em.textContent = entry.mode.desc || "";
    box.append(strong, em);

    label.append(input, box);
    modesBox.appendChild(label);
  });

  function currentEntry() {
    const picked = doc.querySelector('[name="mode"]:checked');
    if (!picked) return entries[0];
    const parts = picked.value.split(":");
    return entries.filter(e => e.gameKey === parts[0] && e.modeKey === parts[1])[0] || entries[0];
  }

  /* ------------------------------------------------------------
     Affichage conditionnel
     ------------------------------------------------------------ */
  function updateVisibility() {
    const how = (doc.querySelector('[name="lancement"]:checked') || {}).value || "points";
    doc.querySelectorAll("[data-when]").forEach(node => {
      node.hidden = node.getAttribute("data-when") !== how;
    });

    const robot = field("robot").value;
    doc.querySelectorAll("[data-when-robot]").forEach(node => {
      node.hidden = node.getAttribute("data-when-robot") !== robot;
    });
  }

  /* ------------------------------------------------------------
     Ce que l'assistant a compris
     ------------------------------------------------------------ */
  function value(name) {
    const node = field(name);
    if (!node) return "";
    return node.type === "checkbox" ? node.checked : String(node.value).trim();
  }

  function phraseFor() {
    const how = (doc.querySelector('[name="lancement"]:checked') || {}).value || "points";
    if (how === "commande") return value("commande");

    const manual = value("phrase");
    if (manual) return manual;

    const reward = value("recompense");
    return reward ? "redeemed " + reward : "";
  }

  function operatorsFor() {
    const how = (doc.querySelector('[name="lancement"]:checked') || {}).value || "points";
    if (how === "commande") return [];
    const robot = field("robot").value;
    const name  = robot === "autre" ? value("robotAutre") : robot;
    return name ? [name.toLowerCase()] : [];
  }

  const COIN_MOTS = {
    haut: "en haut de l'écran",
    bas:  "en bas de l'écran"
  };

  function coinChoisi() {
    return (doc.querySelector('[name="coin"]:checked') || {}).value || "haut";
  }

  /* Le curseur parle en pourcents, l'overlay en facteur. La conversion
     vit ici pour que l'adresse et le texte affiche ne divergent jamais. */
  function taillePct() {
    const pct = parseInt(value("taille"), 10);
    return Number.isFinite(pct) ? pct : 100;
  }

  /* Ce qui empeche de fabriquer une adresse utilisable. */
  function troubles() {
    const list = [];
    const how  = (doc.querySelector('[name="lancement"]:checked') || {}).value || "points";

    if (!value("chaine")) list.push("Indique le nom de ta chaine a l'etape 1.");

    if (how === "points") {
      if (!value("recompense") && !value("phrase")) {
        list.push("Donne le nom exact de ta recompense a l'etape 2.");
      }
      if (field("robot").value === "autre" && !value("robotAutre")) {
        list.push("Donne le nom du robot qui annonce la recompense.");
      }
    } else if (!value("commande")) {
      list.push("Ecris la commande a taper dans le chat, a l'etape 2.");
    }

    if (value("jeton") && !value("bot")) {
      list.push("Indique le compte qui ecrira dans le chat, a l'etape 5.");
    }
    return list;
  }

  /* ------------------------------------------------------------
     Fabrication de l'adresse
     ------------------------------------------------------------ */
  function buildUrl(extra) {
    const entry  = currentEntry();

    /* Deux sacs, et la difference est une question de securite.

       params  part apres le « ? » : le navigateur l'envoie au serveur a
               chaque chargement, et les serveurs journalisent les adresses.
       secrets part apres le « # » : un navigateur n'envoie JAMAIS le
               fragment au serveur. C'est la pour ca que le flux OAuth de
               Twitch y renvoie lui-meme ses jetons.

       Donc rien d'identifiant dans params. */
    const params  = new global.URLSearchParams();
    const secrets = new global.URLSearchParams();

    params.set("mode", entry.modeKey);
    params.set("chaine", value("chaine"));

    const phrase = phraseFor();
    if (phrase) params.set("phrase", phrase);

    const operators = operatorsFor();
    if (operators.length) params.set("qui", operators.join(","));

    const how = (doc.querySelector('[name="lancement"]:checked') || {}).value || "points";
    if (how === "commande" && value("mods")) params.set("mods", "1");

    if (value("bot") && value("jeton")) {
      secrets.set("bot", value("bot"));
      secrets.set("jeton", value("jeton"));
    }

    const message = value("message");
    if (message && message !== (entry.mode.announce || "")) params.set("message", message);

    [["tempsmort", 10], ["duree", 7], ["suspense", 2.2], ["affichage", 12]].forEach(pair => {
      const raw = value(pair[0]);
      if (raw !== "" && parseFloat(raw) !== pair[1]) params.set(pair[0], raw);
    });

    /* Place et taille : on n'ecrit que ce qui s'ecarte du reglage d'usine,
       pour que l'adresse reste courte et lisible une fois collee dans OBS. */
    if (coinChoisi() !== "haut") params.set("coin", coinChoisi());

    const pct = taillePct();
    if (pct !== 100) params.set("taille", String(pct / 100));

    if (extra) Object.keys(extra).forEach(key => params.set(key, extra[key]));

    const adresse = base + entry.game.page + "?" + params.toString();
    const caches  = secrets.toString();
    return caches ? adresse + "#" + caches : adresse;
  }

  /* ------------------------------------------------------------
     Mise a jour de la page
     ------------------------------------------------------------ */
  const out        = $("#url-out");
  const secretNote = $("#secret-note");
  const warn       = $("#warn");
  const result    = doc.querySelector(".w-result");
  const etapes    = doc.querySelectorAll("[data-step]");
  const echo      = $("#phrase-echo");
  const copyBtn   = $("#copy");
  const tryBtn    = $("#try");
  const msgHelp   = $("#message-help");
  const tailleEcho = $("#taille-echo");

  /* Hauteur du bandeau a sa taille maximale, mesuree sur l'overlay.
     L'afficher en pixels evite le « 60 %, mais 60 % de quoi ? », et
     dit tout de suite ce que ca coute a l'image du jeu. */
  const BANDEAU_PX = 169;

  let messageTouched = false;
  field("message").addEventListener("input", () => { messageTouched = true; });

  function refresh() {
    updateVisibility();

    const entry = currentEntry();

    /* Le message suit le mode choisi tant qu'on n'y a pas touche. Et si un
       message personnalise parle d'un rail absent de ce mode (un {arme}
       garde en passant de « les deux » a « Warframe seule »), on revient
       au message du mode : sinon le chat afficherait « {arme} ». */
    const available = entry.mode.sources;
    const orphan = (field("message").value.match(/\{(\w+)\}/g) || [])
      .some(token => available.indexOf(token.slice(1, -1)) === -1);

    if (!messageTouched || orphan) {
      field("message").value = entry.mode.announce || "";
      messageTouched = false;
    }
    const pct = taillePct();
    tailleEcho.textContent = pct + " % — une bande d'environ " +
      Math.round(BANDEAU_PX * pct / 100) + " pixels de haut, " +
      COIN_MOTS[coinChoisi()] + ".";

    msgHelp.textContent = "Disponible : " +
      entry.mode.sources.map(key => "{" + key + "}").join(", ") +
      " — remplace par le resultat tire au sort.";

    /* La commande et la recompense proposees suivent le mode. */
    field("commande").placeholder  = "!" + entry.modeKey;
    field("recompense").placeholder =
      (entry.mode.trigger || "").replace(/^redeemed\s*/i, "") || entry.mode.title;

    /* Chaque etape s'allume quand elle est renseignee : on voit d'un coup
       d'oeil ce qu'il reste a faire. */
    const how0 = (doc.querySelector('[name="lancement"]:checked') || {}).value || "points";
    const robotOk = field("robot").value !== "autre" || !!value("robotAutre");
    const faites = {
      chaine:    !!value("chaine"),
      lancement: !!phraseFor() && (how0 === "commande" || robotOk),
      mode:      true
    };
    /* Cumulatif : une etape ne s'allume que si les precedentes le sont.
       Sinon la 3, toujours valide, s'allumerait avant les deux autres et
       on lirait « il manque le debut » au lieu de « voila ou j'en suis ». */
    let avantOk = true;
    Array.prototype.forEach.call(etapes, function (node) {
      avantOk = avantOk && !!faites[node.getAttribute("data-step")];
      node.classList.toggle("is-done", avantOk);
    });

    const list = troubles();
    if (list.length) {
      warn.hidden = false;
      warn.textContent = list.join(" ");
      result.hidden = true;
      out.value = "";
      copyBtn.disabled = tryBtn.disabled = true;
      echo.textContent = "";
    } else {
      result.hidden = false;
      warn.hidden = true;
      warn.textContent = "";
      out.value = buildUrl(null);
      copyBtn.disabled = tryBtn.disabled = false;

      /* Le jeton vit apres le # pour ne pas partir chez l'hebergeur.
         Du coup il FAUT copier l'adresse entiere : quelqu'un qui
         s'arrete au # aurait une roulette muette sans savoir pourquoi. */
      const aUnJeton = !!(value("bot") && value("jeton"));
      secretNote.hidden = !aUnJeton;
      secretNote.textContent = aUnJeton
        ? "Copie l'adresse en entier, y compris ce qui suit le « # » : "
          + "ton jeton est la, et c'est ce qui l'empeche d'etre envoye a "
          + "l'hebergeur du site."
        : "";

      const how = (doc.querySelector('[name="lancement"]:checked') || {}).value;
      const who = operatorsFor();
      echo.textContent = how === "commande"
        ? 'La roulette partira quand toi' + (value("mods") ? ", ou un de tes moderateurs," : "") +
          ' ecriras « ' + phraseFor() + ' » dans le chat.'
        : 'La roulette partira quand ' + (who[0] || "le robot") +
          ' ecrira un message contenant « ' + phraseFor() + ' ».';
    }

    save();
  }

  /* ------------------------------------------------------------
     Memoire du navigateur
     ------------------------------------------------------------ */
  const NAMES = ["chaine", "lancement", "recompense", "robot", "robotAutre", "phrase",
                 "commande", "mods", "mode", "bot", "jeton", "message",
                 "tempsmort", "duree", "suspense", "affichage", "coin", "taille"];

  /* Boutons radio : la valeur est celle qui est cochee, pas celle du
     premier element du groupe. field() rendrait toujours le premier. */
  const RADIOS = ["lancement", "mode", "coin"];

  function save() {
    const data = {};
    NAMES.forEach(name => {
      const node = RADIOS.indexOf(name) !== -1
        ? doc.querySelector('[name="' + name + '"]:checked')
        : field(name);
      if (!node) return;
      data[name] = node.type === "checkbox" ? node.checked : node.value;
    });
    data.messageTouched = messageTouched;
    if (!storage) return;
    try { storage.setItem(STORE, JSON.stringify(data)); } catch (err) { /* tant pis */ }
  }

  function load() {
    if (!storage) return;
    let data = null;
    try { data = JSON.parse(storage.getItem(STORE) || "null"); } catch (err) { data = null; }
    if (!data) return;

    NAMES.forEach(name => {
      if (!(name in data)) return;
      if (RADIOS.indexOf(name) !== -1) {
        const node = doc.querySelector('[name="' + name + '"][value="' + data[name] + '"]');
        if (node) node.checked = true;
        return;
      }
      const node = field(name);
      if (!node) return;
      if (node.type === "checkbox") node.checked = !!data[name];
      else node.value = data[name];
    });
    messageTouched = !!data.messageTouched;
  }

  /* ------------------------------------------------------------
     Premiere visite : on reprend ce qui est deja dans config.js
     ------------------------------------------------------------ */
  function seedFromConfig() {
    const tw = cfg.twitch || {};
    if (tw.channel)  field("chaine").value = tw.channel;
    if (tw.username) field("bot").value    = tw.username;
    if (tw.password) field("jeton").value  = tw.password;

    const ops = (cfg.operators || []).filter(name => name.toLowerCase() !== (tw.channel || "").toLowerCase());
    if (ops.length) {
      const known = ["own3d", "streamelements", "nightbot", "streamlabs", "moobot"];
      const first = ops[0].toLowerCase();
      if (known.indexOf(first) !== -1) field("robot").value = first;
      else { field("robot").value = "autre"; field("robotAutre").value = ops[0]; }
    }
  }

  /* ------------------------------------------------------------
     Boutons
     ------------------------------------------------------------ */
  function flash(button, text) {
    const label = button.textContent;
    button.textContent = text;
    setTimeout(() => { button.textContent = label; }, 1600);
  }

  copyBtn.addEventListener("click", () => {
    const done = () => flash(copyBtn, "Copie !");
    if (global.navigator.clipboard && global.navigator.clipboard.writeText) {
      global.navigator.clipboard.writeText(out.value).then(done, () => {
        out.select(); doc.execCommand("copy"); done();
      });
    } else {
      out.select(); doc.execCommand("copy"); done();
    }
  });

  tryBtn.addEventListener("click", () => {
    const url = buildUrl({ test: "1" });
    /* Si le navigateur bloque la nouvelle fenetre, on y va dans celle-ci :
       l'assistant garde les reponses, il suffit de revenir en arriere. */
    const opened = global.open(url, "_blank");
    if (!opened) global.location.href = url;
  });

  $("#reveal").addEventListener("change", event => {
    field("jeton").type = event.target.checked ? "text" : "password";
  });

  $("#reset").addEventListener("click", () => {
    if (storage) { try { storage.removeItem(STORE); } catch (err) { /* tant pis */ } }
    global.location.reload();
  });

  /* ------------------------------------------------------------
     Verification de la connexion au chat
     ------------------------------------------------------------ */
  const status    = $("#status");
  const verifyBtn = $("#verify");

  function setStatus(kind, text) {
    status.className = "w-status w-status--" + kind;
    status.textContent = text;
  }

  verifyBtn.addEventListener("click", () => {
    const channel = value("chaine");
    if (!channel) { setStatus("bad", "Indique d'abord le nom de ta chaine."); return; }
    if (typeof global.tmi === "undefined") {
      setStatus("bad", "Le composant de chat n'est pas charge : recharge la page.");
      return;
    }

    verifyBtn.disabled = true;
    setStatus("wait", "Connexion en cours…");

    const bot   = value("bot");
    const jeton = value("jeton");
    const options = { options: { debug: false }, channels: [channel] };
    if (bot && jeton) {
      options.identity = { username: bot, password: jeton.replace(/^oauth:/i, "") };
    }

    const client = new global.tmi.Client(options);
    let settled  = false;

    const finish = (kind, text) => {
      if (settled) return;
      settled = true;
      verifyBtn.disabled = false;
      setStatus(kind, text);
      try { client.disconnect(); } catch (err) { /* deja ferme */ }
    };

    setTimeout(() => finish("bad", "Pas de reponse de Twitch. Verifie ta connexion internet."), 12000);

    client.connect().then(
      () => finish("good", bot && jeton
        ? "Connecte au chat de " + channel + ". La roulette pourra annoncer le resultat."
        : "Connecte au chat de " + channel + ", en lecture. La roulette se declenchera, sans ecrire."),
      err => {
        const text = String((err && err.message) || err || "");
        if (/login|auth/i.test(text)) {
          finish("bad", "Twitch a refuse le jeton. Reprends-en un sur twitchapps.com/tmi, " +
                        "connecte avec le compte « " + (bot || "?") + " ».");
        } else {
          finish("bad", "Connexion impossible : " + (text || "raison inconnue") + ".");
        }
      }
    );
  });

  /* ------------------------------------------------------------
     Avant de partager le dossier
     ------------------------------------------------------------
     shared/config.js n'est pas suivi par git, mais il part avec le
     dossier si on le copie ou qu'on le met dans un ZIP. S'il contient
     un jeton, c'est celui du proprietaire : on le dit franchement.
     ------------------------------------------------------------ */
  (function shareWarning() {
    const user = K.configUser;
    if (!user || !user.twitch) return;
    const hasSecret = !!(user.twitch.password || user.twitch.username);
    if (!hasSecret) return;

    const box = $("#share-warn");
    box.hidden = false;
    box.textContent =
      "Ce dossier contient tes identifiants Twitch dans le fichier " +
      "shared/config.js. Supprime ce fichier avant de donner une copie du " +
      "dossier a quelqu'un : l'assistant n'en a pas besoin, tout passe par " +
      "l'adresse OBS.";
  })();

  /* ------------------------------------------------------------
     Demarrage
     ------------------------------------------------------------ */
  const footNote = $("#foot-note");
  if (storage) {
    footNote.textContent = "Tes reponses restent dans ce navigateur. Reviens sur cette page quand tu veux : elles y seront encore.";
    $("#reset").hidden = false;
  } else {
    footNote.textContent = "Ce navigateur ne garde pas tes reponses pour un fichier ouvert directement. Garde l'adresse obtenue quelque part, ou refais l'assistant si besoin.";
  }

  seedFromConfig();
  load();
  doc.addEventListener("input",  refresh);
  doc.addEventListener("change", refresh);
  refresh();
})(window);
