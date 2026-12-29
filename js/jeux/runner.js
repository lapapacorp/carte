// ⛄ RUNNER DES NEIGES (façon dino de Google)
// Un niveau tous les 400 m : ça accélère, les piles de cadeaux grandissent, la tempête se lève.
JEUX.push({
  id: "runner2",          // v2 : nouveaux rythmes + traîneau du Père Noël (scores remis à zéro)
  ancien: "runner",       // l'ancienne version, gardée en souvenir dans les classements
  nom: "Runner des neiges",
  emoji: "⛄",
  image: "img/sprites/bonhomme-course1.webp",
  desc: "Saute par-dessus les sapins et les piles de cadeaux… mais PAS quand le traîneau du Père Noël passe en rase-mottes ! Tous les 400 m, ça accélère et la tempête se lève.",
  commandes: "Espace, flèche ↑ ou toucher l'écran pour sauter",
  sens: "desc",
  format: (s) => s + " m",
  lancer(zone, fin) {
    const M = Moteur, C = M.C, W = 480, H = 240;
    const cv = M.canvas(zone, W, H), ctx = cv.ctx, p = M.partie(fin);
    const SOL = 218, G = 26; // G = taille d'un cadeau
    const joueur = { x: 70, y: SOL, vy: 0 };
    let touche = false;      // pour l'image du bonhomme qui se cogne
    let vitesse = 330, distance = 0, obstacles = [], prochain = 1.0, niveau = 1, annonce = 2;
    let traineaux = [], alerte = 0, dejaVuTraineau = false;
    const flocons = Array.from({ length: 170 }, () => ({ x: M.hasard(0, W), y: M.hasard(0, H), r: M.hasard(0.8, 2.6), v: M.hasard(0.6, 1.4) }));
    const collines = Array.from({ length: 6 }, (_, i) => ({ x: i * 110, r: M.hasard(50, 90) }));

    // Les obstacles : une liste d'objets (emoji + position dans la pile)
    function cadeaux(cases) { return cases.map(([cx, cy]) => ({ e: "🎁", t: G, dx: cx * G, dy: cy * G })); }
    function petitObstacle(x) {
      return Math.random() < 0.5
        ? { x, items: [{ e: "🎄", t: Math.round(M.hasard(30, 36)), dx: 0, dy: 0 }] }
        : { x, items: cadeaux([[0, 0]]) };
    }
    function nouvelObstacle() {
      const choix = [["sapin", 4], ["cadeau", 3]];
      if (niveau >= 2) choix.push(["double", 3]);
      if (niveau >= 3) choix.push(["pyramide", 3]);
      if (niveau >= 4) choix.push(["carre", 3]);
      if (niveau >= 5) choix.push(["sapin+cadeau", 2]);
      let total = choix.reduce((s, c) => s + c[1], 0), r = Math.random() * total, type = "sapin";
      for (const [nom, poids] of choix) { if ((r -= poids) < 0) { type = nom; break; } }
      let items;
      if (type === "sapin") { const t = Math.round(M.hasard(30, 44)); items = [{ e: "🎄", t, dx: 0, dy: 0 }]; }
      if (type === "cadeau") items = cadeaux([[0, 0]]);
      if (type === "double") items = cadeaux([[0, 0], [0, 1]]);
      if (type === "pyramide") items = cadeaux([[0, 0], [1, 0], [0.5, 1]]);
      if (type === "carre") items = cadeaux([[0, 0], [1, 0], [0, 1], [1, 1]]);
      if (type === "sapin+cadeau") items = [{ e: "🎄", t: 40, dx: 0, dy: 0 }, ...cadeaux([[1.4, 0]])];
      return { x: W + 20, items };
    }

    function sauter() { if (joueur.y >= SOL) { joueur.vy = -610; M.son("saut"); } }
    p.on(window, "keydown", (e) => { if (e.key === " " || e.key === "ArrowUp") { e.preventDefault(); sauter(); } });
    p.on(cv.c, "pointerdown", (e) => { e.preventDefault(); sauter(); });

    p.boucle((dt) => {
      const metres = Math.floor(distance / 10);
      const nouveau = 1 + Math.floor(metres / 400);
      if (nouveau > niveau) { niveau = nouveau; annonce = 2; M.son("niveau"); }
      vitesse = Math.min(900, 330 + metres * 0.11);
      distance += vitesse * dt;
      joueur.vy += 1720 * dt;
      joueur.y = Math.min(SOL, joueur.y + joueur.vy * dt);
      if (joueur.y >= SOL) joueur.vy = 0;

      prochain -= dt;
      if (prochain <= 0) {
        const r = Math.random();
        if (niveau >= 2 && r < 0.14) {
          // 🛷 Le traîneau du Père Noël passe en rase-mottes : surtout ne pas sauter !
          traineaux.push({ x: W + 60, bob: Math.random() * 6 });
          if (!dejaVuTraineau) { alerte = 2.2; dejaVuTraineau = true; }
          prochain = 1.5;
        } else if (niveau >= 2 && r < 0.34) {
          // Deux petits obstacles très proches : un seul saut pour les deux
          obstacles.push(petitObstacle(W + 20));
          obstacles.push(petitObstacle(W + 20 + vitesse * M.hasard(0.2, 0.27)));
          prochain = M.hasard(1.0, 1.4);
        } else {
          obstacles.push(nouvelObstacle());
          // Le rythme change : parfois serré, parfois une grande pause
          prochain = r < 0.5 ? M.hasard(1.8, 2.4) : M.hasard(0.82, Math.max(1.0, 1.55 - niveau * 0.05));
        }
      }
      obstacles.forEach((o) => (o.x -= vitesse * dt));
      obstacles = obstacles.filter((o) => o.x > -100);
      traineaux.forEach((tr) => (tr.x -= vitesse * 1.15 * dt));
      traineaux = traineaux.filter((tr) => tr.x > -140);

      // ---- Dessin ----
      M.fond(ctx, W, H);
      collines.forEach((c) => {
        c.x -= vitesse * 0.15 * dt;
        if (c.x < -100) c.x += 660;
        M.rond(ctx, c.x, SOL + 40, c.r, "rgba(169,214,245,0.12)");
      });
      // La tempête : plus de flocons, plus de vent, plus de brouillard
      const nbFlocons = Math.min(flocons.length, 25 + niveau * 18);
      const vent = 40 + niveau * 45;
      for (let i = 0; i < nbFlocons; i++) {
        const f = flocons[i];
        f.x -= (vitesse * 0.2 + vent) * f.v * dt;
        f.y += (25 + niveau * 14) * f.v * dt;
        if (f.x < -5) f.x += W + 10;
        if (f.y > H) { f.y = -3; f.x = M.hasard(0, W + 60); }
        if (niveau >= 5) {
          ctx.strokeStyle = "rgba(255,255,255,0.35)";
          ctx.lineWidth = f.r * 0.7;
          ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x + vent * 0.04, f.y - 3); ctx.stroke();
        } else {
          M.rond(ctx, f.x, f.y, f.r, "rgba(255,255,255,0.75)");
        }
      }
      if (niveau >= 3) {
        const brume = Math.min(0.28, (niveau - 2) * 0.05);
        const g = ctx.createLinearGradient(0, 0, W, 0);
        g.addColorStop(0, "rgba(232,244,253,0)");
        g.addColorStop(1, "rgba(232,244,253," + brume + ")");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.fillStyle = C.carte;
      ctx.fillRect(0, SOL + 2, W, 30);
      obstacles.forEach((o) => o.items.forEach((it, k) => {
        const cx = o.x + it.dx + it.t / 2, bas = SOL + 4 - it.dy;
        // les vrais dessins (Gemini) ; l'emoji en secours si l'image n'est pas encore chargée
        const ok = it.e === "🎄" ? M.sprite(ctx, it.t > 34 ? "sapin-grand" : "sapin-petit", cx, bas + it.t * 0.06, it.t * 1.25)
          : M.sprite(ctx, (Math.floor(o.x / 1000) + k) % 2 ? "cadeau-vert" : "cadeau-rouge", cx, bas + it.t * 0.04, it.t * 1.12);
        if (!ok) M.emoji(ctx, it.e, cx, bas - it.t / 2, it.t);
      }));
      traineaux.forEach((tr) => {
        const y = SOL - 64 + Math.sin(tr.x * 0.04 + tr.bob) * 3;
        // le traîneau file vers la GAUCHE : le dessin (tourné vers la droite) est retourné, le renne passe devant
        if (!M.sprite(ctx, "traineau-pere-noel", tr.x - 9, y + 22, 96, true)) {
          ctx.save(); ctx.translate(tr.x - 34, y + 4); M.emoji(ctx, "🦌", 0, 0, 30); ctx.restore();
          M.emoji(ctx, "🎅", tr.x + 12, y - 12, 24);
          M.emoji(ctx, "🛷", tr.x + 10, y + 6, 38);
        }
        for (let k = 1; k < 5; k++) M.rond(ctx, tr.x + 30 + k * 12, y + 6 + Math.sin(k + tr.x * 0.1) * 3, 2.5 - k * 0.4, "rgba(255,217,102," + (0.7 - k * 0.15) + ")");
      });
      // ⛄ le bonhomme de neige : 2 images de course, 1 de saut, 1 quand il se cogne
      const pose = touche ? "bonhomme-touche" : joueur.y < SOL - 2 ? "bonhomme-saut" : (Math.floor(distance / 26) % 2 ? "bonhomme-course2" : "bonhomme-course1");
      if (!M.sprite(ctx, pose, joueur.x + 2, joueur.y + 4, 50)) M.emoji(ctx, "⛄", joueur.x, joueur.y - 16, 38);
      if (alerte > 0) { alerte -= dt; M.annonce(ctx, "Baisse la tête !", alerte, W, H - 40, "Ne saute pas sous le traîneau"); }
      M.texte(ctx, metres + " m", W - 12, 22, 18, C.blanc, "right");
      M.badge(ctx, "NIV. " + niveau, 10, 22);
      if (annonce > 0) {
        annonce -= dt;
        const sous = niveau === 1 ? "C'est parti !" : niveau >= 6 ? "Tempête de neige !" : niveau >= 4 ? "Ça souffle de plus en plus…" : "Ça accélère !";
        M.annonce(ctx, "Niveau " + niveau, annonce, W, H, sous);
      }

      // ---- Collision ----
      const j = { x: joueur.x - 11, y: joueur.y - 30, w: 22, h: 28 };
      for (const o of obstacles) {
        for (const it of o.items) {
          const cx = o.x + it.dx + it.t / 2, bas = SOL + 4 - it.dy;
          const b = it.e === "🎄"
            ? { x: cx - it.t * 0.26, y: bas - it.t * 0.85, w: it.t * 0.52, h: it.t * 0.8 }
            : { x: cx - it.t * 0.38, y: bas - it.t * 0.85, w: it.t * 0.76, h: it.t * 0.8 };
          if (M.touche(j, b)) { M.son("aie"); touche = true; p.terminer(metres); return; }
        }
      }
      for (const tr of traineaux) {
        const y = SOL - 64 + Math.sin(tr.x * 0.04 + tr.bob) * 3;
        if (M.touche(j, { x: tr.x - 48, y: y - 20, w: 78, h: 30 })) { M.son("aie"); touche = true; p.terminer(metres); return; }
      }
    });
    return p.arreter;
  }
});
