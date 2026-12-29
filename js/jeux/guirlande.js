// 💡 GUIRLANDE (façon Snake)
JEUX.push({
  id: "guirlande",
  nom: "Guirlande",
  emoji: "💡",
  image: "img/sprites/ampoule-rouge.webp",
  desc: "Ta guirlande s'allonge à chaque boule dorée mangée. Ne touche ni les bords ni ta propre guirlande !",
  commandes: "Flèches, Z Q S D, ou glisser le doigt",
  sens: "desc",
  format: (s) => s + (s > 1 ? " boules" : " boule"),
  lancer(zone, fin) {
    const M = Moteur, C = M.C;
    const COL = 20, LIG = 14, T = 24;
    const cv = M.canvas(zone, COL * T, LIG * T), ctx = cv.ctx, p = M.partie(fin);
    let corps = [{ x: 6, y: 7 }, { x: 5, y: 7 }, { x: 4, y: 7 }];
    let dir = { x: 1, y: 0 }, file = [], attente = 0, score = 0;
    let boule = placer();
    const couleurs = [C.or, C.clair, C.blanc, C.vif];

    function placer() {
      let b;
      do { b = { x: Math.floor(Math.random() * COL), y: Math.floor(Math.random() * LIG) }; }
      while (corps.some((c) => c.x === b.x && c.y === b.y));
      return b;
    }
    function tourner(x, y) {
      const der = file.length ? file[file.length - 1] : dir;
      if (der.x === -x && der.y === -y) return; // pas de demi-tour
      if (der.x === x && der.y === y) return;
      if (file.length < 3) file.push({ x, y });
    }
    const touches = {
      ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
      z: [0, -1], s: [0, 1], q: [-1, 0], d: [1, 0], w: [0, -1], a: [-1, 0]
    };
    p.on(window, "keydown", (e) => {
      const t = touches[e.key.length === 1 ? e.key.toLowerCase() : e.key];
      if (t) { e.preventDefault(); tourner(t[0], t[1]); }
    });
    let depart = null;
    p.on(cv.c, "pointerdown", (e) => { e.preventDefault(); depart = { x: e.clientX, y: e.clientY }; });
    p.on(cv.c, "pointermove", (e) => {
      if (!depart) return;
      const dx = e.clientX - depart.x, dy = e.clientY - depart.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) > 24) {
        if (Math.abs(dx) > Math.abs(dy)) tourner(Math.sign(dx), 0); else tourner(0, Math.sign(dy));
        depart = { x: e.clientX, y: e.clientY };
      }
    });
    p.on(window, "pointerup", () => { depart = null; });

    function dessiner() {
      M.fond(ctx, cv.w, cv.h);
      ctx.fillStyle = "rgba(169,214,245,0.06)";
      for (let x = 0; x < COL; x++) for (let y = 0; y < LIG; y++) if ((x + y) % 2) ctx.fillRect(x * T, y * T, T, T);
      M.boule(ctx, boule.x * T + T / 2, boule.y * T + T / 2, 9, C.or);
      // le fil
      ctx.strokeStyle = "#2E5A3A";
      ctx.lineWidth = 3;
      ctx.beginPath();
      corps.forEach((c, i) => { const X = c.x * T + T / 2, Y = c.y * T + T / 2; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); });
      ctx.stroke();
      // les ampoules
      const AMPOULES = ["rouge", "jaune", "verte", "bleue", "orange", "violette"];
      corps.forEach((c, i) => {
        const X = c.x * T + T / 2, Y = c.y * T + T / 2, coul = couleurs[i % couleurs.length];
        // l'ampoule dessinée (Gemini), un peu penchée dans le sens du fil
        const im = M.image("img/sprites/ampoule-" + AMPOULES[i % AMPOULES.length] + ".webp");
        if (im.complete && im.naturalWidth) {
          const t = i === 0 ? 30 : 24;
          ctx.save(); ctx.translate(X, Y); ctx.rotate(Math.sin(i * 1.7) * 0.35);
          ctx.shadowColor = coul; ctx.shadowBlur = 8; ctx.drawImage(im, -t / 2, -t * 0.6, t, t); ctx.restore();
        } else {
          ctx.shadowColor = coul; ctx.shadowBlur = 10; M.rond(ctx, X, Y, i === 0 ? 9 : 7, coul); ctx.shadowBlur = 0;
        }
      });
      M.texte(ctx, String(score), cv.w - 12, 16, 16, C.blanc, "right");
    }

    p.boucle((dt) => {
      attente += dt;
      const pas = Math.max(0.065, 0.14 - score * 0.003);
      if (attente >= pas) {
        attente = 0;
        if (file.length) dir = file.shift();
        const tete = { x: corps[0].x + dir.x, y: corps[0].y + dir.y };
        const mange = tete.x === boule.x && tete.y === boule.y;
        const reste = mange ? corps : corps.slice(0, -1);
        if (tete.x < 0 || tete.y < 0 || tete.x >= COL || tete.y >= LIG ||
            reste.some((c) => c.x === tete.x && c.y === tete.y)) {
          dessiner();
          M.son("aie");
          p.terminer(score);
          return;
        }
        corps = [tete, ...reste];
        if (mange) { score++; M.son("piece"); boule = placer(); }
      }
      dessiner();
    });
    return p.arreter;
  }
});
