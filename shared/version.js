/* ============================================================
   KIKZILL ROULETTE — VERIFICATION DE VERSION
   ------------------------------------------------------------
   Compare la version locale a la version publiee. Purement
   informatif : jamais d'alert() qui bloquerait OBS, et toute
   erreur reseau est avalee.
   ============================================================ */
(function (global) {
  "use strict";

  const K   = global.Kikzill = global.Kikzill || {};
  const cfg = K.config;

  K.checkVersion = function checkVersion() {
    if (!cfg.versionUrl) return Promise.resolve(null);

    return fetch(cfg.versionUrl, { cache: "no-store" })
      .then(response => {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.json();
      })
      .then(remote => {
        if (remote && remote.version && remote.version !== cfg.version) {
          console.log(`[kikzill] nouvelle version disponible : ${remote.version} (locale : ${cfg.version})`);
        } else {
          console.log(`[kikzill] version ${cfg.version} — a jour`);
        }
        return remote;
      })
      .catch(err => {
        console.warn("[kikzill] verification de version impossible :", err.message);
        return null;
      });
  };
})(window);
