// 🎁 ATTRAPE-CADEAUX
JEUX.push({
  id: "cadeaux",
  nom: "Attrape-cadeaux",
  emoji: "🎁",
  image: "img/sprites/cadeau-rouge.webp",
  desc: "Attrape les cadeaux (+1) et les étoiles dorées (+5). Le charbon te coûte une vie, tu en as 3 !",
  commandes: "Glisse la souris ou le doigt, ou flèches ← →",
  sens: "desc",
  format: (s) => s + " pts",
  lancer(zone, fin) {
    const M = Moteur, C = M.C;
    const cv = M.canvas(zone, 480, 320), ctx = cv.ctx, p = M.partie(fin);
    const ctrl = M.controleHorizontal(p, cv, 240, 460);
    const Y = 290;
    let score = 0, vies = 3, objets = [], prochain = 0.4, t = 0, flash = 0, textes = [];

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
          if (o.type === "cadeau") { score += 1; M.son("piece"); textes.push({ txt: "+1", x: o.x, y: Y - 30, t: 0.6, coul: C.blanc }); }
          if (o.type === "etoile") { score += 5; M.son("bonus"); textes.push({ txt: "+5", x: o.x, y: Y - 30, t: 0.8, coul: C.or }); }
          if (o.type === "charbon") { vies -= 1; M.son("aie"); flash = 0.45; textes.push({ txt: "−1 ❤️", x: o.x, y: Y - 34, t: 0.9, coul: "#ff8a7a" }); }
          return false;
        }
        return o.y < 340;
      });

      M.fond(ctx, 480, 320);
      objets.forEach((o) => {
        if (o.type === "cadeau" && !M.sprite(ctx, o.x % 2 < 1 ? "cadeau-rouge" : "cadeau-vert", o.x, o.y + 17, 36)) M.emoji(ctx, "🎁", o.x, o.y, 28);
        if (o.type === "etoile" && !M.sprite(ctx, "etoile", o.x, o.y + 18, 38)) M.emoji(ctx, "⭐", o.x, o.y, 28);
        if (o.type === "charbon") {
          M.rond(ctx, o.x, o.y, 12, "#26262b");
          M.rond(ctx, o.x - 4, o.y - 4, 3, "rgba(255,255,255,0.25)");
        }
      });
      // Le panier tremble quand on attrape du charbon
      const secousse = flash > 0 ? Math.sin(flash * 60) * 5 : 0;
      if (!M.sprite(ctx, "panier", ctrl.x + secousse, Y + 22, 58)) M.emoji(ctx, "🧺", ctrl.x + secousse, Y, 40);
      textes.forEach((tx) => { tx.t -= dt; tx.y -= 40 * dt; ctx.globalAlpha = Math.min(1, tx.t * 2); M.texte(ctx, tx.txt, tx.x, tx.y, 16, tx.coul); ctx.globalAlpha = 1; });
      textes = textes.filter((tx) => tx.t > 0);
      // Liseré rouge sur les bords (sans voiler le jeu)
      if (flash > 0) {
        flash -= dt;
        const v = ctx.createRadialGradient(240, 160, 140, 240, 160, 300);
        v.addColorStop(0, "rgba(224,90,74,0)");
        v.addColorStop(1, "rgba(224,90,74," + Math.min(0.55, flash * 1.3) + ")");
        ctx.fillStyle = v;
        ctx.fillRect(0, 0, 480, 320);
      }
      M.texte(ctx, score + " pts", 468, 22, 18, C.blanc, "right");
      M.coeurs(ctx, Math.max(0, vies), 12, 22, 16);

      if (vies <= 0) p.terminer(score);
    });
    return p.arreter;
  }
});
