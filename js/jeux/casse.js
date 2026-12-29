// 🔮 CASSE-BOULES (façon casse-briques) avec plein de bonus qui tombent
JEUX.push({
  id: "casse3",           // v3 : 14 bonus (laser, métal, feu, Super Étoile, Darwin…) → scores remis à zéro
  ancien: [{ id: "casse2", nom: "v2" }, { id: "casse", nom: "v1" }],
  nom: "Casse-boules",
  emoji: "🔮",
  image: "img/sprites/boule-noel.webp",
  desc: "Casse toutes les boules : cœur, sapin, V, losange… Les boules à bouclier blanc demandent 2 coups, les dorées rapportent plus. Attrape les bonus : 🔫 tir automatique, ⚙️ balle en métal, 🔥 balle de feu, 🧲 aimant, 🐢 ralenti, 🥅 filet, 🐶 Darwin… et la très rare 🌟 Super Étoile ! Gare aux malus ⚡ 🙃 −.",
  commandes: "Glisse la souris ou le doigt, ou flèches ← → · avec l'aimant : clic, toucher ou espace pour relancer",
  sens: "desc",
  format: (s) => s + " pts",
  lancer(zone, fin) {
    const M = Moteur, C = M.C, W = 480, H = 360;
    const cv = M.canvas(zone, W, H), ctx = cv.ctx, p = M.partie(fin);
    const ctrl = M.controleHorizontal(p, cv, W / 2, 760);
    const RAQ = { h: 12, y: H - 26 }, LARGEUR_BASE = 84;
    let largeur = LARGEUR_BASE, tempsTaille = 0;
    let score = 0, vies = 3, niveau = 1, boules = [], balles = [], bonus = [], tirs = [], eclats = [], attente = 2.4, annonce = 1.5, go = 0, dernierChiffre = 4;
    // Les effets en cours (en secondes) + l'aimant (nombre de rattrapages) + le filet
    const E = { laser: 0, metal: 0, feu: 0, ralenti: 0, turbo: 0, inverse: 0, etoile: 0 };
    let aimant = 0, filet = false, recharge = 0, darwin = null, message = null;
    const imDarwin = M.image("img/darwin-course.png");

    const TYPES = [
      { id: "multi",   e: "×3", coul: C.or,      poids: 3,    nom: "Multi-balles" },
      { id: "grand",   e: "↔",  coul: C.clair,   poids: 3,    nom: "Grande raquette" },
      { id: "petit",   e: "−",  coul: "#E57373", poids: 2,    nom: "Petite raquette…", malus: true },
      { id: "vie",     e: "❤",  coul: C.blanc,   poids: 1,    nom: "+1 vie" },
      { id: "laser",   e: "🔫", coul: "#FF8A65", poids: 2.2,  nom: "Tir automatique !" },
      { id: "metal",   e: "⚙️", coul: "#CFD8DC", poids: 2,    nom: "Balle en métal !" },
      { id: "aimant",  e: "🧲", coul: "#F48FB1", poids: 2,    nom: "Aimant : vise et relance" },
      { id: "feu",     e: "🔥", coul: "#FFB74D", poids: 1.8,  nom: "Balle de feu !" },
      { id: "ralenti", e: "🐢", coul: "#A5D6A7", poids: 2,    nom: "Ralenti" },
      { id: "filet",   e: "🥅", coul: "#B3E5FC", poids: 1.8,  nom: "Filet de sécurité" },
      { id: "darwin",  e: "🐶", coul: "#FFE082", poids: 0.6,  nom: "Darwin arrive !" },
      { id: "etoile",  e: "🌟", coul: "#FFF59D", poids: 0.45, nom: "SUPER ÉTOILE !!!" },
      { id: "turbo",   e: "⚡", coul: "#EF9A9A", poids: 1.2,  nom: "Turbo…", malus: true },
      { id: "inverse", e: "🙃", coul: "#CE93D8", poids: 1,    nom: "Tête à l'envers !", malus: true }
    ];
    const DUREE = { laser: 8, metal: 8, feu: 8, ralenti: 8, turbo: 6, inverse: 5, etoile: 10 };
    const ICONE = { laser: "🔫", metal: "⚙️", feu: "🔥", ralenti: "🐢", turbo: "⚡", inverse: "🙃", etoile: "🌟" };
    // 🎨 les dessins des bonus (l'emoji ne sert que si l'image n'est pas encore chargée)
    const DESSIN = { laser: "bonus-laser", metal: "bonus-metal", aimant: "bonus-aimant", feu: "bonus-feu", ralenti: "bonus-ralenti", turbo: "bonus-turbo", inverse: "bonus-inverse", etoile: "bonus-etoile", vie: "coeur", filet: "bonus-filet" };
    const pictogramme = (id, e, x, y, t) => { if (!(DESSIN[id] && M.sprite(ctx, DESSIN[id], x, y + t / 2, t))) M.emoji(ctx, e, x, y, t); };

    // Les formes : o = boule, O = boule à bouclier (2 coups), g = boule dorée (30 pts)
    const FORMES = [
      ["gggggggggggg", "OOOOOOOOOOOO", "oooooooooooo", "oooooooooooo", "oooooooooooo"],
      ["..OO....OO..", ".oooo..oooo.", "oooooooooooo", "oooogggooooo", ".oooooooooo.", "..oooooooo..", "...oooooo...", "....oooo...."],
      [".....gg.....", "....oooo....", "...oooooo...", "....oOOo....", "...oooooo...", "..oooOOooo..", ".oooooooooo.", ".....oo....."],
      ["o..........o", "oo........oo", ".oo......oo.", "..oO....Oo..", "...oo..oo...", "....oOOo....", ".....gg....."],
      [".....gg.....", "....oooo....", "...oOooOo...", "..oooggooo..", "...oOooOo...", "....oooo....", ".....oo....."]
    ];
    function remplir() {
      boules = [];
      const couleurs = [C.vif, C.clair, "#9B7BFF", "#4FD1C5", C.vif, C.clair, "#9B7BFF", "#4FD1C5"];
      const petites = niveau % 6 === 0 || niveau > 6 && Math.random() < 0.5;
      let forme, r, pas;
      if (petites) {
        forme = Array.from({ length: 7 }, (_, l) => Array.from({ length: 16 }, (_, c) => (l === 0 ? "g" : (l + c) % 5 === 0 ? "O" : "o")).join(""));
        r = 10; pas = 28.5;
      } else {
        forme = FORMES[(niveau - 1) % FORMES.length];
        r = 14; pas = 38;
      }
      const colonnes = forme[0].length;
      const x0 = (W - (colonnes - 1) * pas) / 2;
      forme.forEach((ligne, l) => [...ligne].forEach((ch, c) => {
        if (ch === ".") return;
        boules.push({ x: x0 + c * pas, y: 40 + l * (r * 2 + 1), r, coul: ch === "g" ? C.or : couleurs[l], pts: ch === "g" ? 30 : 10, pv: ch === "O" ? 2 : 1 });
      }));
    }
    const largeurActuelle = () => E.etoile > 0 ? W * 0.82 : largeur;
    const facteurVitesse = () => (E.ralenti > 0 ? 0.6 : 1) * (E.turbo > 0 ? 1.45 : 1);
    function vitesseBalle() { return 300 + (niveau - 1) * 35; }
    function balleSurRaquette() { balles = [{ x: ctrl.x, y: RAQ.y - 10, vx: 0, vy: 0, r: 7, colle: true }]; attente = 2.4; dernierChiffre = 4; }
    function lancerBalle(b, angle) {
      const v = vitesseBalle();
      b.vx = Math.sin(angle) * v;
      b.vy = -Math.cos(angle) * v;
      b.colle = false; b.aimantee = false; b.douce = false;
    }
    function points(x) { score += E.etoile > 0 ? x * 2 : x; }
    function tirerBonus() {
      const total = TYPES.reduce((s, t) => s + t.poids, 0);
      let r = Math.random() * total;
      for (const t of TYPES) { if ((r -= t.poids) < 0) return t; }
      return TYPES[0];
    }
    function ajouterBalles(n, ecart) {
      const base = balles.find((b) => !b.colle) || balles[0];
      if (!base) return;
      const v = vitesseBalle();
      const ang0 = base.colle ? 0 : Math.atan2(base.vx || 0.01, -(base.vy || -v));
      for (let k = 0; k < n; k++) {
        const a = ang0 + (k - (n - 1) / 2) * ecart || 0.3;
        balles.push({ x: base.x, y: base.y, r: 7, colle: false, vx: Math.sin(a) * v, vy: -Math.abs(Math.cos(a) * v) });
      }
    }
    function appliquer(t) {
      points(25);
      M.son(t.malus ? "aie" : "bonus");
      message = { txt: t.e + " " + t.nom, t: 1.6, coul: t.malus ? "#E57373" : t.id === "etoile" ? "#FFF59D" : C.or };
      if (t.id === "multi") ajouterBalles(2, 1);
      if (t.id === "grand") { largeur = Math.min(150, largeur + 32); tempsTaille = 15; }
      if (t.id === "petit") { largeur = Math.max(48, largeur - 26); tempsTaille = 12; }
      if (t.id === "vie") vies = Math.min(5, vies + 1);
      if (t.id === "aimant") aimant = 5;
      if (t.id === "filet") filet = true;
      if (t.id === "ralenti") E.turbo = 0;
      if (t.id === "turbo") E.ralenti = 0;
      if (t.id === "darwin") lancerDarwin();
      if (t.id === "etoile") { ajouterBalles(4, 0.45); M.son("record"); }
      if (DUREE[t.id]) E[t.id] = DUREE[t.id];
    }
    // 🐶 Darwin traverse l'écran et croque la rangée la plus basse
    function lancerDarwin() {
      if (!boules.length) return;
      const y = Math.max(...boules.map((o) => o.y));
      darwin = { x: -40, y, sens: 1 };
    }
    // Une boule est touchée (par une balle, un tir, le feu ou Darwin)
    function toucher(i, force) {
      const o = boules[i];
      o.pv -= force ? o.pv : 1;
      if (o.pv > 0) { M.son("rebond"); points(5); return false; }
      points(o.pts);
      M.son("piece");
      eclats.push({ x: o.x, y: o.y, r: o.r, t: 0.3, coul: o.coul });
      if (Math.random() < 0.14) bonus.push({ x: o.x, y: o.y, type: tirerBonus(), t: 0 });
      boules.splice(i, 1);
      return true;
    }
    function exploser(x, y, r) {
      eclats.push({ x, y, r: r * 3, t: 0.4, coul: "#FF9800", feu: true });
      M.son("boum");
      for (let j = boules.length - 1; j >= 0; j--) {
        const o = boules[j];
        if (Math.hypot(o.x - x, o.y - y) < r * 3.1) toucher(j, false);
      }
    }
    // Relancer une balle collée par l'aimant
    function relacher() {
      balles.forEach((b) => {
        if (!b.aimantee) return;
        const a = Math.max(-1, Math.min(1, (b.x - ctrl.x) / (largeurActuelle() / 2))) * 1.05;
        lancerBalle(b, a);
      });
    }
    p.on(cv.c, "pointerup", relacher);
    p.on(window, "keydown", (e) => { if (e.key === " " && balles.some((b) => b.aimantee)) { e.preventDefault(); relacher(); } });
    // 🙃 Commandes inversées : le doigt/la souris visent à l'opposé
    p.on(cv.c, "pointermove", (e) => { if (E.inverse > 0) ctrl.cible = W - M.point(cv, e).x; });
    p.on(cv.c, "pointerdown", (e) => { if (E.inverse > 0) ctrl.cible = W - M.point(cv, e).x; });

    remplir();
    balleSurRaquette();

    p.boucle((dt) => {
      const L = largeurActuelle();
      if (E.inverse > 0) { const g = ctrl.g; ctrl.g = ctrl.d; ctrl.d = g; }
      ctrl.maj(dt, L / 2, W - L / 2);
      if (E.inverse > 0) { const g = ctrl.g; ctrl.g = ctrl.d; ctrl.d = g; }
      if (tempsTaille > 0) { tempsTaille -= dt; if (tempsTaille <= 0) largeur = LARGEUR_BASE; }
      Object.keys(E).forEach((k) => { if (E[k] > 0) E[k] = Math.max(0, E[k] - dt); });

      if (attente > 0) {
        attente -= dt;
        balles.forEach((b) => { b.x = ctrl.x; b.y = RAQ.y - 10; });
        // ⏱ 3, 2, 1… GO ! (un bip par chiffre)
        const chiffre = Math.ceil(attente / 0.8);
        if (chiffre !== dernierChiffre && chiffre > 0) { dernierChiffre = chiffre; M.son("clic"); }
        if (attente <= 0) {
          // départ presque droit et un peu plus lent jusqu'au premier retour sur la raquette
          balles.forEach((b) => { lancerBalle(b, M.hasard(-0.3, 0.3)); b.douce = true; });
          go = 0.7; M.son("niveau");
        }
      } else {
        const f = facteurVitesse();
        for (let k = 0; k < 3; k++) {
          const d = dt / 3 * f;
          for (const b of balles) {
            if (b.aimantee) { b.x = ctrl.x + b.dx; b.y = RAQ.y - b.r - 1; continue; }
            const dd = b.douce ? d * 0.65 : d;
            b.x += b.vx * dd;
            b.y += b.vy * dd;
            if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); }
            if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx); }
            if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy); }
            if (b.vy > 0 && b.y + b.r > RAQ.y && b.y < RAQ.y + RAQ.h && Math.abs(b.x - ctrl.x) < L / 2 + b.r) {
              if (aimant > 0) { aimant--; b.aimantee = true; b.dx = b.x - ctrl.x; b.tColle = 2.5; M.son("clic"); continue; }
              const a = Math.max(-1, Math.min(1, (b.x - ctrl.x) / (L / 2))) * 1.05;
              lancerBalle(b, a);
              M.son("rebond");
            }
            // 🥅 le filet rattrape une balle (une seule fois)
            if (filet && b.vy > 0 && b.y + b.r > H - 6) { filet = false; b.vy = -Math.abs(b.vy); b.y = H - 6 - b.r; M.son("rebond"); }
            for (let i = 0; i < boules.length; i++) {
              const o = boules[i], dx = b.x - o.x, dy = b.y - o.y, dist = Math.hypot(dx, dy);
              if (dist < o.r + b.r) {
                if (E.metal > 0) { // ⚙️ la balle en métal traverse tout
                  const x = o.x, y = o.y, r = o.r;
                  toucher(i, true);
                  if (E.feu > 0) exploser(x, y, r);
                  i--;
                  continue;
                }
                const nx = dx / dist, ny = dy / dist, pr = b.vx * nx + b.vy * ny;
                if (pr < 0) { b.vx -= 2 * pr * nx; b.vy -= 2 * pr * ny; }
                b.x = o.x + nx * (o.r + b.r + 0.5);
                b.y = o.y + ny * (o.r + b.r + 0.5);
                const x = o.x, y = o.y, r = o.r;
                const cassee = toucher(i, false);
                if (cassee && E.feu > 0) exploser(x, y, r);
                break;
              }
            }
          }
        }
        // l'aimant relance tout seul au bout de 2,5 s
        balles.forEach((b) => { if (b.aimantee && (b.tColle -= dt) <= 0) relacher(); });
        balles = balles.filter((b) => b.y < H + 20);
        if (!balles.length) {
          vies--;
          M.son("aie");
          if (vies <= 0) { p.terminer(score); return; }
          largeur = LARGEUR_BASE; tempsTaille = 0; bonus = []; tirs = [];
          Object.keys(E).forEach((k) => (E[k] = 0));
          aimant = 0;
          balleSurRaquette();
        }
        if (!boules.length) { niveau++; annonce = 1.8; M.son("niveau"); remplir(); bonus = []; tirs = []; darwin = null; balleSurRaquette(); }
      }

      // 🔫 Le tir automatique
      if (E.laser > 0 && attente <= 0) {
        recharge -= dt;
        if (recharge <= 0) {
          recharge = 0.32;
          tirs.push({ x: ctrl.x - L / 2 + 8, y: RAQ.y - 4 }, { x: ctrl.x + L / 2 - 8, y: RAQ.y - 4 });
          M.son("tir");
        }
      }
      tirs.forEach((t) => (t.y -= 520 * dt));
      tirs = tirs.filter((t) => {
        if (t.y < -10) return false;
        const i = boules.findIndex((o) => Math.abs(t.x - o.x) < o.r && Math.abs(t.y - o.y) < o.r);
        if (i < 0) return true;
        const o = boules[i], x = o.x, y = o.y, r = o.r;
        if (toucher(i, false) && E.feu > 0) exploser(x, y, r);
        return false;
      });

      // 🐶 Darwin en pleine course
      if (darwin) {
        darwin.x += 300 * dt;
        for (let j = boules.length - 1; j >= 0; j--) {
          const o = boules[j];
          if (Math.abs(o.y - darwin.y) < o.r + 6 && Math.abs(o.x - darwin.x) < o.r + 14) toucher(j, true);
        }
        if (darwin.x > W + 50) darwin = null;
      }

      // Les bonus qui tombent
      bonus.forEach((b) => { b.y += 130 * dt; b.t += dt; });
      bonus = bonus.filter((b) => {
        if (b.y > RAQ.y - 9 && b.y < RAQ.y + RAQ.h + 9 && Math.abs(b.x - ctrl.x) < L / 2 + 15) { appliquer(b.type); return false; }
        return b.y < H + 20;
      });

      // ---- Dessin ----
      M.fond(ctx, W, H);
      if (E.etoile > 0) { // 🌈 décor arc-en-ciel
        ctx.save();
        ctx.globalAlpha = 0.28;
        const g = ctx.createLinearGradient(0, 0, W, H);
        const d = (performance.now() / 1500) % 1;
        ["#ff5252", "#ffb74d", "#fff176", "#81c784", "#64b5f6", "#ba68c8"].forEach((c, k) => g.addColorStop((k / 6 + d) % 1, c));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
      boules.forEach((o) => {
        M.boule(ctx, o.x, o.y, o.r, o.coul);
        if (o.pv > 1) {
          ctx.strokeStyle = C.blanc;
          ctx.lineWidth = 2.5;
          ctx.beginPath(); ctx.arc(o.x, o.y, o.r + 1.5, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = "rgba(169,214,245,0.6)";
          ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(o.x, o.y, o.r + 4, 0, Math.PI * 2); ctx.stroke();
        }
      });
      // éclats et explosions
      eclats.forEach((x) => (x.t -= dt));
      eclats = eclats.filter((x) => x.t > 0);
      eclats.forEach((x) => {
        ctx.save();
        ctx.globalAlpha = Math.min(1, x.t * 3);
        ctx.strokeStyle = x.feu ? "#FFB74D" : x.coul;
        ctx.fillStyle = x.feu ? "rgba(255,140,0,0.25)" : "transparent";
        ctx.lineWidth = 3;
        const rr = x.r * (x.feu ? 1.2 - x.t : 1.6 - x.t * 2);
        ctx.beginPath(); ctx.arc(x.x, x.y, Math.max(1, rr), 0, Math.PI * 2);
        if (x.feu) ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
      // tirs
      ctx.fillStyle = "#FF8A65";
      tirs.forEach((t) => { ctx.beginPath(); ctx.roundRect(t.x - 2, t.y - 8, 4, 14, 2); ctx.fill(); });
      // bonus qui tombent
      bonus.forEach((b) => {
        const rare = b.type.id === "etoile" || b.type.id === "darwin";
        ctx.save();
        if (rare) { ctx.shadowColor = b.type.coul; ctx.shadowBlur = 10 + 8 * Math.sin(b.t * 10); }
        ctx.fillStyle = b.type.coul;
        ctx.beginPath();
        ctx.roundRect(b.x - 17, b.y - 11, 34, 22, 11);
        ctx.fill();
        ctx.restore();
        if (b.type.id === "darwin" && M.dessinerImage(ctx, imDarwin, b.x, b.y, 26)) { /* la tête de Darwin */ }
        else if (DESSIN[b.type.id]) pictogramme(b.type.id, b.type.e, b.x, b.y, 20);
        else if (b.type.e.length <= 2 && /^[×↔−❤]/.test(b.type.e)) M.texte(ctx, b.type.e, b.x, b.y + 1, 13, C.nuit);
        else M.emoji(ctx, b.type.e, b.x, b.y + 1, 15);
      });
      // 🥅 le filet
      if (filet) {
        ctx.strokeStyle = "rgba(179,229,252,0.85)";
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 5]);
        ctx.beginPath(); ctx.moveTo(4, H - 5); ctx.lineTo(W - 4, H - 5); ctx.stroke();
        ctx.setLineDash([]);
      }
      // la raquette
      const coulRaq = E.etoile > 0 ? "hsl(" + ((performance.now() / 5) % 360) + ",90%,75%)"
        : E.laser > 0 ? "#FFCCBC" : aimant > 0 ? "#F8BBD0"
        : tempsTaille > 0 && tempsTaille < 3 && Math.floor(tempsTaille * 6) % 2 ? C.clair : C.carte;
      ctx.fillStyle = coulRaq;
      ctx.beginPath();
      ctx.roundRect(ctrl.x - L / 2, RAQ.y, L, RAQ.h, 6);
      ctx.fill();
      if (E.laser > 0) { ctx.fillStyle = "#FF7043"; [ctrl.x - L / 2 + 8, ctrl.x + L / 2 - 8].forEach((x) => ctx.fillRect(x - 3, RAQ.y - 5, 6, 6)); }
      // les balles
      balles.forEach((b) => {
        if (E.feu > 0) {
          ctx.save(); ctx.shadowColor = "#FF9800"; ctx.shadowBlur = 14;
          M.rond(ctx, b.x, b.y, b.r, "#FFB74D"); ctx.restore();
          M.rond(ctx, b.x, b.y, b.r * 0.5, "#FFF3E0");
        } else if (E.metal > 0) {
          const g = ctx.createRadialGradient(b.x - 2, b.y - 3, 1, b.x, b.y, b.r);
          g.addColorStop(0, "#ffffff"); g.addColorStop(0.5, "#B0BEC5"); g.addColorStop(1, "#546E7A");
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 1, 0, Math.PI * 2); ctx.fill();
        } else M.rond(ctx, b.x, b.y, b.r, C.blanc);
      });
      // Darwin
      if (darwin) {
        const rebond = Math.abs(Math.sin(performance.now() / 70)) * 4;
        if (!M.dessinerImage(ctx, imDarwin, darwin.x, darwin.y - rebond, 56)) M.emoji(ctx, "🐕", darwin.x, darwin.y - rebond, 34);
      }
      // l'affichage du haut
      M.texte(ctx, score + " pts" + (E.etoile > 0 ? " ×2" : ""), W - 12, 18, 16, E.etoile > 0 ? "#FFF59D" : C.blanc, "right");
      M.badge(ctx, "NIV. " + niveau, 10, 18);
      M.coeurs(ctx, vies, 82, 18, 13);
      // les effets actifs, avec une barre qui se vide
      const actifs = Object.keys(E).filter((k) => E[k] > 0).map((k) => ({ id: k, e: ICONE[k], f: E[k] / DUREE[k] }));
      if (aimant > 0) actifs.push({ id: "aimant", e: "🧲", n: aimant });
      if (filet) actifs.push({ id: "filet", e: "🥅" });
      // entre les cœurs (à gauche) et le score (à droite)
      const pas = Math.min(32, 200 / Math.max(1, actifs.length));
      const x0 = 175 + (200 - pas * actifs.length) / 2 + pas / 2;
      actifs.forEach((a, k) => {
        const x = x0 + k * pas;
        pictogramme(a.id, a.e, x, 16, 18);
        if (a.f !== undefined) {
          ctx.fillStyle = "rgba(255,255,255,0.25)"; ctx.fillRect(x - 13, 28, 26, 3);
          ctx.fillStyle = a.f < 0.25 ? "#E57373" : C.or; ctx.fillRect(x - 13, 28, 26 * a.f, 3);
        }
        if (a.n) M.texte(ctx, "×" + a.n, x + 12, 26, 10, C.blanc, "left");
      });
      if (message && (message.t -= dt) > 0) {
        ctx.save(); ctx.globalAlpha = Math.min(1, message.t * 2);
        M.texte(ctx, message.txt, W / 2, H / 2 + 40 - (1.6 - message.t) * 14, 18, message.coul);
        ctx.restore();
      }
      if (balles.some((b) => b.aimantee)) M.texte(ctx, "🧲 touche pour relancer", W / 2, RAQ.y - 22, 12, "#F8BBD0");
      if (annonce > 0) { annonce -= dt; M.annonce(ctx, "Niveau " + niveau, annonce, W, H + 100); }
      // le compte à rebours
      if (attente > 0 || go > 0) {
        const enGo = attente <= 0, frac = enGo ? 1 - go / 0.7 : 1 - (attente % 0.8) / 0.8;
        const txt = enGo ? "GO !" : String(Math.ceil(attente / 0.8));
        if (enGo) go -= dt;
        ctx.save();
        ctx.globalAlpha = enGo ? Math.max(0, go / 0.7) : 1 - Math.max(0, frac - 0.7) / 0.3;
        ctx.shadowColor = "rgba(0,0,0,0.7)"; ctx.shadowBlur = 10;
        M.texte(ctx, txt, W / 2, 262, Math.round((enGo ? 46 : 58) * (1.25 - 0.25 * Math.min(1, frac * 3))), enGo ? "#A5D6A7" : C.or);
        ctx.restore();
      }
    });
    return p.arreter;
  }
});
