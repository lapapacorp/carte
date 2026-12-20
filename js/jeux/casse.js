// 🔮 CASSE-BOULES (façon casse-briques) avec bonus qui tombent
JEUX.push({
  id: "casse",
  nom: "Casse-boules",
  emoji: "🔮",
  desc: "Casse toutes les boules du sapin. Attrape les bonus qui tombent : ×3 (multi-balles), + (grande raquette), ❤ (vie)… mais évite le − !",
  commandes: "Glisse la souris ou le doigt, ou flèches ← →",
  sens: "desc",
  format: (s) => s + " pts",
  lancer(zone, fin) {
    const M = Moteur, C = M.C, W = 480, H = 360;
    const cv = M.canvas(zone, W, H), ctx = cv.ctx, p = M.partie(fin);
    const ctrl = M.controleHorizontal(p, cv, W / 2, 760);
    const RAQ = { h: 12, y: H - 26 }, LARGEUR_BASE = 84;
    let largeur = LARGEUR_BASE, tempsTaille = 0;
    let score = 0, vies = 3, niveau = 1, boules = [], balles = [], bonus = [], attente = 0.8, annonce = 1.5;

    const TYPES = [
      { id: "multi", txt: "×3", coul: C.or, poids: 3 },
      { id: "grand", txt: "+", coul: C.clair, poids: 3 },
      { id: "petit", txt: "−", coul: "#E57373", poids: 2.5 },
      { id: "vie", txt: "❤", coul: C.blanc, poids: 1 }
    ];

    function remplir() {
      boules = [];
      const couleurs = [C.or, C.vif, C.clair, C.blanc, C.or];
      const lignes = Math.min(7, 4 + niveau);
      for (let l = 0; l < lignes; l++) {
        const n = l % 2 ? 9 : 10;
        for (let c = 0; c < n; c++) {
          boules.push({ x: 30 + c * 46 + (l % 2 ? 23 : 0), y: 46 + l * 30, r: 14, coul: couleurs[l % 5], pts: l === 0 ? 20 : 10 });
        }
      }
    }
    function vitesseBalle() { return 300 + (niveau - 1) * 35; }
    function balleSurRaquette() { balles = [{ x: ctrl.x, y: RAQ.y - 10, vx: 0, vy: 0, r: 7, colle: true }]; attente = 0.8; }
    function lancerBalle(b, angle) {
      const v = vitesseBalle();
      b.vx = Math.sin(angle) * v;
      b.vy = -Math.cos(angle) * v;
      b.colle = false;
    }
    function tirerBonus() {
      const total = TYPES.reduce((s, t) => s + t.poids, 0);
      let r = Math.random() * total;
      for (const t of TYPES) { if ((r -= t.poids) < 0) return t; }
      return TYPES[0];
    }
    function appliquer(t) {
      score += 25;
      if (t.id === "multi") {
        const base = balles.find((b) => !b.colle) || balles[0];
        const v = vitesseBalle();
        [-0.5, 0.5].forEach((a) => {
          const nb = { x: base.x, y: base.y, r: 7, colle: false };
          const ang = Math.atan2(base.vx || 0.01, -(base.vy || -v)) + a;
          nb.vx = Math.sin(ang) * v;
          nb.vy = -Math.abs(Math.cos(ang) * v);
          balles.push(nb);
        });
      }
      if (t.id === "grand") { largeur = Math.min(150, largeur + 32); tempsTaille = 15; }
      if (t.id === "petit") { largeur = Math.max(48, largeur - 26); tempsTaille = 12; }
      if (t.id === "vie") vies = Math.min(5, vies + 1);
    }
    remplir();
    balleSurRaquette();

    p.boucle((dt) => {
      ctrl.maj(dt, largeur / 2, W - largeur / 2);
      if (tempsTaille > 0) { tempsTaille -= dt; if (tempsTaille <= 0) largeur = LARGEUR_BASE; }

      if (attente > 0) {
        attente -= dt;
        balles.forEach((b) => { b.x = ctrl.x; b.y = RAQ.y - 10; });
        if (attente <= 0) balles.forEach((b) => lancerBalle(b, M.hasard(-0.5, 0.5)));
      } else {
        for (let k = 0; k < 3; k++) {
          const d = dt / 3;
          for (const b of balles) {
            b.x += b.vx * d;
            b.y += b.vy * d;
            if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); }
            if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx); }
            if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy); }
            if (b.vy > 0 && b.y + b.r > RAQ.y && b.y < RAQ.y + RAQ.h && Math.abs(b.x - ctrl.x) < largeur / 2 + b.r) {
              const a = Math.max(-1, Math.min(1, (b.x - ctrl.x) / (largeur / 2))) * 1.05;
              lancerBalle(b, a);
            }
            for (let i = 0; i < boules.length; i++) {
              const o = boules[i], dx = b.x - o.x, dy = b.y - o.y, dist = Math.hypot(dx, dy);
              if (dist < o.r + b.r) {
                const nx = dx / dist, ny = dy / dist, pr = b.vx * nx + b.vy * ny;
                if (pr < 0) { b.vx -= 2 * pr * nx; b.vy -= 2 * pr * ny; }
                score += o.pts;
                if (Math.random() < 0.13) bonus.push({ x: o.x, y: o.y, type: tirerBonus() });
                boules.splice(i, 1);
                break;
              }
            }
          }
        }
        balles = balles.filter((b) => b.y < H + 20);
        if (!balles.length) {
          vies--;
          if (vies <= 0) { p.terminer(score); return; }
          largeur = LARGEUR_BASE; tempsTaille = 0; bonus = [];
          balleSurRaquette();
        }
        if (!boules.length) { niveau++; annonce = 1.8; remplir(); bonus = []; balleSurRaquette(); }
      }

      // Les bonus qui tombent
      bonus.forEach((b) => (b.y += 130 * dt));
      bonus = bonus.filter((b) => {
        if (b.y > RAQ.y - 9 && b.y < RAQ.y + RAQ.h + 9 && Math.abs(b.x - ctrl.x) < largeur / 2 + 15) { appliquer(b.type); return false; }
        return b.y < H + 20;
      });

      // ---- Dessin ----
      M.fond(ctx, W, H);
      boules.forEach((o) => M.boule(ctx, o.x, o.y, o.r, o.coul));
      bonus.forEach((b) => {
        ctx.fillStyle = b.type.coul;
        ctx.beginPath();
        ctx.roundRect(b.x - 16, b.y - 10, 32, 20, 10);
        ctx.fill();
        M.texte(ctx, b.type.txt, b.x, b.y + 1, 13, C.nuit);
      });
      ctx.fillStyle = tempsTaille > 0 && tempsTaille < 3 && Math.floor(tempsTaille * 6) % 2 ? C.clair : C.carte;
      ctx.beginPath();
      ctx.roundRect(ctrl.x - largeur / 2, RAQ.y, largeur, RAQ.h, 6);
      ctx.fill();
      balles.forEach((b) => M.rond(ctx, b.x, b.y, b.r, C.blanc));
      M.texte(ctx, score + " pts", W - 12, 18, 16, C.blanc, "right");
      M.badge(ctx, "NIV. " + niveau, 10, 18);
      M.texte(ctx, "❤️".repeat(vies), 82, 18, 13, C.blanc, "left");
      if (annonce > 0) { annonce -= dt; M.annonce(ctx, "Niveau " + niveau, annonce, W, H + 100); }
    });
    return p.arreter;
  }
});
