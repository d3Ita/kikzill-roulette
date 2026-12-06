/* ============================================================
   KIKZILL ROULETTE — LIEN TWITCH
   ------------------------------------------------------------
   Un seul client tmi.js par page. Les overlays s'abonnent a une
   phrase declencheuse ; le routage et les droits sont ici.

   Sans identifiants de bot, la connexion est anonyme : la roulette
   LIT le chat et se declenche normalement, elle n'ecrit rien. Un
   streamer n'a donc besoin que de sa chaine pour demarrer.
   ============================================================ */
(function (global) {
  "use strict";

  const K   = global.Kikzill = global.Kikzill || {};
  const cfg = K.config || {};

  const subscriptions = [];
  let client = null;

  /* --- Droits : on accepte le login (stable) ET le nom affiche, sans
         tenir compte de la casse. --- */
  function isOperator(tags) {
    const allowed = (cfg.operators || []).map(name => String(name).toLowerCase());
    const login   = String(tags["username"] || "").toLowerCase();
    const display = String(tags["display-name"] || "").toLowerCase();

    if (allowed.indexOf(login) !== -1 || allowed.indexOf(display) !== -1) return true;

    if (cfg.allowBroadcaster) {
      const isOwner = (tags["room-id"] && tags["room-id"] === tags["user-id"]) ||
                      !!(tags.badges && tags.badges.broadcaster);
      if (isOwner) return true;
    }

    if (cfg.allowMods && tags.mod === true) return true;
    return false;
  }

  function buildClient(withIdentity) {
    if (typeof global.tmi === "undefined") {
      throw new Error("tmi.js n'est pas charge : verifie l'ordre des balises <script>.");
    }

    const options = {
      options:  { debug: !!cfg.twitch.debug },
      channels: [cfg.twitch.channel]
    };

    /* Avec identifiants : le bot peut parler. Sans : lecture seule. */
    if (withIdentity) {
      options.identity = {
        username: cfg.twitch.username,
        password: cfg.twitch.password
      };
    }

    return new global.tmi.Client(options);
  }

  /* Appeles quand la roulette retombe en lecture seule. */
  const downgrades = [];

  /* Branche le routage des messages sur un client. */
  function listen(target) {
    target.on("message", (channel, tags, message, self) => {
      if (self) return;
      if (!isOperator(tags)) return;

      for (const sub of subscriptions) {
        if (message.indexOf(sub.phrase) !== -1) {
          sub.handler({ channel: channel, tags: tags, message: message });
          return;           // une seule roulette par message
        }
      }
    });
  }

  /* Dernier recours : se connecter sans identifiants.
     Un jeton perime ou revoque ne doit PAS arreter la roulette. Elle perd
     la parole dans le chat, elle garde le tirage et l'affichage. */
  function connectAnonymously(reason) {
    console.warn(
      "[kikzill] " + reason + " La roulette continue en lecture seule : " +
      "elle se declenchera, sans ecrire dans le chat. Pour retrouver les " +
      "annonces, refais ton jeton sur twitchapps.com/tmi."
    );
    cfg.twitch.announce = false;
    cfg.anonymous = true;

    /* Un console.warn ne sert a rien a un streamer : il n'ouvre jamais la
       console. On previent l'overlay, qui l'affichera a l'ecran. */
    downgrades.forEach(function (handler) {
      try { handler(reason); } catch (err) { console.error("[kikzill]", err); }
    });

    try {
      client = buildClient(false);
    } catch (err) {
      console.error("[kikzill]", err.message);
      return Promise.resolve(false);
    }

    listen(client);

    return client.connect()
      .then(() => {
        console.log("[kikzill] connecte au chat de " + cfg.twitch.channel + " (lecture seule)");
        return true;
      })
      .catch(err => {
        console.error("[kikzill] connexion Twitch impossible :", err);
        return false;
      });
  }

  const twitch = {

    /* Previenu quand la roulette perd la parole dans le chat : jeton
       refuse, autorisation retiree, mot de passe change. L'overlay s'en
       sert pour le dire a l'ecran plutot que dans la console. */
    onDowngrade(handler) {
      if (typeof handler === "function") downgrades.push(handler);
    },

    /* Abonne un gestionnaire a une phrase presente dans le chat. */
    onTrigger(phrase, handler) {
      if (!phrase) throw new Error("onTrigger : phrase declencheuse manquante.");
      subscriptions.push({ phrase: String(phrase), handler: handler });
    },

    /* Ecrit dans le chat, si l'annonce est activee. */
    say(channel, message) {
      if (!cfg.twitch.announce || !client || !channel) return;
      try {
        client.say(channel, message);
      } catch (err) {
        console.warn("[kikzill] impossible d'ecrire dans le chat :", err);
      }
    },

    /* Se connecte et branche le routage. Ne rejette jamais : un echec de
       connexion ne doit pas empecher l'overlay de fonctionner en test. */
    connect() {
      if (!cfg.twitch || !cfg.twitch.channel) {
        console.error("[kikzill] pas de chaine Twitch : connexion annulee.");
        return Promise.resolve(false);
      }

      const withIdentity = !cfg.anonymous;

      try {
        client = buildClient(withIdentity);
      } catch (err) {
        console.error("[kikzill]", err.message);
        return Promise.resolve(false);
      }

      listen(client);

      return client.connect()
        .then(() => {
          console.log(
            "[kikzill] connecte au chat de " + cfg.twitch.channel +
            (withIdentity ? "" : " (lecture seule)")
          );
          return true;
        })
        .catch(err => {
          const text = String((err && err.message) || err || "");

          /* Jeton refuse : on retombe en lecture seule plutot que de
             laisser la roulette muette ET inerte. */
          if (withIdentity) {
            return connectAnonymously("Twitch a refuse le compte du bot (" + (text || "raison inconnue") + ").");
          }

          console.error("[kikzill] connexion Twitch impossible :", err);
          return false;
        });
    }
  };

  K.twitch = twitch;
})(window);
