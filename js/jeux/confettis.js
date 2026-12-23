// 🎉 PLUIE DE CONFETTIS
// PAF ! Des confettis explosent un peu partout : attrape-les en passant la souris (ou le doigt) dessus
// avant qu'ils touchent le sol. Au bout de 25 confettis tombés, c'est fini.
JEUX.push({
  id: "confettis",
  nom: "Pluie de confettis",
  emoji: "🎉",
  image: "img/emotes/party.png",
  desc: "PAF ! Des confettis explosent de partout : attrape-les en passant dessus avant qu'ils touchent le sol (les dorés valent 5). Au bout de 25 confettis tombés, la fête est finie !",
  commandes: "Passe la souris sur les confettis (ou glisse le doigt) : le filet te suit, mais pas plus vite que la musique !",
  sens: "desc",
  format: (s) => s + " pts",
  lancer(zone, fin) {
    const M = Moteur, C = M.C, W = 480, H = 320;
    const cv = M.canvas(zone, W, H), ctx = cv.ctx, p = M.partie(fin);
    const COULEURS = ["#3A8DDE", "#A9D6F5", "#FFFFFF", "#E74C3C", "#2ECC71", "#9B59B6", "#FF7EB6"];
    const RATES_MAX = 25, RAYON = 26;
    let confettis = [], explosions = [], textes = [], score = 0, rates = 0, t = 0, prochain = 0.4, niveau = 1, annonce = 2;
    // Le filet suit la souris (ou le doigt) mais pas plus vite que VITESSE :
    // balayer l'écran à toute allure ne sert plus à rien, il faut viser.
    const VITESSE = 430;
    let cible = null, souris = null;

    p.on(cv.c, "pointermove", (e) => { cible = M.point(cv, e); });
    p.on(cv.c, "pointerdown", (e) => { e.preventDefault(); cible = M.point(cv, e); });
    p.on(cv.c, "pointerleave", () => { cible = null; });

    function paf() {
      const x = M.hasard(60, W - 60), y = M.hasard(30, 110);
      const n = Math.min(26, 8 + niveau * 2 + Math.floor(Math.random() * 5));
      explosions.push({ x, y, t: 0.35 });
      M.son("rebond");
      for (let i = 0; i < n; i++) {
        const a = M.hasard(0, Math.PI * 2), v = M.hasard(60, 190);
        const dore = Math.random() < 0.08;
        confettis.push({
          x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
          coul: dore ? C.or : M.choisir(COULEURS), dore,
          rot: M.hasard(0, 6), vrot: M.hasard(-8, 8), phase: M.hasard(0, 6),
          w: dore ? 9 : M.hasard(5, 8), h: dore ? 9 : M.hasard(3, 5)
        });
      }
    }

    p.boucle((dt) => {
      t += dt;
      const nouveau = 1 + Math.floor(t / 15);
      if (nouveau > niveau) { niveau = nouveau; annonce = 2; M.son("niveau"); }
      if (annonce > 0) annonce -= dt;

      prochain -= dt;
      if (prochain <= 0) { paf(); prochain = Math.max(0.55, M.hasard(1.4, 2.2) - niveau * 0.15); }

      const gravite = 90 + niveau * 14;
      confettis.forEach((c) => {
        c.vx *= 1 - 1.6 * dt;                    // le frottement de l'air
        c.vy = Math.min(c.vy + gravite * dt, 70 + niveau * 12);
        c.x += (c.vx + Math.sin(t * 3 + c.phase) * 22) * dt;  // ils virevoltent
        c.y += c.vy * dt;
        c.rot += c.vrot * dt;
      });
      // Le filet avance vers le pointeur, à vitesse limitée
      if (cible) {
        if (!souris) souris = { x: cible.x, y: cible.y };
        const dx = cible.x - souris.x, dy = cible.y - souris.y, d = Math.hypot(dx, dy), pas = VITESSE * dt;
        if (d <= pas) { souris.x = cible.x; souris.y = cible.y; }
        else { souris.x += dx / d * pas; souris.y += dy / d * pas; }
      }
      // Attrapés ?
      if (souris) {
        confettis = confettis.filter((c) => {
          if ((c.x - souris.x) ** 2 + (c.y - souris.y) ** 2 < RAYON * RAYON) {
            const pts = c.dore ? 5 : 1;
            score += pts;
            M.son(c.dore ? "bonus" : "clic");
            if (c.dore) textes.push({ txt: "+5", x: c.x, y: c.y, t: 0.7 });
            return false;
          }
          return true;
        });
      }
      // Tombés par terre ?
      confettis = confettis.filter((c) => {
        if (c.y > H - 14) { rates++; return false; }
        return c.x > -20 && c.x < W + 20;
      });

      // ---- Dessin ----
      M.fond(ctx, W, H);
      explosions.forEach((e) => {
        e.t -= dt;
        ctx.strokeStyle = "rgba(255,217,102," + Math.max(0, e.t * 2.5) + ")";
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(e.x, e.y, (0.35 - e.t) * 120, 0, Math.PI * 2); ctx.stroke();
        if (e.t > 0.15) M.texte(ctx, "PAF !", e.x, e.y, 18, C.or);
      });
      explosions = explosions.filter((e) => e.t > 0);
      confettis.forEach((c) => {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.scale(1, Math.abs(Math.cos(c.rot * 1.5)) * 0.8 + 0.2); // effet papier qui tourne
        ctx.fillStyle = c.coul;
        if (c.dore) { ctx.shadowColor = C.or; ctx.shadowBlur = 8; }
        ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
        ctx.shadowBlur = 0;
        ctx.restore();
      });
      // le sol : les confettis tombés s'y accumulent
      ctx.fillStyle = "rgba(232,244,253,0.15)";
      ctx.fillRect(0, H - 14, W, 14);
      ctx.fillStyle = "rgba(224,90,74,0.75)";
      ctx.fillRect(0, H - 4, W * Math.min(1, rates / RATES_MAX), 4);
      if (souris && cible && Math.hypot(cible.x - souris.x, cible.y - souris.y) > 4) {
        ctx.strokeStyle = "rgba(255,217,102,0.25)";
        ctx.setLineDash([4, 6]);
        ctx.beginPath(); ctx.moveTo(souris.x, souris.y); ctx.lineTo(cible.x, cible.y); ctx.stroke();
        ctx.setLineDash([]);
      }
      if (souris) {
        ctx.strokeStyle = "rgba(255,217,102,0.75)";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(souris.x, souris.y, RAYON, 0, Math.PI * 2); ctx.stroke();
      }
      textes.forEach((x) => { x.t -= dt; x.y -= 30 * dt; M.texte(ctx, x.txt, x.x, x.y, 15, C.or); });
      textes = textes.filter((x) => x.t > 0);
      M.texte(ctx, score + " pts", W - 12, 20, 17, C.blanc, "right");
      M.badge(ctx, "NIV. " + niveau, 10, 20);
      M.texte(ctx, "Tombés : " + rates + " / " + RATES_MAX, W / 2, 20, 13, rates > RATES_MAX - 6 ? "#ff8a7a" : C.clair);
      if (annonce > 0) M.annonce(ctx, "Niveau " + niveau, annonce, W, H, niveau === 1 ? "Attrape-les tous !" : "Encore plus de confettis !");

      if (rates >= RATES_MAX) p.terminer(score);
    });
    return p.arreter;
  }
});
