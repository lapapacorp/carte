// 👾 L'INVASION DES EMOTES (façon Space Invaders)
// Les Papajoue maléfiques débarquent ! Repousse-les à coups de boules de neige.
JEUX.push({
  id: "invaders",
  nom: "L'invasion des emotes",
  emoji: "👾",
  image: "img/emotes/devil.png",
  desc: "Les emotes maléfiques envahissent le chat ! Bombarde-les de boules de neige, abrite-toi derrière les forts de neige, et vise la couronne qui passe en haut pour un gros bonus.",
  commandes: "← → ou glisser pour bouger · Espace ou rester appuyé pour tirer",
  sens: "desc",
  format: (s) => s + " pts",
  lancer(zone, fin) {
    const M = Moteur, C = M.C, W = 480, H = 380;
    const cv = M.canvas(zone, W, H), ctx = cv.ctx, p = M.partie(fin);
    const ctrl = M.controleHorizontal(p, cv, W / 2, 300);
    const Y = H - 30;
    const emotes = {
      devil: M.image("img/emotes/devil.png"),
      angry: M.image("img/emotes/angry.png"),
      sadclown: M.image("img/emotes/sadclown.png"),
      facepalm: M.image("img/emotes/facepalm.png"),
      crown: M.image("img/emotes/crown.png")
    };
    const RANGS = [["devil", 30], ["angry", 20], ["angry", 20], ["sadclown", 10], ["facepalm", 10]];
    let score = 0, vies = 3, vague = 0, annonce = 0;
    let ennemis = [], dir = 1, pasT = 0, frame = 0, tirs = [], bombes = [], forts = [], ovni = null, prochainOvni = 15;
    let tir = false, recharge = 0, touche = 0, explosions = [], horloge = 0;

    // Dessin du vaisseau : ailes en flèche, cockpit doré, réacteurs qui crachent du feu
    function vaisseau(x, y, t) {
      ctx.save();
      ctx.translate(x, y);
      const f = 7 + Math.sin(t * 38) * 3;
      [-6, 6].forEach((dx) => {
        const g = ctx.createLinearGradient(0, 9, 0, 9 + f + 4);
        g.addColorStop(0, "rgba(255,255,255,0.95)");
        g.addColorStop(0.35, "rgba(255,217,102,0.95)");
        g.addColorStop(1, "rgba(255,120,60,0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(dx - 3, 9); ctx.lineTo(dx, 9 + f + 4); ctx.lineTo(dx + 3, 9); ctx.closePath(); ctx.fill();
      });
      // ailes
      ctx.fillStyle = C.vif;
      ctx.beginPath();
      ctx.moveTo(-5, -4); ctx.lineTo(-22, 8); ctx.lineTo(-22, 12); ctx.lineTo(-6, 9);
      ctx.lineTo(6, 9); ctx.lineTo(22, 12); ctx.lineTo(22, 8); ctx.lineTo(5, -4);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#1d5ea3";
      ctx.fillRect(-22, 8, 3, 6); ctx.fillRect(19, 8, 3, 6);
      // fuselage
      const corps = ctx.createLinearGradient(-8, 0, 8, 0);
      corps.addColorStop(0, "#b9d7ef"); corps.addColorStop(0.5, "#ffffff"); corps.addColorStop(1, "#9cc3e6");
      ctx.fillStyle = corps;
      ctx.beginPath();
      ctx.moveTo(0, -20);
      ctx.bezierCurveTo(6, -14, 8, -2, 7, 10);
      ctx.lineTo(-7, 10);
      ctx.bezierCurveTo(-8, -2, -6, -14, 0, -20);
      ctx.closePath(); ctx.fill();
      // réacteurs
      ctx.fillStyle = "#2b4a75";
      ctx.fillRect(-9, 6, 6, 5); ctx.fillRect(3, 6, 6, 5);
      // cockpit
      const vitre = ctx.createLinearGradient(0, -12, 0, 0);
      vitre.addColorStop(0, "#fff3c4"); vitre.addColorStop(1, C.or);
      ctx.fillStyle = vitre;
      ctx.beginPath(); ctx.ellipse(0, -6, 3.2, 6, 0, 0, Math.PI * 2); ctx.fill();
      // feux de position qui clignotent
      const on = Math.floor(t * 2) % 2;
      M.rond(ctx, -21, 7, 1.8, on ? "#ff6b6b" : "rgba(255,107,107,0.4)");
      M.rond(ctx, 21, 7, 1.8, on ? "rgba(107,255,158,0.4)" : "#6bff9e");
      ctx.restore();
    }

    function nouvelleVague() {
      vague++;
      annonce = 2;
      ennemis = [];
      const descente = Math.min(5, vague - 1) * 12;
      RANGS.forEach(([type, pts], l) => {
        for (let c = 0; c < 8; c++) ennemis.push({ x: 60 + c * 46, y: 54 + l * 36 + descente, type, pts, vivant: true });
      });
      dir = 1;
      bombes = [];
    }
    function construireForts() {
      forts = [];
      [80, 200, 320, 440].forEach((cx) => {
        for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
          if (j === 3 && (i === 2 || i === 3)) continue; // l'arche du fort
          forts.push({ x: cx - 24 + i * 8, y: H - 92 + j * 8, w: 8, h: 8 });
        }
      });
    }
    nouvelleVague();
    construireForts();

    p.on(window, "keydown", (e) => { if (e.key === " ") { e.preventDefault(); tir = true; } });
    p.on(window, "keyup", (e) => { if (e.key === " ") tir = false; });
    p.on(cv.c, "pointerdown", () => (tir = true));
    p.on(window, "pointerup", () => (tir = false));

    function exploser(x, y, coul) { explosions.push({ x, y, t: 0.35, coul }); }

    p.boucle((dt) => {
      if (annonce > 0) annonce -= dt;
      horloge += dt;
      ctrl.maj(dt, 24, W - 24);

      // Tir du joueur (2 boules max à l'écran)
      recharge -= dt;
      if (tir && recharge <= 0 && tirs.length < 2) { tirs.push({ x: ctrl.x, y: Y - 22 }); recharge = 0.32; M.son("tir"); }
      tirs.forEach((t) => (t.y -= 460 * dt));

      // Les ennemis avancent par à-coups, de plus en plus vite quand il en reste peu
      const vivants = ennemis.filter((e) => e.vivant);
      const intervalle = Math.max(0.06, (0.12 + vivants.length * 0.014) * Math.pow(0.9, vague - 1));
      pasT += dt;
      if (pasT >= intervalle) {
        pasT = 0;
        frame = 1 - frame;
        const bord = vivants.some((e) => (dir > 0 ? e.x > W - 24 : e.x < 24));
        if (bord) { dir = -dir; vivants.forEach((e) => (e.y += 14)); }
        else vivants.forEach((e) => (e.x += dir * 8));
      }

      // Les ennemis du bas lancent du charbon
      const cadence = 0.9 + vague * 0.25;
      if (vivants.length && Math.random() < cadence * dt) {
        const colonnes = {};
        vivants.forEach((e) => { const k = Math.round(e.x); if (!colonnes[k] || colonnes[k].y < e.y) colonnes[k] = e; });
        const tireur = M.choisir(Object.values(colonnes));
        bombes.push({ x: tireur.x, y: tireur.y + 14, vy: 170 + vague * 15 });
      }
      bombes.forEach((b) => (b.y += b.vy * dt));

      // La couronne bonus
      prochainOvni -= dt;
      if (!ovni && prochainOvni <= 0) { ovni = { x: -30, vx: 110 }; prochainOvni = M.hasard(16, 26); }
      if (ovni) { ovni.x += ovni.vx * dt; if (ovni.x > W + 40) ovni = null; }

      // Collisions des boules de neige
      tirs = tirs.filter((t) => {
        if (t.y < 0) return false;
        for (const e of vivants) {
          if (e.vivant && Math.abs(t.x - e.x) < 15 && Math.abs(t.y - e.y) < 15) {
            e.vivant = false; score += e.pts; M.son("boum"); exploser(e.x, e.y, C.blanc); return false;
          }
        }
        if (ovni && Math.abs(t.x - ovni.x) < 18 && Math.abs(t.y - 26) < 16) {
          const bonus = M.choisir([100, 150, 200, 300]);
          score += bonus; M.son("bonus"); exploser(ovni.x, 26, C.or);
          explosions.push({ x: ovni.x, y: 46, t: 1, txt: "+" + bonus });
          ovni = null; return false;
        }
        for (let i = 0; i < forts.length; i++) {
          const f = forts[i];
          if (t.x > f.x && t.x < f.x + f.w && t.y > f.y && t.y < f.y + f.h) { forts.splice(i, 1); return false; }
        }
        return true;
      });
      // Collisions du charbon
      bombes = bombes.filter((b) => {
        if (b.y > H) return false;
        for (let i = 0; i < forts.length; i++) {
          const f = forts[i];
          if (b.x > f.x - 2 && b.x < f.x + f.w + 2 && b.y > f.y && b.y < f.y + f.h) { forts.splice(i, 1); return false; }
        }
        if (touche <= 0 && Math.abs(b.x - ctrl.x) < 18 && b.y > Y - 12 && b.y < Y + 12) {
          vies--; M.son("aie"); touche = 1.4; exploser(ctrl.x, Y, "#e05a4a");
          return false;
        }
        return true;
      });
      // Les ennemis écrasent les forts en descendant
      vivants.forEach((e) => { forts = forts.filter((f) => !(Math.abs(f.x + 4 - e.x) < 18 && Math.abs(f.y + 4 - e.y) < 18)); });
      if (touche > 0) touche -= dt;
      explosions.forEach((x) => (x.t -= dt));
      explosions = explosions.filter((x) => x.t > 0);

      // ---- Dessin ----
      M.fond(ctx, W, H);
      for (let k = 0; k < 30; k++) M.rond(ctx, (k * 97) % W, (k * 53) % (H - 60), 1, "rgba(255,255,255,0.35)");
      if (ovni) {
        if (!M.dessinerImage(ctx, emotes.crown, ovni.x, 26, 34)) M.emoji(ctx, "👑", ovni.x, 26, 26);
      }
      ennemis.forEach((e) => {
        if (!e.vivant) return;
        ctx.save();
        ctx.translate(e.x, e.y);
        ctx.rotate(frame ? 0.12 : -0.12);
        if (!M.dessinerImage(ctx, emotes[e.type], 0, 0, 32)) M.emoji(ctx, "👾", 0, 0, 24);
        ctx.restore();
      });
      ctx.fillStyle = C.carte;
      forts.forEach((f) => ctx.fillRect(f.x, f.y, f.w, f.h));
      tirs.forEach((t) => M.rond(ctx, t.x, t.y, 4, C.blanc));
      bombes.forEach((b) => { M.rond(ctx, b.x, b.y, 4.5, "#26262b"); M.rond(ctx, b.x - 1.5, b.y - 1.5, 1.5, "rgba(255,255,255,0.4)"); });
      explosions.forEach((x) => {
        if (x.txt) { M.texte(ctx, x.txt, x.x, x.y - (1 - x.t) * 20, 16, C.or); return; }
        for (let k = 0; k < 8; k++) {
          const a = k * Math.PI / 4, r = (0.35 - x.t) * 70;
          M.rond(ctx, x.x + Math.cos(a) * r, x.y + Math.sin(a) * r, 2.5, x.coul);
        }
      });
      // Le vaisseau
      if (!(touche > 0 && Math.floor(touche * 10) % 2)) vaisseau(ctrl.x, Y, horloge);
      ctx.fillStyle = "rgba(232,244,253,0.25)";
      ctx.fillRect(0, H - 12, W, 2);
      M.texte(ctx, score + " pts", W - 12, 16, 15, C.blanc, "right");
      M.badge(ctx, "VAGUE " + vague, 10, 16);
      M.texte(ctx, "❤️".repeat(Math.max(0, vies)), 100, 16, 12, C.blanc, "left");
      if (annonce > 0) M.annonce(ctx, "Vague " + vague, annonce, W, H, vague === 1 ? "Les emotes attaquent !" : "Ils reviennent, plus vite…");

      // Fin de vague / fin de partie
      if (vies <= 0 || vivants.some((e) => e.y > Y - 22)) {
        p.terminer(score);
        return;
      }
      if (!vivants.length) { score += 50 * vague; M.son("niveau"); nouvelleVague(); if (vague % 3 === 1) construireForts(); }
    });
    return p.arreter;
  }
});
