// 🧰 OUTILS COMMUNS À TOUS LES MINI-JEUX
// Chaque jeu s'ajoute dans la liste JEUX avec : id, nom, emoji, desc, commandes, sens, format, lancer().
// lancer(zone, fin) démarre le jeu dans "zone" et appelle fin(score) quand la partie est finie.
// Il renvoie une fonction qui arrête tout (utile si on quitte en pleine partie).
window.JEUX = [];

window.Moteur = {
  C: {
    nuit: "#0B1E3A", nuit2: "#1B3B6B", clair: "#A9D6F5", vif: "#3A8DDE",
    blanc: "#FFFFFF", carte: "#E8F4FD", or: "#FFD966", texte: "#1C3A5E"
  },

  // Crée un canvas net (même sur écran Retina) à la taille logique w × h
  canvas(zone, w, h) {
    const c = document.createElement("canvas");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = w * dpr;
    c.height = h * dpr;
    c.className = "jeu-canvas";
    c.draggable = false;
    // Empêche la sélection du texte autour quand on clique vite (le "filtre gris")
    c.addEventListener("mousedown", (e) => e.preventDefault());
    c.addEventListener("dblclick", (e) => e.preventDefault());
    zone.appendChild(c);
    const ctx = c.getContext("2d");
    ctx.scale(dpr, dpr);
    return { c, ctx, w, h };
  },

  // Position de la souris / du doigt dans le repère du canvas
  point(cv, e) {
    const r = cv.c.getBoundingClientRect();
    return { x: (e.clientX - r.left) * cv.w / r.width, y: (e.clientY - r.top) * cv.h / r.height };
  },

  // Gère une partie : écouteurs, boucle, minuteurs… et le ménage à la fin
  partie(fin) {
    const menage = [];
    let finie = false;
    const p = {
      enPause: false,
      finie: () => finie,
      on(cible, type, fn, opts) {
        cible.addEventListener(type, fn, opts);
        menage.push(() => cible.removeEventListener(type, fn, opts));
      },
      boucle(fn) {
        let actif = true, dernier = performance.now(), id;
        const tour = (t) => {
          if (!actif) return;
          if (p.enPause) { dernier = t; id = requestAnimationFrame(tour); return; }
          const dt = Math.min(0.05, (t - dernier) / 1000);
          dernier = t;
          fn(dt);
          if (actif) id = requestAnimationFrame(tour);
        };
        id = requestAnimationFrame(tour);
        menage.push(() => { actif = false; cancelAnimationFrame(id); });
      },
      plusTard(fn, ms) {
        const id = setTimeout(fn, ms);
        menage.push(() => clearTimeout(id));
      },
      arreter() {
        menage.splice(0).forEach((f) => f());
        if (Moteur.partieEnCours === p) Moteur.partieEnCours = null;
      },
      terminer(score) {
        if (finie) return;
        finie = true;
        p.arreter();
        setTimeout(() => fin(score), 700);
      }
    };
    Moteur.partieEnCours = p; // pour la pause chocolat
    return p;
  },

  // Déplacement gauche/droite : souris, doigt ou flèches
  controleHorizontal(p, cv, x0, vitesse) {
    const s = { x: x0, cible: null, g: false, d: false };
    p.on(cv.c, "pointermove", (e) => { s.cible = Moteur.point(cv, e).x; });
    p.on(cv.c, "pointerdown", (e) => { e.preventDefault(); s.cible = Moteur.point(cv, e).x; });
    p.on(window, "keydown", (e) => {
      if (e.key === "ArrowLeft") { e.preventDefault(); s.g = true; s.cible = null; }
      if (e.key === "ArrowRight") { e.preventDefault(); s.d = true; s.cible = null; }
    });
    p.on(window, "keyup", (e) => {
      if (e.key === "ArrowLeft") s.g = false;
      if (e.key === "ArrowRight") s.d = false;
    });
    s.maj = (dt, min, max) => {
      if (s.cible !== null) s.x += Math.max(-vitesse * dt, Math.min(vitesse * dt, s.cible - s.x));
      if (s.g) s.x -= vitesse * dt;
      if (s.d) s.x += vitesse * dt;
      s.x = Math.max(min, Math.min(max, s.x));
    };
    return s;
  },

  // Dessins
  fond(ctx, w, h) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, Moteur.C.nuit);
    g.addColorStop(1, Moteur.C.nuit2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  },
  emoji(ctx, e, x, y, taille) {
    ctx.font = taille + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(e, x, y);
  },
  texte(ctx, t, x, y, taille, couleur, align) {
    ctx.font = "600 " + taille + "px Quicksand, sans-serif";
    ctx.textAlign = align || "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = couleur || Moteur.C.blanc;
    ctx.fillText(t, x, y);
  },
  rond(ctx, x, y, r, couleur) {
    ctx.fillStyle = couleur;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  },
  // Une boule de Noël (cercle + reflet)
  boule(ctx, x, y, r, couleur) {
    Moteur.rond(ctx, x, y, r, couleur);
    Moteur.rond(ctx, x - r * 0.35, y - r * 0.35, r * 0.28, "rgba(255,255,255,0.55)");
  },

  // Charge une image une seule fois (sprites de Darwin, emotes…)
  _images: {},
  image(src) {
    if (!Moteur._images[src]) {
      const im = new Image();
      im.src = src;
      Moteur._images[src] = im;
    }
    return Moteur._images[src];
  },
  dessinerImage(ctx, im, x, y, largeur, miroir) {
    if (!im.complete || !im.naturalWidth) return false;
    const h = largeur * im.naturalHeight / im.naturalWidth;
    ctx.save();
    ctx.translate(x, y);
    if (miroir) ctx.scale(-1, 1);
    ctx.drawImage(im, -largeur / 2, -h / 2, largeur, h);
    ctx.restore();
    return true;
  },

  // Pastille "NIV. 3" en haut à gauche
  badge(ctx, txt, x, y) {
    ctx.font = "600 13px Quicksand, sans-serif";
    const w = ctx.measureText(txt).width + 18;
    ctx.fillStyle = "rgba(11,30,58,0.55)";
    ctx.beginPath();
    ctx.roundRect(x, y - 12, w, 24, 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,217,102,0.7)";
    ctx.stroke();
    Moteur.texte(ctx, txt, x + w / 2, y + 1, 13, Moteur.C.or);
  },
  // Grande annonce au centre qui s'efface ("Niveau 4 !")
  annonce(ctx, txt, t, w, h, sous) {
    if (t <= 0) return;
    ctx.globalAlpha = Math.min(1, t);
    ctx.shadowColor = "rgba(0,0,0,0.6)";
    ctx.shadowBlur = 8;
    Moteur.texte(ctx, txt, w / 2, h / 2 - 24, 28, Moteur.C.or);
    if (sous) Moteur.texte(ctx, sous, w / 2, h / 2 + 8, 15, Moteur.C.blanc);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  },

  // Petits calculs
  hasard: (a, b) => a + Math.random() * (b - a),
  choisir: (liste) => liste[Math.floor(Math.random() * liste.length)],
  touche: (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y,
  melanger(liste) {
    for (let i = liste.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [liste[i], liste[j]] = [liste[j], liste[i]];
    }
    return liste;
  },

  // Petit bip (pour Simon)
  _audio: null,
  bip(freq, duree) {
    try {
      const A = Moteur._audio || (Moteur._audio = new (window.AudioContext || window.webkitAudioContext)());
      const o = A.createOscillator(), g = A.createGain();
      o.type = "sine";
      o.frequency.value = freq;
      g.gain.setValueAtTime(0.15, A.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, A.currentTime + duree);
      o.connect(g).connect(A.destination);
      o.start();
      o.stop(A.currentTime + duree);
    } catch (e) { /* pas de son, tant pis */ }
  },

  // Crée un élément HTML vite fait
  el(tag, classe, texte) {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texte !== undefined) e.textContent = texte;
    return e;
  }
};
