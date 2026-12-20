// 🎁 ATTRAPE-CADEAUX
JEUX.push({
  id: "cadeaux",
  nom: "Attrape-cadeaux",
  emoji: "🎁",
  desc: "Attrape les cadeaux (+1) et les étoiles dorées (+5). Le charbon te coûte une vie, tu en as 3 !",
  commandes: "Glisse la souris ou le doigt, ou flèches ← →",
  sens: "desc",
  format: (s) => s + " pts",
  lancer(zone, fin) {
    const M = Moteur, C = M.C;
    const cv = M.canvas(zone, 480, 320), ctx = cv.ctx, p = M.partie(fin);
    const ctrl = M.controleHorizontal(p, cv, 240, 460);
    const Y = 290;
    let score = 0, vies = 3, objets = [], prochain = 0.4, t = 0, flash = 0;

    p.boucle((dt) => {
      t += dt;
      ctrl.maj(dt, 26, 454);
      prochain -= dt;
      if (prochain <= 0) {
        const tirage = Math.random();
        const type = tirage < 0.1 ? "etoile" : tirage < 0.38 ? "charbon" : "cadeau";
        objets.push({ type, x: M.hasard(20, 460), y: -20, vy: M.hasard(140, 200) + t * 4 });
        prochain = Math.max(0.25, 0.7 - t * 0.008);
      }
      objets.forEach((o) => (o.y += o.vy * dt));

      // Attrapé ?
      objets = objets.filter((o) => {
        if (o.y > Y - 22 && o.y < Y + 12 && Math.abs(o.x - ctrl.x) < 32) {
          if (o.type === "cadeau") score += 1;
          if (o.type === "etoile") score += 5;
          if (o.type === "charbon") { vies -= 1; flash = 0.3; }
          return false;
        }
        return o.y < 340;
      });

      M.fond(ctx, 480, 320);
      if (flash > 0) { flash -= dt; ctx.fillStyle = "rgba(255,80,80,0.25)"; ctx.fillRect(0, 0, 480, 320); }
      objets.forEach((o) => {
        if (o.type === "cadeau") M.emoji(ctx, "🎁", o.x, o.y, 28);
        if (o.type === "etoile") M.emoji(ctx, "⭐", o.x, o.y, 28);
        if (o.type === "charbon") {
          M.rond(ctx, o.x, o.y, 12, "#26262b");
          M.rond(ctx, o.x - 4, o.y - 4, 3, "rgba(255,255,255,0.25)");
        }
      });
      M.emoji(ctx, "🧺", ctrl.x, Y, 40);
      M.texte(ctx, score + " pts", 468, 22, 18, C.blanc, "right");
      M.texte(ctx, "❤️".repeat(Math.max(0, vies)), 12, 22, 16, C.blanc, "left");

      if (vies <= 0) p.terminer(score);
    });
    return p.arreter;
  }
});
