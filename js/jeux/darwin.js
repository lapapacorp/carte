// 🐶 DARWIN ET LES SAUCISSES (jeu de plateformes qui défile)
// Darwin court tout seul : saute sur les caisses et les plateformes pour attraper un max de saucisses et d'os.
// Les chats déclenchent une bagarre (−1 vie, sauf si tu leur sautes dessus !). Un trou = fin de partie.
JEUX.push({
  id: "darwin",
  nom: "Darwin et les saucisses",
  emoji: "🐶",
  image: "img/darwin-assis.png",
  desc: "Darwin court tout seul : saute sur les caisses et les plateformes pour gober saucisses (10) et os (25, doré = 100). Gare aux chats (bagarre = −1 vie, sauf si tu leur sautes dessus) et surtout aux trous !",
  commandes: "Espace, ↑ ou toucher l'écran pour sauter (reste appuyé pour sauter plus haut)",
  sens: "desc",
  format: (s) => s + " pts",
  lancer(zone, fin) {
    const M = Moteur, C = M.C, W = 480, H = 300, SOL = 250;
    const cv = M.canvas(zone, W, H), ctx = cv.ctx, p = M.partie(fin);
    const img = {
      course: M.image("img/darwin-course.png"),
      saut: M.image("img/darwin-saut.png"),
      assis: M.image("img/darwin-assis.png"),
      // 🐕 la course en 3 images, et une image pour la descente du saut
      pas: ["a", "c", "b", "c"].map((k) => M.image("img/darwin-course-" + k + ".webp")),
      descente: M.image("img/darwin-descente.webp")
    };
    const DW = 44, DH = 32; // la "boîte" de Darwin pour les collisions
    const darwin = { sx: 120, y: SOL, vy: 0, auSol: true };
    let cam = 0, vitesse = 250, score = 0, vies = 3, niveau = 1, annonce = 2;
    let solides = [], friandises = [], chats = [], textes = [], finMonde = 0;
    let appui = false, tampon = 0, coyote = 0, invincible = 0, bagarre = 0, pas = 0, finie = false;
    const flocons = Array.from({ length: 50 }, () => ({ x: M.hasard(0, W), y: M.hasard(0, H), r: M.hasard(0.8, 2.2) }));

    // ---------- Construction du niveau, morceau par morceau ----------
    function sol(x, w) { solides.push({ x, y: SOL, w, h: 80, type: "sol" }); }
    function caisse(x, y) { solides.push({ x, y: y - 40, w: 40, h: 40, type: "caisse" }); }
    function plateforme(x, y, w) { solides.push({ x, y, w, h: 14, type: "plateforme" }); }
    function friandise(x, y, type) { friandises.push({ x, y, type }); }
    function ligne(x, y, n, type) { for (let i = 0; i < n; i++) friandise(x + i * 30, y, type || "saucisse"); }
    function arc(x0, x1, y, haut, n, type) {
      for (let i = 0; i < n; i++) {
        const k = n > 1 ? i / (n - 1) : 0.5;
        friandise(x0 + (x1 - x0) * k, y - haut * Math.sin(Math.PI * k), type || "saucisse");
      }
    }
    function morceau() {
      const x = finMonde;
      const choix = [["plat", 2], ["trou", 3], ["caisses", 3], ["plateformes", 3], ["chat", niveau >= 2 ? 3 : 1.5]];
      let total = choix.reduce((s, c) => s + c[1], 0), r = Math.random() * total, type = "plat";
      for (const [nom, poids] of choix) { if ((r -= poids) < 0) { type = nom; break; } }

      if (type === "plat") {
        const w = M.hasard(260, 380);
        sol(x, w);
        ligne(x + 60, SOL - 28, 4);
        finMonde += w;
      }
      if (type === "trou") {
        const trou = Math.min(70 + niveau * 14 + M.hasard(0, 40), vitesse * 0.5, 190);
        arc(x - 20, x + trou + 20, SOL - 40, 70, 5, Math.random() < 0.3 ? "os" : "saucisse");
        sol(x + trou, 220);
        finMonde += trou + 220;
      }
      if (type === "caisses") {
        sol(x, 380);
        const forme = niveau >= 2 ? M.choisir(["une", "pile", "escalier"]) : "une";
        if (forme === "une") { caisse(x + 160, SOL); ligne(x + 158, SOL - 70, 2, "os"); }
        if (forme === "pile") { caisse(x + 160, SOL); caisse(x + 160, SOL - 40); friandise(x + 180, SOL - 110, "os"); }
        if (forme === "escalier") {
          caisse(x + 120, SOL); caisse(x + 160, SOL); caisse(x + 160, SOL - 40);
          friandise(x + 140, SOL - 70, "saucisse"); friandise(x + 180, SOL - 110, "os");
        }
        finMonde += 380;
      }
      if (type === "plateformes") {
        const avecTrou = niveau >= 3 && Math.random() < 0.6;
        if (avecTrou) { sol(x, 90); sol(x + 400, 120); } else sol(x, 520);
        plateforme(x + 80, SOL - 75, 120);
        plateforme(x + 250, SOL - 140, 110);
        ligne(x + 95, SOL - 100, 3);
        ligne(x + 265, SOL - 165, 2, "os");
        if (Math.random() < 0.25) friandise(x + 340, SOL - 200, "or");
        finMonde += avecTrou ? 520 : 520;
      }
      if (type === "chat") {
        sol(x, 400);
        // Au début les chats restent assis ; ensuite certains se promènent, vers toi ou dans l'autre sens
        const r = Math.random();
        const vx = niveau === 1 || r < 0.4 ? 0 : r < 0.7 ? 30 + niveau * 3 : -35 - niveau * 4;
        chats.push({ x: x + 260, min: x + 170, max: x + 350, vx, vy: 0, y: SOL, fuite: false });
        arc(x + 190, x + 330, SOL - 40, 70, 4);
        finMonde += 400;
      }
    }
    sol(0, 760);
    ligne(300, SOL - 28, 5);
    finMonde = 760;

    // ---------- Commandes ----------
    function appuyer() { appui = true; tampon = 0.13; }
    function relacher() { appui = false; }
    p.on(window, "keydown", (e) => { if ((e.key === " " || e.key === "ArrowUp") && !e.repeat) { e.preventDefault(); appuyer(); } });
    p.on(window, "keyup", (e) => { if (e.key === " " || e.key === "ArrowUp") relacher(); });
    p.on(cv.c, "pointerdown", (e) => { e.preventDefault(); appuyer(); });
    p.on(window, "pointerup", relacher);

    function terminer() {
      if (finie) return;
      finie = true;
      dessiner(true);
      p.terminer(score);
    }

    // ---------- Dessins ----------
    function dessinerSolide(s) {
      const x = s.x - cam;
      if (s.type === "sol") {
        ctx.fillStyle = "#2b4a75";
        ctx.fillRect(x, s.y, s.w, s.h);
        ctx.fillStyle = "#1d3557";
        for (let k = 12; k < s.w; k += 34) ctx.fillRect(x + k, s.y + 22, 10, 4);
        ctx.fillStyle = C.carte;
        ctx.beginPath(); ctx.roundRect(x - 2, s.y - 4, s.w + 4, 10, 5); ctx.fill();
      } else if (s.type === "caisse") {
        ctx.fillStyle = "#A9744F";
        ctx.fillRect(x, s.y, s.w, s.h);
        ctx.strokeStyle = "#6e4a2f";
        ctx.lineWidth = 3;
        ctx.strokeRect(x + 1.5, s.y + 1.5, s.w - 3, s.h - 3);
        ctx.beginPath(); ctx.moveTo(x + 4, s.y + 4); ctx.lineTo(x + s.w - 4, s.y + s.h - 4);
        ctx.moveTo(x + s.w - 4, s.y + 4); ctx.lineTo(x + 4, s.y + s.h - 4); ctx.stroke();
        ctx.fillStyle = "rgba(232,244,253,0.9)";
        ctx.fillRect(x, s.y - 3, s.w, 4);
      } else {
        ctx.fillStyle = "#7a5236";
        ctx.beginPath(); ctx.roundRect(x, s.y, s.w, s.h, 4); ctx.fill();
        ctx.fillStyle = C.carte;
        ctx.beginPath(); ctx.roundRect(x - 2, s.y - 4, s.w + 4, 8, 4); ctx.fill();
      }
    }
    function dessinerFriandise(f) {
      const x = f.x - cam, y = f.y + Math.sin((f.x + cam) * 0.02) * 2;
      if (f.type === "saucisse") {
        ctx.fillStyle = "#b5653a";
        ctx.beginPath(); ctx.roundRect(x - 13, y - 5, 26, 10, 5); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.35)";
        ctx.fillRect(x - 8, y - 3, 14, 2);
      } else {
        const coul = f.type === "or" ? C.or : "#f5f1e6";
        if (f.type === "or") { ctx.shadowColor = C.or; ctx.shadowBlur = 12; }
        ctx.fillStyle = coul;
        ctx.fillRect(x - 9, y - 3, 18, 6);
        [[-10, -4], [-10, 4], [10, -4], [10, 4]].forEach(([dx, dy]) => M.rond(ctx, x + dx, y + dy, 4.5, coul));
        ctx.shadowBlur = 0;
      }
    }
    // Le décor change avec les niveaux : campagne → village → grande ville
    function hasard(i) { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); }
    function dessinerDecor() {
      const lieu = niveau <= 2 ? "campagne" : niveau <= 4 ? "village" : "ville";
      // au loin : montagnes (campagne, village) ou gratte-ciel (ville)
      if (lieu !== "ville") {
        ctx.fillStyle = "rgba(169,214,245,0.10)";
        for (let k = -1; k < 5; k++) {
          const mx = k * 160 - ((cam * 0.1) % 160);
          ctx.beginPath(); ctx.moveTo(mx, SOL); ctx.lineTo(mx + 80, SOL - 110); ctx.lineTo(mx + 160, SOL); ctx.fill();
        }
      } else {
        const pas = 46, debut = Math.floor(cam * 0.12 / pas) - 1;
        for (let i = debut; i < debut + 13; i++) {
          const x = i * pas - cam * 0.12, h = 70 + hasard(i) * 110;
          ctx.fillStyle = "rgba(27,59,107,0.55)";
          ctx.fillRect(x, SOL - h, pas - 6, h);
        }
      }
      // plus près : sapins (campagne), maisons (village), immeubles éclairés (ville)
      if (lieu === "campagne") {
        ctx.fillStyle = "rgba(11,30,58,0.55)";
        for (let k = -1; k < 9; k++) {
          const tx = k * 70 - ((cam * 0.3) % 70);
          ctx.beginPath(); ctx.moveTo(tx, SOL); ctx.lineTo(tx + 14, SOL - 46); ctx.lineTo(tx + 28, SOL); ctx.fill();
        }
      } else if (lieu === "village") {
        const pas = 96, debut = Math.floor(cam * 0.3 / pas) - 1;
        for (let i = debut; i < debut + 7; i++) {
          const x = i * pas - cam * 0.3, h = 30 + hasard(i) * 16;
          ctx.fillStyle = "rgba(11,30,58,0.7)";
          ctx.fillRect(x, SOL - h, 56, h);
          ctx.beginPath(); ctx.moveTo(x - 6, SOL - h); ctx.lineTo(x + 28, SOL - h - 24); ctx.lineTo(x + 62, SOL - h); ctx.fill();
          ctx.fillStyle = "rgba(232,244,253,0.8)";
          ctx.beginPath(); ctx.moveTo(x - 6, SOL - h); ctx.lineTo(x + 28, SOL - h - 24); ctx.lineTo(x + 62, SOL - h); ctx.lineTo(x + 56, SOL - h - 3); ctx.lineTo(x + 28, SOL - h - 19); ctx.lineTo(x, SOL - h - 3); ctx.fill();
          ctx.fillStyle = hasard(i + 50) < 0.7 ? "rgba(255,217,102,0.85)" : "rgba(169,214,245,0.3)";
          ctx.fillRect(x + 10, SOL - h + 9, 10, 9);
          ctx.fillRect(x + 36, SOL - h + 9, 10, 9);
          if (hasard(i + 9) < 0.5) M.rond(ctx, x + 40, SOL - h - 22, 3, "rgba(232,244,253,0.4)"); // fumée de cheminée
        }
      } else {
        const pas = 62, debut = Math.floor(cam * 0.3 / pas) - 1;
        for (let i = debut; i < debut + 10; i++) {
          const x = i * pas - cam * 0.3, h = 80 + hasard(i + 7) * 90, w = 50;
          ctx.fillStyle = "rgba(8,20,40,0.85)";
          ctx.fillRect(x, SOL - h, w, h);
          ctx.fillStyle = "rgba(232,244,253,0.8)";
          ctx.fillRect(x - 2, SOL - h - 3, w + 4, 4);
          for (let wy = SOL - h + 10; wy < SOL - 12; wy += 14) {
            for (let wx = x + 7; wx < x + w - 8; wx += 12) {
              ctx.fillStyle = hasard(wx * 3.1 + wy) < 0.45 ? "rgba(255,217,102,0.8)" : "rgba(169,214,245,0.12)";
              ctx.fillRect(wx, wy, 6, 7);
            }
          }
        }
      }
    }

    function dessiner(perdu) {
      M.fond(ctx, W, H);
      dessinerDecor();
      flocons.forEach((f) => M.rond(ctx, f.x, f.y, f.r, "rgba(255,255,255,0.7)"));

      solides.forEach((s) => { if (s.x - cam < W + 20 && s.x + s.w - cam > -20) dessinerSolide(s); });
      friandises.forEach(dessinerFriandise);
      chats.forEach((c) => {
        ctx.save();
        ctx.translate(c.x - cam, c.y - 13);
        if (c.vx > 0) ctx.scale(-1, 1);
        if (!M.sprite(ctx, "chat-gouttiere", 0, 16, 46)) M.emoji(ctx, "🐈", 0, 0, 30);
        ctx.restore();
      });

      // Darwin
      if (!(invincible > 0 && Math.floor(invincible * 10) % 2)) {
        const auSol = darwin.auSol && !perdu;
        const cycle = img.pas[Math.floor(pas * 12) % 4], pret = (i) => i && i.complete && i.naturalWidth;
        let im = perdu ? img.assis : auSol ? img.course : img.saut;
        if (!perdu && pret(cycle) && pret(img.descente)) im = auSol ? cycle : darwin.vy < 0 ? img.pas[2] : img.descente;
        const largeur = perdu ? 52 : 74;
        const rebond = auSol && im === img.course ? (Math.floor(pas * 9) % 2 ? -3 : 0) : 0;
        const h = largeur * (im.naturalHeight || 1) / (im.naturalWidth || 1);
        if (!M.dessinerImage(ctx, im, darwin.sx, darwin.y - h / 2 + 4 + rebond, largeur)) M.emoji(ctx, "🐕", darwin.sx, darwin.y - 16, 34);
      }
      if (bagarre > 0) {
        for (let k = 0; k < 7; k++) {
          const a = k / 7 * Math.PI * 2 + bagarre * 12;
          M.rond(ctx, darwin.sx + 10 + Math.cos(a) * 26, darwin.y - 20 + Math.sin(a) * 16, 12, "rgba(200,210,225,0.85)");
        }
        if (!M.sprite(ctx, "bagarre", darwin.sx + 10, darwin.y + 4, 92)) {
          M.emoji(ctx, "💢", darwin.sx + 30, darwin.y - 50, 20);
          M.emoji(ctx, "⭐", darwin.sx - 14, darwin.y - 44, 14);
        }
      }
      textes.forEach((t) => M.texte(ctx, t.txt, t.x - cam, t.y, 14, t.coul));

      M.texte(ctx, score + " pts", W - 12, 20, 17, C.blanc, "right");
      M.badge(ctx, "NIV. " + niveau, 10, 20);
      M.coeurs(ctx, Math.max(0, vies), 84, 20, 13);
      if (annonce > 0) M.annonce(ctx, "Niveau " + niveau, annonce, W, H - 80,
        niveau === 1 ? "Attrape les saucisses !" : niveau === 3 ? "Bienvenue au village !" : niveau === 5 ? "En route pour la grande ville !" : "Ça accélère !");
    }

    // ---------- Boucle ----------
    p.boucle((dt) => {
      const nouveau = 1 + Math.floor(cam / 5000);
      if (nouveau > niveau) { niveau = nouveau; annonce = 2; M.son("niveau"); }
      if (annonce > 0) annonce -= dt;
      vitesse = Math.min(520, 250 + cam * 0.0055);
      cam += vitesse * dt;
      pas += dt;
      while (finMonde < cam + W + 300) morceau();

      // Saut (avec un petit délai de tolérance, pour que ce soit agréable)
      tampon -= dt;
      coyote = darwin.auSol ? 0.09 : coyote - dt;
      if (tampon > 0 && coyote > 0) { darwin.vy = -640; darwin.auSol = false; coyote = 0; tampon = 0; M.son("saut"); }

      // Mouvement vertical + atterrissage sur le dessus des solides
      const g = appui && darwin.vy < 0 ? 1150 : 2100;
      darwin.vy = Math.min(1100, darwin.vy + g * dt);
      const avant = darwin.y;
      let apres = avant + darwin.vy * dt;
      const gx = cam + darwin.sx;
      darwin.auSol = false;
      if (darwin.vy >= 0) {
        let meilleur = null;
        for (const s of solides) {
          if (gx + DW / 2 > s.x + 3 && gx - DW / 2 < s.x + s.w - 3 && avant <= s.y + 1 && apres >= s.y) {
            if (meilleur === null || s.y < meilleur) meilleur = s.y;
          }
        }
        if (meilleur !== null) { apres = meilleur; darwin.vy = 0; darwin.auSol = true; }
      }
      darwin.y = apres;

      // Les côtés des caisses et du sol bloquent Darwin (il recule avec le décor)
      let bloque = false;
      for (const s of solides) {
        if (s.type === "plateforme") continue;
        const gauche = darwin.sx + cam - DW / 2;
        if (darwin.y > s.y + 4 && darwin.y - DH < s.y + s.h && gauche + DW > s.x && gauche < s.x + 12) {
          darwin.sx = s.x - cam - DW / 2;
          bloque = true;
        }
      }
      if (!bloque) darwin.sx = Math.min(120, darwin.sx + 70 * dt);

      // Friandises
      const boite = { x: cam + darwin.sx - DW / 2, y: darwin.y - DH, w: DW, h: DH };
      friandises = friandises.filter((f) => {
        if (M.touche(boite, { x: f.x - 13, y: f.y - 8, w: 26, h: 16 })) {
          const pts = f.type === "saucisse" ? 10 : f.type === "os" ? 25 : 100;
          score += pts;
          M.son(f.type === "saucisse" ? "piece" : "bonus");
          textes.push({ txt: "+" + pts, x: f.x, y: f.y - 10, t: 0.7, coul: f.type === "or" ? C.or : C.blanc });
          return false;
        }
        return f.x > cam - 40;
      });
      textes.forEach((t) => { t.t -= dt; t.y -= 30 * dt; });
      textes = textes.filter((t) => t.t > 0);

      // Les chats
      if (invincible > 0) invincible -= dt;
      if (bagarre > 0) bagarre -= dt;
      chats.forEach((c) => {
        if (c.fuite) { c.vy += 900 * dt; c.y += c.vy * dt; c.x += c.vx * dt; return; }
        c.x += c.vx * dt;
        if (c.x < c.min || c.x > c.max) c.vx = -c.vx;
        const bc = { x: c.x - 15, y: c.y - 24, w: 30, h: 22 };
        if (invincible <= 0 && M.touche(boite, bc)) {
          if (darwin.vy > 0 && avant <= bc.y + 10) {
            // Sauté dessus : le chat s'enfuit !
            c.fuite = true; c.vy = -350; c.vx = 260;
            darwin.vy = -480;
            score += 15;
            M.son("rebond");
            textes.push({ txt: "Fuis, le chat ! +15", x: c.x, y: c.y - 40, t: 1, coul: C.or });
          } else {
            c.fuite = true; c.vy = -250; c.vx = 200;
            vies--;
            M.son("aie");
            bagarre = 0.8;
            invincible = 1.6;
            if (vies <= 0) terminer();
          }
        }
      });
      chats = chats.filter((c) => c.y < H + 60 && c.x > cam - 60);
      solides = solides.filter((s) => s.x + s.w > cam - 80);

      // Neige
      flocons.forEach((f) => {
        f.x -= (vitesse * 0.15 + 20) * dt; f.y += 30 * dt;
        if (f.x < 0) f.x += W; if (f.y > H) f.y = 0;
      });

      if (darwin.y - DH > H + 10 || darwin.sx < -40) { terminer(); return; }
      if (!finie) dessiner(false);
    });
    return p.arreter;
  }
});
