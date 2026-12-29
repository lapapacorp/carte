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
    c.style.setProperty("--ratio", w / h); // pour le plein écran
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
      tempsReel: 0, retard: 0,
      // vrai si plus de 15 % du temps réel a été « perdu » parce que l'appareil rame
      ralenti: () => p.tempsReel > 5 && p.retard / p.tempsReel > 0.15,
      finie: () => finie,
      on(cible, type, fn, opts) {
        cible.addEventListener(type, fn, opts);
        menage.push(() => cible.removeEventListener(type, fn, opts));
      },
      boucle(fn, opts) {
        const horloge = opts && opts.horloge; // chrono à l'horloge réelle : la lenteur n'avantage pas
        let actif = true, dernier = performance.now(), id;
        const tour = (t) => {
          if (!actif) return;
          if (p.enPause) { dernier = t; id = requestAnimationFrame(tour); return; }
          const reel = Math.min(1, (t - dernier) / 1000), dt = Math.min(0.05, reel);
          dernier = t;
          // 🐢 appareil trop lent : le jeu tourne au ralenti, on le note (pas de classement si c'est trop)
          if (fn.length && !horloge) { p.tempsReel += reel; p.retard += reel - dt; } // les jeux chronométrés à l'horloge (sans dt) ne sont pas concernés
          fn(dt, reel);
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
        Moteur.derniereRalentie = p.ralenti();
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
    // Couleur 100 % opaque : sinon l'emoji reprend la transparence du dernier dessin (flocons, brume…)
    ctx.fillStyle = "#000";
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
  // 🖼️ un sprite carré (planches Gemini, sujet posé en bas) : x = centre, bas = où il touche le sol
  // ❤️ une rangée de cœurs dessinés (x = bord gauche, y = milieu), l'emoji en secours
  coeurs(ctx, n, x, y, taille) {
    n = Math.max(0, n | 0); const t = taille * 1.35;
    for (let k = 0; k < n; k++) if (!Moteur.sprite(ctx, "coeur", x + t / 2 + k * (t + 1), y + t / 2, t)) { Moteur.texte(ctx, "❤️".repeat(n), x, y, taille, "#fff", "left"); return; }
  },
  sprite(ctx, nom, x, bas, largeur, miroir) {
    return Moteur.dessinerImage(ctx, Moteur.image("img/sprites/" + nom + ".webp"), x, bas - largeur / 2, largeur, miroir);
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

  // 🔊 BRUITAGES (fabriqués par le navigateur, aucun fichier son)
  sonActif() {
    try { return localStorage.getItem("carte-son") !== "off"; } catch (e) { return true; }
  },
  _derniers: {},
  son(nom) {
    if (!Moteur.sonActif()) return;
    const maintenant = performance.now();
    if (Moteur._derniers[nom] && maintenant - Moteur._derniers[nom] < 45) return; // pas 50 fois le même son d'un coup
    Moteur._derniers[nom] = maintenant;
    try {
      const A = Moteur._audio || (Moteur._audio = new (window.AudioContext || window.webkitAudioContext)());
      if (A.state === "suspended") A.resume();
      const t0 = A.currentTime;
      const note = (type, f1, f2, debut, duree, volume) => {
        const o = A.createOscillator(), g = A.createGain();
        o.type = type;
        o.frequency.setValueAtTime(f1, t0 + debut);
        if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + debut + duree);
        g.gain.setValueAtTime(0.0001, t0 + debut);
        g.gain.exponentialRampToValueAtTime(volume || 0.1, t0 + debut + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + debut + duree);
        o.connect(g).connect(A.destination);
        o.start(t0 + debut);
        o.stop(t0 + debut + duree + 0.02);
      };
      const bruit = (duree, volume, filtre, freq, debut, crepite) => {
        const n = Math.floor(A.sampleRate * duree), buf = A.createBuffer(1, n, A.sampleRate), d = buf.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (crepite ? (Math.random() < 0.06 ? 1 : 0.08) : (1 - i / n));
        const src = A.createBufferSource(), g = A.createGain(), f = A.createBiquadFilter();
        f.type = filtre || "lowpass"; f.frequency.value = freq || 900;
        src.buffer = buf; g.gain.value = volume || 0.18;
        src.connect(f).connect(g).connect(A.destination);
        src.start(t0 + (debut || 0));
      };
      const sons = {
        saut: () => note("square", 260, 620, 0, 0.13, 0.05),
        battement: () => note("triangle", 420, 700, 0, 0.09, 0.07),
        piece: () => { note("square", 988, 0, 0, 0.06, 0.04); note("square", 1319, 0, 0.06, 0.12, 0.04); },
        bonus: () => [660, 880, 1100, 1320].forEach((f, i) => note("triangle", f, 0, i * 0.06, 0.12, 0.07)),
        aie: () => note("sawtooth", 320, 110, 0, 0.28, 0.07),
        boum: () => { bruit(0.35, 0.22); note("sine", 140, 50, 0, 0.3, 0.12); },
        tir: () => note("square", 1100, 380, 0, 0.09, 0.035),
        clic: () => note("triangle", 1400, 0, 0, 0.035, 0.05),
        rebond: () => note("sine", 520, 0, 0, 0.05, 0.06),
        niveau: () => { note("triangle", 660, 0, 0, 0.1, 0.08); note("triangle", 990, 0, 0.1, 0.18, 0.08); },
        fin: () => [523, 440, 349].forEach((f, i) => note("triangle", f, 0, i * 0.14, 0.22, 0.08)),
        // 🎆 la fête
        victoire: () => [523, 659, 784, 1047, 1319].forEach((f, i) => note(i === 4 ? "triangle" : "square", f, 0, i * 0.09, i === 4 ? 0.5 : 0.12, 0.045)),
        fanfare: () => { [392, 523, 659, 784].forEach((f, i) => note("square", f, 0, i * 0.12, 0.13, 0.05)); [784, 1047].forEach((f, i) => note("square", f, 0, 0.55 + i * 0.16, 0.16, 0.05)); note("triangle", 1047, 0, 0.9, 0.9, 0.07); note("triangle", 1319, 0, 0.9, 0.9, 0.05); note("triangle", 1568, 0, 0.9, 0.9, 0.04); },
        fusee: () => { note("sine", 500 + Math.random() * 200, 1700, 0, 0.45, 0.025); bruit(0.4, 0.04, "highpass", 3000); },
        petard: () => { bruit(0.18, 0.16, "lowpass", 1400); bruit(0.6, 0.12, "highpass", 2500, 0.1, true); },
        boumfete: () => { bruit(0.5, 0.25, "lowpass", 700); note("sine", 110, 40, 0, 0.4, 0.14); bruit(0.9, 0.12, "highpass", 2200, 0.15, true); },
        meche: () => { bruit(1.3, 0.07, "highpass", 4000, 0, true); bruit(1.3, 0.05, "bandpass", 6000); },
        dynamite: () => { bruit(1.1, 0.45, "lowpass", 500); note("sine", 90, 28, 0, 0.9, 0.25); note("sawtooth", 60, 25, 0, 0.5, 0.08); bruit(1.0, 0.12, "highpass", 1800, 0.12, true); },
        record: () => [523, 659, 784, 1047].forEach((f, i) => note("square", f, 0, i * 0.11, i === 3 ? 0.4 : 0.14, 0.05))
      };
      if (sons[nom]) sons[nom]();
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

// 🪙 Les pièces : l'emoji pièce ne s'affiche pas partout (Windows),
// alors tout « 🪙 » écrit dans la page est remplacé automatiquement par l'image de la pièce Papajoue.
(() => {
  const PIECE = "🪙";
  function remplacer(racine) {
    if (!racine) return;
    if (racine.nodeType === 3) { if (racine.nodeValue.includes(PIECE)) convertir(racine); return; }
    if (racine.nodeType !== 1 || racine.closest && racine.closest("script,style,textarea,input")) return;
    const w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT);
    const trouves = [];
    while (w.nextNode()) if (w.currentNode.nodeValue.includes(PIECE)) trouves.push(w.currentNode);
    trouves.forEach(convertir);
  }
  function convertir(t) {
    if (!t.parentNode) return;
    const morceaux = t.nodeValue.split(PIECE), frag = document.createDocumentFragment();
    morceaux.forEach((m, k) => {
      if (m) frag.append(document.createTextNode(m));
      if (k < morceaux.length - 1) {
        const im = document.createElement("img");
        im.src = "img/piece.png"; im.alt = "pièces"; im.className = "piece"; im.draggable = false;
        frag.append(im);
      }
    });
    t.parentNode.replaceChild(frag, t);
  }
  Moteur.pieceImage = () => Moteur.image("img/piece.png");
  // Sur un canvas : écrit le texte puis dessine la pièce juste après (à la place de 🪙 en fin de texte)
  Moteur.textePiece = (ctx, txt, x, y, taille, couleur, align) => {
    const t = txt.replace(PIECE, "").replace(/\s+$/, "");
    ctx.font = "600 " + taille + "px 'Quicksand', sans-serif";
    const l = ctx.measureText(t).width, s = taille * 1.15;
    let x0 = align === "right" ? x - s - 3 - l : align === "left" ? x : x - (l + s + 3) / 2;
    Moteur.texte(ctx, t, x0, y, taille, couleur, "left");
    const im = Moteur.pieceImage();
    if (im.complete && im.naturalWidth) ctx.drawImage(im, x0 + l + 3, y - s / 2, s, s);
  };
  const go = () => {
    remplacer(document.body);
    new MutationObserver((liste) => liste.forEach((m) => {
      if (m.type === "characterData") remplacer(m.target);
      else m.addedNodes.forEach(remplacer);
    })).observe(document.body, { childList: true, subtree: true, characterData: true });
  };
  if (document.body) go(); else document.addEventListener("DOMContentLoaded", go);
})();
