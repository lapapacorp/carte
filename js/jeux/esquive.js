// 🦌 ESQUIVE LES BOULES DE NEIGE
// Un niveau toutes les 10 s : plus de boules, plus vite, et le vent se lève.
JEUX.push({
  id: "esquive",
  nom: "Esquive les boules",
  emoji: "🦌",
  image: "img/sprites/renne.webp",
  desc: "Les boules de neige pleuvent sur ton renne : tiens le plus longtemps possible. Toutes les 10 s, le vent souffle plus fort !",
  commandes: "Glisse la souris ou le doigt, ou flèches ← →",
  sens: "desc",
  format: (s) => String(s).replace(".", ",") + " s",
  lancer(zone, fin) {
    const M = Moteur, C = M.C, W = 480, H = 320;
    const cv = M.canvas(zone, W, H), ctx = cv.ctx, p = M.partie(fin);
    const ctrl = M.controleHorizontal(p, cv, 240, 380);
    const Y = 290;
    let t = 0, boules = [], prochain = 0.3, niveau = 1, annonce = 2, vent = 0, regard = 1, xAvant = 240;
    const rafales = Array.from({ length: 40 }, () => ({ x: M.hasard(0, W), y: M.hasard(10, H - 40), l: M.hasard(30, 90), v: M.hasard(0.7, 1.3) }));

    p.boucle((dt) => {
      t += dt;
      const nouveau = 1 + Math.floor(t / 10);
      if (nouveau > niveau) { niveau = nouveau; annonce = 2; M.son("niveau"); }
      // Le vent change de sens doucement, et devient plus fort à chaque niveau
      const force = (niveau - 1) * 22;
      vent = force * Math.sin(t * 0.45) + force * 0.4 * Math.sin(t * 1.7);

      ctrl.maj(dt, 18, W - 18);
      if (Math.abs(ctrl.x - xAvant) > 0.5) regard = ctrl.x < xAvant ? 1 : -1;
      xAvant = ctrl.x;

      prochain -= dt;
      if (prochain <= 0) {
        const r = M.hasard(8, 13 + Math.min(niveau, 8) * 1.2);
        boules.push({ x: M.hasard(-40, W + 40), y: -r, r, vy: M.hasard(130, 180) + t * 4.5, vx: M.hasard(-15, 15) });
        prochain = Math.max(0.1, 0.55 - t * 0.0105);
      }
      boules.forEach((b) => { b.y += b.vy * dt; b.x += (b.vx + vent * 1.6) * dt; });
      boules = boules.filter((b) => b.y < H + 30 && b.x > -80 && b.x < W + 80);

      // ---- Dessin ----
      M.fond(ctx, W, H);
      // Les traits de vent : plus nombreux et plus visibles avec le niveau
      const nbRafales = Math.min(rafales.length, (niveau - 1) * 5);
      ctx.lineCap = "round";
      for (let i = 0; i < nbRafales; i++) {
        const r = rafales[i];
        r.x += vent * 6 * r.v * dt;
        if (r.x > W + 100) r.x = -100;
        if (r.x < -100) r.x = W + 100;
        const a = Math.min(0.45, Math.abs(vent) / 120);
        ctx.strokeStyle = "rgba(232,244,253," + a + ")";
        ctx.lineWidth = 1.5;
        const l = r.l * Math.sign(vent || 1);
        ctx.beginPath();
        ctx.moveTo(r.x, r.y);
        ctx.quadraticCurveTo(r.x - l * 0.5, r.y - 6, r.x - l, r.y);
        ctx.stroke();
      }
      ctx.fillStyle = C.carte;
      ctx.fillRect(0, Y + 16, W, 20);
      boules.forEach((b) => {
        M.rond(ctx, b.x, b.y, b.r, C.blanc);
        M.rond(ctx, b.x + b.r * 0.3, b.y + b.r * 0.3, b.r * 0.45, "rgba(169,214,245,0.7)");
      });
      ctx.save();
      ctx.translate(ctrl.x, Y);
      // le renne dessiné regarde à droite : on le retourne quand il file vers la gauche
      if (!M.sprite(ctx, "renne", 0, 20, 58, regard === 1)) { ctx.scale(regard, 1); M.emoji(ctx, "🦌", 0, 0, 36); }
      ctx.restore();
      M.texte(ctx, t.toFixed(1).replace(".", ",") + " s", W - 12, 22, 18, C.blanc, "right");
      M.badge(ctx, "NIV. " + niveau, 10, 22);
      if (Math.abs(vent) > 15) M.texte(ctx, (vent > 0 ? "vent →" : "← vent"), W / 2, 22, 13, C.clair);
      if (annonce > 0) {
        annonce -= dt;
        M.annonce(ctx, "Niveau " + niveau, annonce, W, H, niveau === 1 ? "Esquive !" : "Le vent forcit…");
      }

      for (const b of boules) {
        const dx = b.x - ctrl.x, dy = b.y - (Y + 2);
        if (dx * dx + dy * dy < (b.r + 13) ** 2) { M.son("aie"); p.terminer(Math.round(t * 10) / 10); break; }
      }
    });
    return p.arreter;
  }
});
