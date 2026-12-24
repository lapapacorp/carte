// 🛷 TRAÎNEAU VOLANT (façon Flappy Bird)
JEUX.push({
  id: "traineau",
  nom: "Traîneau volant",
  emoji: "🛷",
  desc: "Pilote le traîneau du Père Noël entre les cheminées et les glaçons. Chaque passage = 1 point.",
  commandes: "Espace, flèche ↑ ou toucher l'écran pour reprendre de la hauteur",
  sens: "desc",
  format: (s) => s + (s > 1 ? " passages" : " passage"),
  lancer(zone, fin) {
    const M = Moteur, C = M.C;
    const W = 480, H = 320;
    const cv = M.canvas(zone, W, H), ctx = cv.ctx, p = M.partie(fin);
    const traineau = { x: 110, y: 150, vy: -220 };
    let obstacles = [], prochain = 0.6, score = 0;
    const LARGEUR = 56, TROU = 125;

    function voler() { traineau.vy = -330; M.son("battement"); }
    p.on(window, "keydown", (e) => { if (e.key === " " || e.key === "ArrowUp") { e.preventDefault(); voler(); } });
    p.on(cv.c, "pointerdown", (e) => { e.preventDefault(); voler(); });

    p.boucle((dt) => {
      const vitesse = Math.min(260, 150 + score * 3);
      traineau.vy += 1050 * dt;
      traineau.y += traineau.vy * dt;

      prochain -= dt;
      if (prochain <= 0) {
        obstacles.push({ x: W + 10, centre: M.hasard(95, H - 95), compte: false });
        prochain = 210 / vitesse;
      }
      obstacles.forEach((o) => {
        o.x -= vitesse * dt;
        if (!o.compte && o.x + LARGEUR < traineau.x) { o.compte = true; score++; M.son("piece"); }
      });
      obstacles = obstacles.filter((o) => o.x > -LARGEUR);

      // Dessin
      M.fond(ctx, W, H);
      obstacles.forEach((o) => {
        const haut = o.centre - TROU / 2, bas = o.centre + TROU / 2;
        // glaçon du haut
        ctx.fillStyle = C.clair;
        ctx.fillRect(o.x, 0, LARGEUR, haut);
        ctx.fillStyle = C.blanc;
        ctx.fillRect(o.x - 4, haut - 10, LARGEUR + 8, 10);
        // cheminée du bas
        ctx.fillStyle = "#B9574A";
        ctx.fillRect(o.x, bas, LARGEUR, H - bas);
        ctx.strokeStyle = "rgba(0,0,0,0.18)";
        for (let y = bas + 12; y < H; y += 12) { ctx.beginPath(); ctx.moveTo(o.x, y); ctx.lineTo(o.x + LARGEUR, y); ctx.stroke(); }
        ctx.fillStyle = C.blanc;
        ctx.fillRect(o.x - 4, bas, LARGEUR + 8, 10);
      });
      ctx.save();
      ctx.translate(traineau.x, traineau.y);
      ctx.rotate(Math.max(-0.5, Math.min(0.8, traineau.vy / 600)));
      // le Père Noël dans son traîneau, tiré par son renne : il vole vers la droite (dessin Gemini)
      if (!M.sprite(ctx, "traineau-pere-noel", 6, 22, 78)) { ctx.scale(-1, 1); M.emoji(ctx, "🛷", 0, 0, 36); }
      ctx.restore();
      M.texte(ctx, String(score), W / 2, 30, 26, C.blanc);

      // Collision
      const r = 13;
      let perdu = traineau.y < -20 || traineau.y > H + 10;
      for (const o of obstacles) {
        if (traineau.x + r > o.x && traineau.x - r < o.x + LARGEUR &&
            (traineau.y - r < o.centre - TROU / 2 || traineau.y + r > o.centre + TROU / 2)) perdu = true;
      }
      if (perdu) { M.son("aie"); p.terminer(score); }
    });
    return p.arreter;
  }
});
