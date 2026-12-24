// 🎆 La fête quand on gagne : feu d'artifice, fanfare, pièces qui tombent dans le pot puis rejoignent le total.
// Moteur.feter({ grand, pieces, de, cible })
//   grand  : true pour un boss (gros feu d'artifice)
//   pieces : nombre de pièces gagnées (0 = pas de pot)
//   de     : le total AVANT le gain (pour faire défiler le compteur)
//   cible  : l'élément qui affiche le total (sinon on cherche .bourse-solde)
// Moteur.exploser(x, y, force) : une explosion (démineur…) à un point de l'écran.
(function () {
  const M = window.Moteur;
  const imgPiece = new Image(); imgPiece.src = "img/piece.png";
  const imgPot = new Image(); imgPot.src = "img/sprites/pot-pieces.webp";
  const COULEURS = ["#ffd966", "#ff6b6b", "#6bc5ff", "#8dff8a", "#ff9ff3", "#ffffff", "#ffb347", "#c39bff"];

  // le calque de dessin, posé par-dessus tout (dans l'élément plein écran s'il y en a un)
  function calque() {
    const hote = document.fullscreenElement || document.body;
    const cv = document.createElement("canvas");
    cv.className = "fete-calque";
    const r = window.devicePixelRatio > 1 ? 1.5 : 1;
    cv.width = Math.round(innerWidth * r); cv.height = Math.round(innerHeight * r);
    const ctx = cv.getContext("2d"); ctx.scale(r, r);
    hote.append(cv);
    return { cv, ctx, W: innerWidth, H: innerHeight };
  }

  // ---- les particules d'un feu d'artifice ----
  function fusee(etat, x, cibleY, grand) {
    etat.fusees.push({ x, y: etat.H + 10, vy: -(etat.H - cibleY) * 1.9, cibleY, couleur: M.choisir(COULEURS), grand, trace: [] });
    M.son("fusee");
  }
  function eclater(etat, f) {
    const n = f.grand ? 90 : 46, forme = Math.random();
    const c2 = M.choisir(COULEURS);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.2;
      let v = (f.grand ? 210 : 150) * (0.55 + Math.random() * 0.5);
      if (forme < 0.3) v = f.grand ? 230 : 160;                 // anneau bien rond
      etat.parts.push({ x: f.x, y: f.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vie: 1.2 + Math.random() * 0.7, age: 0,
        couleur: i % 3 === 0 ? c2 : f.couleur, taille: f.grand ? 4.2 : 3.4, scintille: forme > 0.7 });
    }
    etat.flashs.push({ x: f.x, y: f.y, age: 0, r: f.grand ? 90 : 55, couleur: f.couleur });
    M.son(f.grand ? "boumfete" : "petard");
  }

  function majParticules(etat, dt) {
    etat.fusees = etat.fusees.filter((f) => {
      f.trace.push([f.x, f.y]); if (f.trace.length > 8) f.trace.shift();
      f.y += f.vy * dt; f.vy *= 0.985; f.x += Math.sin(f.y / 30) * 0.4;
      if (f.y <= f.cibleY || f.vy > -40) { eclater(etat, f); return false; }
      return true;
    });
    etat.parts = etat.parts.filter((p) => {
      p.age += dt; p.vx *= 0.975; p.vy = p.vy * 0.975 + 160 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      return p.age < p.vie;
    });
    etat.flashs = etat.flashs.filter((f) => (f.age += dt) < 0.25);
  }
  function dessinerParticules(etat, ctx) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    etat.flashs.forEach((f) => {
      const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
      g.addColorStop(0, "rgba(255,255,230," + (0.55 * (1 - f.age / 0.25)) + ")"); g.addColorStop(1, "rgba(255,255,230,0)");
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
    });
    etat.fusees.forEach((f) => {
      f.trace.forEach(([x, y], i) => { ctx.globalAlpha = i / f.trace.length; ctx.fillStyle = "#ffe9a8"; ctx.fillRect(x - 1.5, y - 1.5, 3, 3); });
    });
    etat.parts.forEach((p) => {
      const vie = 1 - p.age / p.vie;
      ctx.globalAlpha = p.scintille ? vie * (Math.random() < 0.5 ? 1 : 0.3) : vie;
      ctx.fillStyle = p.couleur;
      ctx.fillRect(p.x - p.taille / 2, p.y - p.taille / 2, p.taille, p.taille);
      ctx.fillRect(p.x - p.vx * 0.02 - 1, p.y - p.vy * 0.02 - 1, 2, 2);      // une petite traînée
    });
    ctx.restore();
  }

  // ---- le pot ----
  function dessinerPot(ctx, x, y, s, secousse) {
    ctx.save(); ctx.translate(x + secousse, y);
    if (imgPot.complete && imgPot.naturalWidth) {
      const w = 110 * s, h = w * imgPot.naturalHeight / imgPot.naturalWidth;
      ctx.drawImage(imgPot, -w / 2, -h * 0.82, w, h);
    } else {
      // un pot en terre dessiné à la main si l'image manque
      ctx.fillStyle = "#8a4b2a"; ctx.strokeStyle = "#3a1d0c"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-40 * s, -50 * s); ctx.quadraticCurveTo(-58 * s, 0, -34 * s, 22 * s); ctx.lineTo(34 * s, 22 * s); ctx.quadraticCurveTo(58 * s, 0, 40 * s, -50 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#e3b33a"; ctx.fillRect(-44 * s, -60 * s, 88 * s, 12 * s); ctx.strokeRect(-44 * s, -60 * s, 88 * s, 12 * s);
    }
    ctx.restore();
  }

  M.feter = function (o) {
    o = o || {};
    const grand = !!o.grand, pieces = Math.max(0, Math.round(o.pieces || 0));
    const { cv, ctx, W, H } = calque();
    const etat = { fusees: [], parts: [], flashs: [], H };
    const duree = grand ? 4.2 : 1.8;
    const nbFusees = grand ? 14 : 4;
    const departs = [...Array(nbFusees).keys()].map((i) => ({ t: (i / nbFusees) * (duree - 1.2) + Math.random() * 0.15, fait: false }));
    M.son(grand ? "fanfare" : "victoire");

    // les pièces qui tombent dans le pot
    const potX = W / 2, potY = H - 40, nbVisu = Math.min(pieces, grand ? 40 : 22);
    const chutes = [...Array(nbVisu).keys()].map((i) => ({
      t0: 0.35 + i * (grand ? 0.06 : 0.08), x0: potX + (Math.random() - 0.5) * Math.min(W * 0.8, 520), y0: -30 - Math.random() * 60,
      rot: Math.random() * 6, arrive: false
    }));
    let compte = 0, secousse = 0;
    const finPieces = nbVisu ? chutes[chutes.length - 1].t0 + 0.75 : 0;
    const label = { y: 0, envol: -1 };
    const cible = o.cible || document.querySelector(".bourse-solde");

    let t = 0, avant = performance.now(), fini = false;
    function image(maintenant) {
      const dt = Math.min(0.05, (maintenant - avant) / 1000); avant = maintenant; t += dt;
      departs.forEach((d) => { if (!d.fait && t >= d.t) { d.fait = true; fusee(etat, W * (0.15 + Math.random() * 0.7), H * (grand ? 0.12 + Math.random() * 0.35 : 0.15 + Math.random() * 0.25), grand && Math.random() < 0.5); } });
      majParticules(etat, dt);
      ctx.clearRect(0, 0, W, H);
      dessinerParticules(etat, ctx);

      if (nbVisu) {
        const entree = Math.min(1, t / 0.3), sortie = label.envol >= 0 ? Math.max(0, 1 - label.envol / 0.5) : 1;
        ctx.globalAlpha = sortie;
        const yPot = potY + (1 - entree) * 120 + (1 - sortie) * 60;
        secousse *= 0.8;
        dessinerPot(ctx, potX, yPot, grand ? 1.15 : 1, Math.sin(t * 60) * secousse);
        chutes.forEach((c) => {
          const u = (t - c.t0) / 0.7;
          if (u < 0 || c.arrive) return;
          if (u >= 1) { c.arrive = true; compte++; secousse = 3; M.son("piece"); return; }
          const e = u * u;                                                      // ça accélère en tombant
          const x = c.x0 + (potX - c.x0) * u, y = c.y0 + (yPot - 70 - c.y0) * e;
          ctx.save(); ctx.translate(x, y); ctx.rotate(c.rot + u * 8); ctx.scale(Math.abs(Math.cos(u * 9)) * 0.7 + 0.3, 1);
          if (imgPiece.complete && imgPiece.naturalWidth) ctx.drawImage(imgPiece, -13, -13, 26, 26);
          else { ctx.fillStyle = "#ffd24a"; ctx.beginPath(); ctx.arc(0, 0, 12, 0, 7); ctx.fill(); }
          ctx.restore();
        });
        // le compteur au-dessus du pot
        const montant = compte >= nbVisu ? pieces : Math.round(pieces * compte / nbVisu);
        let lx = potX, ly = yPot - 120;
        if (label.envol >= 0 && cible) {
          label.envol += dt;
          const r = cible.getBoundingClientRect(), u = Math.min(1, label.envol / 0.6), e = 1 - (1 - u) * (1 - u);
          lx = potX + (r.left + r.width / 2 - potX) * e; ly = (yPot - 120) + (r.top + r.height / 2 - (yPot - 120)) * e;
          if (u >= 1 && !label.arrive) { label.arrive = true; defiler(); }
        } else if (t > finPieces + 0.35 && label.envol < 0) label.envol = 0;
        if (!label.arrive) {
          ctx.globalAlpha = 1;
          ctx.font = "900 " + (grand ? 34 : 28) + "px 'Quicksand', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
          ctx.lineWidth = 6; ctx.strokeStyle = "#3a2400"; ctx.strokeText("+" + montant, lx - 16, ly); ctx.fillStyle = "#ffe066"; ctx.fillText("+" + montant, lx - 16, ly);
          const w = ctx.measureText("+" + montant).width;
          if (imgPiece.complete && imgPiece.naturalWidth) ctx.drawImage(imgPiece, lx - 16 + w / 2 + 4, ly - 15, 30, 30);
        }
        ctx.globalAlpha = 1;
      }
      const tout = Math.max(duree + 1.2, nbVisu ? finPieces + 1.5 : 0);
      if ((t < tout || etat.parts.length || etat.fusees.length) && !fini) requestAnimationFrame(image);
      else { cv.remove(); if (nbVisu && !label.arrive) defiler(); }
    }
    // le total qui défile jusqu'à sa nouvelle valeur
    function defiler() {
      if (!cible || label.defile) return; label.defile = true;
      const de = typeof o.de === "number" ? o.de : parseInt((cible.textContent || "").replace(/\D/g, ""), 10) - pieces;
      if (isNaN(de)) return;
      const a = de, b = de + pieces, t0 = performance.now(), d = Math.min(1200, 300 + pieces * 25);
      cible.classList.add("bourse-gonfle");
      const pas = (m) => {
        const u = Math.min(1, (m - t0) / d);
        cible.textContent = String(Math.round(a + (b - a) * u));
        if (u < 1) requestAnimationFrame(pas); else setTimeout(() => cible.classList.remove("bourse-gonfle"), 250);
      };
      requestAnimationFrame(pas);
    }
    if (cible && typeof o.de === "number") cible.textContent = String(o.de);   // on part de l'ancien total
    requestAnimationFrame(image);
    return () => { fini = true; cv.remove(); };
  };

  // 💥 une explosion à un point de l'écran (démineur)
  M.exploser = function (x, y, force) {
    force = force || 1;
    const { cv, ctx, W, H } = calque();
    const parts = [];
    for (let i = 0; i < 70 * force; i++) {
      const a = Math.random() * Math.PI * 2, v = (80 + Math.random() * 320) * force;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, vie: 0.5 + Math.random() * 0.7, age: 0, couleur: M.choisir(["#ffef9a", "#ffb347", "#ff6b3a", "#d8381f", "#555", "#333"]), taille: 2 + Math.random() * 4 });
    }
    const fumees = [...Array(10).keys()].map(() => ({ x: x + (Math.random() - 0.5) * 40, y: y + (Math.random() - 0.5) * 30, r: 10 + Math.random() * 16, vy: -20 - Math.random() * 30, age: 0 }));
    let t = 0, avant = performance.now();
    function image(m) {
      const dt = Math.min(0.05, (m - avant) / 1000); avant = m; t += dt;
      ctx.clearRect(0, 0, W, H);
      if (t < 0.12) { ctx.fillStyle = "rgba(255,250,220," + (0.5 * (1 - t / 0.12)) + ")"; ctx.fillRect(0, 0, W, H); }
      // l'onde de choc
      if (t < 0.45) {
        ctx.strokeStyle = "rgba(255,230,160," + (1 - t / 0.45) + ")"; ctx.lineWidth = 8 * (1 - t / 0.45) + 1;
        ctx.beginPath(); ctx.arc(x, y, 20 + t * 420 * force, 0, Math.PI * 2); ctx.stroke();
        const g = ctx.createRadialGradient(x, y, 0, x, y, 90 * force);
        g.addColorStop(0, "rgba(255,240,180," + (1 - t / 0.45) + ")"); g.addColorStop(0.5, "rgba(255,120,40," + 0.7 * (1 - t / 0.45) + ")"); g.addColorStop(1, "rgba(255,60,0,0)");
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 90 * force, 0, Math.PI * 2); ctx.fill();
      }
      fumees.forEach((f) => { f.age += dt; f.y += f.vy * dt; f.r += 18 * dt; ctx.fillStyle = "rgba(60,60,70," + Math.max(0, 0.45 - f.age * 0.3) + ")"; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill(); });
      parts.forEach((p) => {
        if ((p.age += dt) > p.vie) return;
        p.vx *= 0.96; p.vy = p.vy * 0.96 + 300 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        ctx.globalAlpha = 1 - p.age / p.vie; ctx.fillStyle = p.couleur; ctx.fillRect(p.x, p.y, p.taille, p.taille);
      });
      ctx.globalAlpha = 1;
      if (t < 1.6) requestAnimationFrame(image); else cv.remove();
    }
    requestAnimationFrame(image);
    // l'écran tremble
    const hote = document.fullscreenElement || document.querySelector(".borne-ecran") || document.body;
    hote.classList.remove("ecran-secoue"); void hote.offsetWidth; hote.classList.add("ecran-secoue");
    setTimeout(() => hote.classList.remove("ecran-secoue"), 600);
  };
})();
