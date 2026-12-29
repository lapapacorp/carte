// 🛷 TRAÎNEAU VOLANT (façon Flappy Bird)
JEUX.push({
  id: "traineau",
  nom: "Renne volant",
  emoji: "🦌",
  image: "img/sprites/renne-volant.webp",
  desc: "Fais voler le renne au nez rouge entre les cheminées et les glaçons. Chaque passage = 1 point.",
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
        // les glaçons dessinés (Gemini) qui pendent au bout
        const gl = M.image("img/sprites/glacons.webp");
        if (gl.complete && gl.naturalWidth) { const w = LARGEUR + 18, h = w * gl.naturalHeight / gl.naturalWidth; ctx.drawImage(gl, o.x - 9, haut - h * 0.45, w, h); }
        // cheminée du bas
        ctx.fillStyle = "#B9574A";
        ctx.fillRect(o.x, bas, LARGEUR, H - bas);
        ctx.strokeStyle = "rgba(0,0,0,0.18)";
        for (let y = bas + 12; y < H; y += 12) { ctx.beginPath(); ctx.moveTo(o.x, y); ctx.lineTo(o.x + LARGEUR, y); ctx.stroke(); }
        // le haut de la cheminée dessiné (Gemini), sinon un rebord de neige
        const ch = M.image("img/sprites/cheminee-haut.webp");
        if (ch.complete && ch.naturalWidth) { const w = LARGEUR + 16, h = w * ch.naturalHeight / ch.naturalWidth; ctx.drawImage(ch, o.x - 8, bas - 4, w, h); }
        else { ctx.fillStyle = C.blanc; ctx.fillRect(o.x - 4, bas, LARGEUR + 8, 10); }
      });
      ctx.save();
      ctx.translate(traineau.x, traineau.y);
      ctx.rotate(Math.max(-0.5, Math.min(0.8, traineau.vy / 600)));
      // le renne volant au nez rouge, tourné vers la droite (dessin Gemini)
      if (!M.sprite(ctx, "renne-volant", 0, 24, 58)) { ctx.scale(-1, 1); M.emoji(ctx, "🦌", 0, 0, 36); }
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
