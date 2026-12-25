// 🏠 CHACUN CHEZ SOI (façon « Meowdoku », avec les emotes de Papajoue)
// Place une emote par ligne, une par colonne et une par zone de couleur.
// Deux emotes ne doivent jamais se toucher, même en diagonale. Chaque grille a une seule solution.
// Ce fichier contient le moteur commun (ChacunCore) + le mode Chrono. Le mode Aventure est dans aventure.js.

window.ChacunCore = (() => {
  // ---------- Hasard « à graine » : la même graine donne toujours la même grille ----------
  function hasard(graine) {
    let a = graine >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------- Fabrication d'une grille à solution unique ----------
  function generer(N, R) {
    R = R || Math.random;
    const melanger = (t) => { for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; } return t; };
    const choisir = (t) => t[Math.floor(R() * t.length)];
    function placement() {
      const cols = [];
      const essayer = (l) => {
        if (l === N) return true;
        for (const c of melanger([...Array(N).keys()])) {
          if (cols.includes(c) || (l > 0 && Math.abs(cols[l - 1] - c) <= 1)) continue;
          cols.push(c);
          if (essayer(l + 1)) return true;
          cols.pop();
        }
        return false;
      };
      essayer(0);
      return cols;
    }
    function zones(cols) {
      const z = new Array(N * N).fill(-1);
      cols.forEach((c, l) => (z[l * N + c] = l));
      let libres = N * N - N;
      while (libres > 0) {
        const r = Math.floor(R() * N);
        const bord = [];
        for (let i = 0; i < N * N; i++) {
          if (z[i] !== r) continue;
          const l = Math.floor(i / N), c = i % N;
          [[l - 1, c], [l + 1, c], [l, c - 1], [l, c + 1]].forEach(([a, b]) => {
            if (a >= 0 && b >= 0 && a < N && b < N && z[a * N + b] === -1) bord.push(a * N + b);
          });
        }
        if (bord.length) { z[choisir(bord)] = r; libres--; }
      }
      return z;
    }
    function solutions(z, limite) {
      const trouvees = [], cols = [], usageC = new Array(N).fill(false), usageZ = new Array(N).fill(false);
      const essayer = (l) => {
        if (trouvees.length >= limite) return;
        if (l === N) { trouvees.push(cols.slice()); return; }
        for (let c = 0; c < N; c++) {
          const r = z[l * N + c];
          if (usageC[c] || usageZ[r] || (l > 0 && Math.abs(cols[l - 1] - c) <= 1)) continue;
          usageC[c] = usageZ[r] = true; cols.push(c);
          essayer(l + 1);
          usageC[c] = usageZ[r] = false; cols.pop();
        }
      };
      essayer(0);
      return trouvees;
    }
    function connexe(z, r, sans, depart) {
      const vus = new Set([depart]), pile = [depart];
      let taille = 0;
      while (pile.length) {
        const i = pile.pop(); taille++;
        const l = Math.floor(i / N), c = i % N;
        [[l - 1, c], [l + 1, c], [l, c - 1], [l, c + 1]].forEach(([a, b]) => {
          const j = a * N + b;
          if (a >= 0 && b >= 0 && a < N && b < N && j !== sans && z[j] === r && !vus.has(j)) { vus.add(j); pile.push(j); }
        });
      }
      return taille === z.filter((x, i) => x === r && i !== sans).length;
    }
    // Tant qu'il existe une autre solution, on déplace une de ses cases dans une zone voisine pour la casser
    function rendreUnique(z, vraie) {
      for (let tour = 0; tour < 400; tour++) {
        const autres = solutions(z, 2).filter((sol) => sol.some((c, l) => c !== vraie[l]));
        if (!autres.length) return true;
        const autre = autres[0];
        const candidats = [];
        autre.forEach((c, l) => {
          if (c === vraie[l]) return;
          const i = l * N + c, r = z[i];
          [[l - 1, c], [l + 1, c], [l, c - 1], [l, c + 1]].forEach(([a, b]) => {
            if (a < 0 || b < 0 || a >= N || b >= N) return;
            const r2 = z[a * N + b];
            if (r2 !== r && connexe(z, r, i, r * N + vraie[r])) candidats.push([i, r2]);
          });
        });
        if (!candidats.length) return false;
        const [i, r2] = choisir(candidats);
        z[i] = r2;
      }
      return false;
    }
    let solution, carte;
    for (let essai = 0; essai < 300; essai++) {
      solution = placement();
      carte = zones(solution);
      if (rendreUnique(carte, solution)) break;
    }
    // la solution en cases : la case de l'emote de chaque zone
    const cases = solution.map((c, l) => l * N + c);
    return { N, carte, solution: cases };
  }

  // ---------- Le solveur « humain » : il résout par déductions et note la difficulté ----------
  // Techniques, de la plus simple à la plus dure :
  // 1 : une ligne/colonne/zone n'a plus qu'une case possible
  // 2 : une zone tient sur une seule ligne (ou colonne) → le reste de la ligne est vide (et l'inverse)
  // 3 : poser ici viderait complètement une autre ligne/colonne/zone → impossible
  // 4 : 2 zones tiennent sur 2 lignes (ou l'inverse)
  // 5 : 3 zones tiennent sur 3 lignes (ou l'inverse)
  function noter(N, carte) {
    const etat = new Array(N * N).fill(0); // 0 possible, 1 vide, 2 emote
    const lignes = [], colonnes = [], regions = [];
    for (let k = 0; k < N; k++) { lignes.push([]); colonnes.push([]); regions.push([]); }
    for (let i = 0; i < N * N; i++) { lignes[Math.floor(i / N)].push(i); colonnes[i % N].push(i); regions[carte[i]].push(i); }
    const types = [lignes, colonnes, regions];
    const unites = lignes.concat(colonnes, regions);
    const touches = (i) => {
      const l = Math.floor(i / N), c = i % N, t = new Set(lignes[l].concat(colonnes[c], regions[carte[i]]));
      for (let a = l - 1; a <= l + 1; a++) for (let b = c - 1; b <= c + 1; b++) if (a >= 0 && b >= 0 && a < N && b < N) t.add(a * N + b);
      t.delete(i);
      return t;
    };
    const libres = (u) => u.filter((i) => etat[i] === 0);
    const aEmote = (u) => u.some((i) => etat[i] === 2);
    function poser(i) { etat[i] = 2; touches(i).forEach((j) => { if (etat[j] === 0) etat[j] = 1; }); }
    function t1() {
      for (const u of unites) if (!aEmote(u)) { const f = libres(u); if (f.length === 1) { poser(f[0]); return true; } }
      return false;
    }
    function combinaisons(t, k, debut = 0, pris = [], res = []) {
      if (pris.length === k) { res.push(pris.slice()); return res; }
      for (let x = debut; x < t.length; x++) { pris.push(t[x]); combinaisons(t, k, x + 1, pris, res); pris.pop(); }
      return res;
    }
    function confinement(k) {
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
        if (a === b) continue;
        const A = types[a], B = types[b];
        const ouverts = A.filter((u) => !aEmote(u));
        for (const groupe of combinaisons(ouverts, k)) {
          const dans = new Set();
          groupe.forEach((u) => libres(u).forEach((i) => dans.add(i)));
          if (!dans.size) continue;
          const touchees = B.filter((u) => !aEmote(u) && u.some((i) => dans.has(i)));
          if (touchees.length !== k) continue;
          let change = false;
          touchees.forEach((u) => libres(u).forEach((i) => { if (!dans.has(i)) { etat[i] = 1; change = true; } }));
          if (change) return true;
        }
      }
      return false;
    }
    function attaque() {
      for (let i = 0; i < N * N; i++) {
        if (etat[i] !== 0) continue;
        const t = touches(i);
        for (const u of unites) {
          if (aEmote(u) || u.includes(i)) continue;
          if (libres(u).every((j) => t.has(j))) { etat[i] = 1; return true; }
        }
      }
      return false;
    }
    const techniques = [t1, () => confinement(1), attaque, () => confinement(2), () => confinement(3)];
    let niveau = 1, etapes = 0, dures = 0;
    while (unites.some((u) => !aEmote(u))) {
      let ok = false;
      for (let t = 0; t < techniques.length; t++) {
        if (techniques[t]()) { niveau = Math.max(niveau, t + 1); etapes++; if (t >= 2) dures++; ok = true; break; }
      }
      if (!ok) return { resolu: false, niveau: 6, etapes, dures };
      if (unites.some((u) => !aEmote(u) && !libres(u).length)) return { resolu: false, niveau: 6, etapes, dures };
    }
    return { resolu: true, niveau, etapes, dures };
  }

  // ---------- La grille à l'écran (utilisée par le Chrono et l'Aventure) ----------
  // couleurs franches et bien différentes : les zones ne sont plus séparées par des traits, seulement par la couleur
  const COULEURS = ["#4f78b8", "#e49aa3", "#e3b33a", "#8a66b5", "#2a9d9a", "#a3bd78", "#55a6d6", "#e0844a", "#9aabbf", "#c8606f"];
  const EMOTES = ["hype", "party", "heart", "crown", "stonks", "bigbrain", "kiss", "money", "yo", "hugdog"];
  // o : { p, N, carte, solution, couleurs, emotes (liste ou un seul nom), nuit, sansCroix, onErreur(i), onGagne(), onCoup() }
  function grille(conteneur, o) {
    const M = Moteur, p = o.p, N = o.N, carte = o.carte;
    const couleurs = o.couleurs || COULEURS;
    const emoteDe = (r) => "img/emotes/" + (Array.isArray(o.emotes) || !o.emotes ? (o.emotes || EMOTES)[r % (o.emotes || EMOTES).length] : o.emotes) + ".png";
    const el = M.el("div", "cc-grille" + (o.nuit ? " cc-nuit" : ""));
    el.style.gridTemplateColumns = "repeat(" + N + ", 1fr)";
    el.style.gridTemplateRows = "repeat(" + N + ", 1fr)";
    conteneur.append(el);
    const etat = new Array(N * N).fill(0); // 0 vide, 1 croix, 2 emote
    const bloquee = new Array(N * N).fill(false);
    let fini = false, fige = false, glisse = null, erreurs = 0, loupeArmee = null;
    const cases = [...Array(N * N).keys()].map((i) => {
      const c = M.el("button", "cc-case");
      c.type = "button";
      c.dataset.i = i;
      if (!o.nuit) c.style.background = couleurs[carte[i] % couleurs.length];
      const l = Math.floor(i / N), col = i % N;
      if (col < N - 1 && carte[i] !== carte[i + 1]) c.classList.add("cc-bord-d");
      if (l < N - 1 && carte[i] !== carte[i + N]) c.classList.add("cc-bord-b");
      el.append(c);
      return c;
    });
    function conflits() {
      const mauvais = new Set(), emotes = [];
      etat.forEach((s, i) => { if (s === 2) emotes.push(i); });
      for (let a = 0; a < emotes.length; a++) for (let b = a + 1; b < emotes.length; b++) {
        const i = emotes[a], j = emotes[b];
        const li = Math.floor(i / N), ci = i % N, lj = Math.floor(j / N), cj = j % N;
        if (li === lj || ci === cj || carte[i] === carte[j] || (Math.abs(li - lj) <= 1 && Math.abs(ci - cj) <= 1)) { mauvais.add(i); mauvais.add(j); }
      }
      return { emotes, mauvais };
    }
    function dessiner() {
      const { mauvais } = conflits();
      cases.forEach((c, i) => {
        c.innerHTML = "";
        c.classList.toggle("cc-conflit", mauvais.has(i) || faux.has(i));
        c.classList.toggle("cc-faux", faux.has(i));
        c.classList.toggle("cc-indice", bloquee[i]);
        if (etat[i] === 1) c.append(M.el("span", "cc-croix", "✕"));
        if (etat[i] === 2) {
          const im = M.el("img");
          im.src = emoteDe(carte[i]);
          im.alt = "";
          im.draggable = false;
          c.append(im);
        }
      });
    }
    function verifier() {
      const { emotes, mauvais } = conflits();
      if (emotes.length === N && mauvais.size === 0 && !fini) {
        fini = true;
        el.classList.add("cc-gagne");
        M.son("bonus");
        if (o.onGagne) o.onGagne({ erreurs });
      }
    }
    // Une erreur, c'est :
    //  - en mode « solution stricte » (l'Aventure) : poser une emote là où il n'y en a pas dans la solution ;
    //  - et deux emotes qui se gênent, seulement si o.conflitCompte n'est pas false (sinon elles sont juste en rouge).
    const faux = new Set();
    function changer(i, val) {
      if (fini || fige || bloquee[i]) return;
      etat[i] = val;
      faux.delete(i);
      if (o.onCoup) o.onCoup();
      if (val === 2) {
        const pasLa = o.solutionStricte && !o.solution.includes(i);
        const conflit = o.conflitCompte !== false && conflits().mauvais.has(i);
        if (pasLa || conflit) {
          erreurs++;
          if (pasLa) {
            faux.add(i);
            // l'emote fausse reste un instant en rouge, puis devient une ✕ (on sait maintenant qu'il n'y a rien là)
            setTimeout(() => { if (faux.has(i) && etat[i] === 2 && !fige) { faux.delete(i); etat[i] = 1; dessiner(); } }, 900);
          }
          dessiner();
          if (o.onErreur) o.onErreur(i, pasLa ? "faux" : "conflit");
          return;
        }
      }
      dessiner();
    }
    // ---------- Poser des ✕ et des emotes (comme l'appli Meowdoku) ----------
    // Toucher / clic : une ✕ ; retoucher l'enlève. Glisser le doigt : plein de ✕ (ou on les efface).
    // Double-toucher / double-clic : l'emote (et un double-toucher sur une emote l'enlève).
    // Bonus sur ordinateur : clic droit = emote.
    let dernier = { i: -1, quand: 0, avant: 0 };
    const DOUBLE = 330; // ms entre deux touchers pour faire un double-toucher
    const poserEmote = (i, avant) => {
      changer(i, avant === 2 ? 0 : 2);
      M.son(etat[i] === 2 ? "piece" : "clic");
      verifier();
    };
    p.on(el, "contextmenu", (e) => e.preventDefault());
    p.on(el, "dblclick", (e) => e.preventDefault());
    p.on(el, "pointerdown", (e) => {
      const c = e.target.closest(".cc-case");
      if (!c || fini || fige) return;
      e.preventDefault();
      const i = Number(c.dataset.i);
      if (loupeArmee) { const cb = loupeArmee; loupeArmee = null; el.classList.remove("cc-visee"); cb(loupe(i)); return; }
      if (bloquee[i]) return;
      if (e.button === 2) { poserEmote(i, etat[i]); return; } // clic droit
      const peindre = o.sansCroix ? null : etat[i] === 0 ? 1 : etat[i] === 1 ? 0 : null;
      glisse = { depart: i, bouge: false, peindre };
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
    });
    p.on(el, "pointermove", (e) => {
      if (!glisse || glisse.peindre === null) return;
      const sous = document.elementFromPoint(e.clientX, e.clientY);
      const c = sous && sous.closest(".cc-case");
      if (!c) return;
      const i = Number(c.dataset.i);
      if (i !== glisse.depart && !glisse.bouge) { glisse.bouge = true; changer(glisse.depart, glisse.peindre); }
      const avant = glisse.peindre === 1 ? 0 : 1;
      if (glisse.bouge && etat[i] === avant && !bloquee[i]) changer(i, glisse.peindre);
    });
    p.on(window, "pointerup", () => {
      if (!glisse) return;
      const i = glisse.depart, maintenant = performance.now();
      if (!glisse.bouge) {
        if (dernier.i === i && maintenant - dernier.quand < DOUBLE) {
          // double-toucher : l'emote (on repart de l'état d'avant le premier toucher)
          poserEmote(i, dernier.avant);
          dernier = { i: -1, quand: 0, avant: 0 };
        } else {
          dernier = { i, quand: maintenant, avant: etat[i] };
          if (o.sansCroix) poserEmote(i, etat[i]);
          else { changer(i, etat[i] === 0 ? 1 : 0); M.son("clic"); }
        }
      } else dernier = { i: -1, quand: 0, avant: 0 };
      glisse = null;
      verifier();
    });
    conteneur.append(M.el("div", "cc-mode-aide", o.sansCroix
      ? "Sans croix : toucher pose ou enlève une emote"
      : "Toucher : ✕ (retoucher l'enlève) · glisser : plein de ✕ · double-toucher : emote"));
    // 💡 Indice : pose une bonne emote (et enlève celles qui la gênent)
    function indice() {
      const manquantes = o.solution.filter((i) => etat[i] !== 2);
      if (!manquantes.length) return false;
      const i = manquantes[Math.floor(Math.random() * manquantes.length)];
      etat[i] = 2; bloquee[i] = true;
      const { mauvais } = conflits();
      mauvais.forEach((j) => { if (j !== i && !bloquee[j]) etat[j] = 0; });
      dessiner(); verifier();
      return true;
    }
    // 🔍 Loupe : dans la zone touchée, il ne reste que 2 cases possibles (dont la bonne)
    function loupe(i) {
      const r = carte[i], bonne = o.solution.find((j) => carte[j] === r);
      if (etat[bonne] === 2) return false;
      const autres = cases.map((c, j) => j).filter((j) => carte[j] === r && j !== bonne);
      if (!autres.length) return false;
      const libres = autres.filter((j) => etat[j] === 0);
      const leurre = (libres.length ? libres : autres)[Math.floor(Math.random() * (libres.length || autres.length))];
      autres.forEach((j) => { if (j !== leurre && !bloquee[j]) etat[j] = 1; });
      dessiner();
      cases.filter((c, j) => carte[j] === r).forEach((c) => { c.classList.remove("cc-loupe"); void c.offsetWidth; c.classList.add("cc-loupe"); });
      return true;
    }
    dessiner();
    return {
      el,
      erreurs: () => erreurs,
      fini: () => fini,
      figer(v) { fige = v; },
      retirer(i) { etat[i] = 0; faux.delete(i); dessiner(); },
      indice,
      armerLoupe(cb) { loupeArmee = cb; el.classList.add("cc-visee"); },
      desarmerLoupe() { loupeArmee = null; el.classList.remove("cc-visee"); }
    };
  }

  // 🔄 Tourner / retourner une grille (8 façons) : même difficulté, mais impossible à apprendre par cœur
  function symetrie(N, carte, solution, s) {
    const f = (i) => {
      let l = Math.floor(i / N), c = i % N;
      if (s & 4) [l, c] = [c, l];          // transposer
      if (s & 1) c = N - 1 - c;            // miroir gauche-droite
      if (s & 2) l = N - 1 - l;            // miroir haut-bas
      return l * N + c;
    };
    const c2 = new Array(N * N);
    carte.forEach((r, i) => (c2[f(i)] = r));
    return { carte: c2, solution: solution.map(f) };
  }

  return { hasard, generer, noter, grille, symetrie, COULEURS, EMOTES };
})();

