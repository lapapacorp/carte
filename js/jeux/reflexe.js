// ⚡ RÉFLEXE ÉTOILÉ
JEUX.push({
  id: "reflexe",
  nom: "Réflexe étoilé",
  emoji: "⚡",
  image: "img/sprites/eclair-chrono.webp",
  desc: "Clique dès que l'étoile s'allume. 5 essais, on garde ta moyenne. Trop tôt (ou moins de 100 ms, impossible pour un humain !) = essai à refaire.",
  commandes: "Clic, toucher ou Espace",
  pause: false,
  sens: "asc", // ici, le plus petit temps gagne
  format: (s) => s + " ms",
  lancer(zone, fin) {
    const M = Moteur, p = M.partie(fin);
    const boite = M.el("div", "jeu-dom reflexe");
    const info = M.el("div", "jeu-info", "Essai 1 / 5");
    const etoile = M.el("button", "etoile-reflexe", "✦");
    etoile.type = "button";
    const consigne = M.el("div", "reflexe-consigne", "Attends que l'étoile s'allume…");
    const essais = M.el("div", "reflexe-essais");
    boite.append(info, etoile, consigne, essais);
    zone.appendChild(boite);

    const temps = [];
    let etat = "attente", depart = 0, minuteur = 0;

    function attendre() {
      etat = "attente";
      etoile.className = "etoile-reflexe";
      consigne.textContent = "Attends que l'étoile s'allume…";
      info.textContent = "Essai " + (temps.length + 1) + " / 5";
      const id = ++minuteur;
      p.plusTard(() => {
        if (id !== minuteur || etat !== "attente") return;
        etat = "go";
        etoile.className = "etoile-reflexe allumee";
        consigne.textContent = "MAINTENANT !";
        depart = performance.now();
      }, M.hasard(1200, 3500));
    }
    function clic() {
      const anticipe = etat === "go" && performance.now() - depart < 100;
      if (etat === "attente" || anticipe) {
        if (anticipe) etat = "attente";
        M.son("aie");
        etat = "pause";
        minuteur++;
        etoile.className = "etoile-reflexe trop-tot";
        consigne.textContent = "Trop tôt ! On recommence cet essai…";
        p.plusTard(attendre, 1200);
      } else if (etat === "go") {
        M.son("piece");
        const ms = Math.round(performance.now() - depart);
        temps.push(ms);
        etat = "pause";
        etoile.className = "etoile-reflexe";
        consigne.textContent = ms + " ms";
        essais.textContent = temps.map((t) => t + " ms").join("  ·  ");
        if (temps.length === 5) {
          const moyenne = Math.round(temps.reduce((a, b) => a + b, 0) / 5);
          consigne.textContent = "Moyenne : " + moyenne + " ms";
          p.terminer(moyenne);
        } else {
          p.plusTard(attendre, 900);
        }
      }
    }
    p.on(etoile, "pointerdown", (e) => { e.preventDefault(); clic(); });
    p.on(window, "keydown", (e) => { if (e.key === " ") { e.preventDefault(); clic(); } });
    attendre();
    return p.arreter;
  }
});