JEUX.push({
  id: "chacun",
  nom: "Chacun chez soi",
  emoji: "🏠",
  image: "img/emotes/hugdog.png",
  desc: "Place une emote par ligne, une par colonne et une par zone de couleur… et deux emotes ne se touchent jamais, même en diagonale ! Deux façons de jouer : l'Aventure (200 niveaux sur une carte) ou le défi chrono, où le plus rapide gagne.",
  commandes: "Toucher : ✕ (retoucher l'enlève) · glisser le doigt : plein de ✕ · double-toucher ou double-clic : emote",
  // une seule tuile : l'Aventure est un mode de ce jeu
  modes: [{ jeu: "aventure", nom: "🗺️ L'Aventure", detail: "200 niveaux · boss · étoiles · jokers" }],
  titreVariantes: "⏱ Ou le défi chrono, choisis ta taille :",
  pause: false,
  sens: "asc",
  format: (s) => String(s).replace(".", ",") + " s",
  variantes: [
    { id: "chacun6", nom: "Petit", detail: "6 × 6", n: 6 },
    { id: "chacun7", nom: "Moyen", detail: "7 × 7", n: 7 },
    { id: "chacun8", nom: "Difficile", detail: "8 × 8", n: 8, principale: true },
    { id: "chacun9", nom: "Géant", detail: "9 × 9", n: 9 }
  ],
  lancer(zone, fin, variante) {
    const M = Moteur, p = M.partie(fin), K = window.ChacunCore;
    const v = variante || this.variantes[0], N = v.n;
    const g = K.generer(N);
    const boite = M.el("div", "jeu-dom chacun");
    const info = M.el("div", "jeu-info cc-info-fixe", "⏱ 0,0 s");
    boite.append(info);
    zone.appendChild(boite);
    let debut = null;
    const grille = K.grille(boite, {
      p, N, carte: g.carte, solution: g.solution,
      onCoup() { if (debut === null) debut = performance.now(); },
      onGagne() {
        const t = Math.round((performance.now() - debut) / 100) / 10;
        info.textContent = "🎉 Bravo ! " + String(t).replace(".", ",") + " s";
        p.terminer(t);
      }
    });
    boite.append(M.el("div", "cc-aide", "1 emote par ligne · par colonne · par couleur · jamais collées"));
    p.boucle(() => {
      if (debut === null || grille.fini()) return;
      info.textContent = "⏱ " + ((performance.now() - debut) / 1000).toFixed(1).replace(".", ",") + " s · " + v.nom + " " + v.detail;
    });
    return p.arreter;
  }
});
