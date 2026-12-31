// 🔢 PAPA-DOKU (sudoku) : une campagne de niveaux de plus en plus difficiles
// Chaque grille est fabriquée au hasard et n'a qu'UNE seule solution.
// Plus on monte, moins il y a de chiffres de départ. 3 erreurs = on recommence le niveau.
// Le classement retient le plus haut niveau réussi.
JEUX.push({
  id: "sudoku",
  nom: "Papa-doku",
  emoji: "🔢",
  image: "img/sprites/grille-sudoku.webp",
  desc: "Une campagne de grilles de plus en plus dures : de l'échauffement jusqu'au diabolique. Chaque niveau réussi débloque le suivant et rapporte des pièces 🪙. Jusqu'au palier Moyen, 3 erreurs et il faut recommencer. À partir du palier Difficile, tes erreurs sont cachées : paie quelques pièces pour savoir où tu t'es trompé !",
  commandes: "Touche une case puis un chiffre · ✏️ pour les petites notes · aussi au clavier (1-9, flèches, Effacer)",
  sens: "desc",
  format: (s) => "niveau " + s,
  lancer(zone, fin) {
    const M = Moteur, p = M.partie(fin);
    const CLE = "carte-sudoku";
    let progres = { niveau: 1, meilleur: 0 };
    try { progres = Object.assign(progres, JSON.parse(localStorage.getItem(CLE)) || {}); } catch (e) {}
    const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify(progres)); } catch (e) {} };

    // ---------- Difficulté selon le niveau ----------
    const indices = (n) => Math.max(22, 44 - Math.floor((n - 1) * 0.6)); // chiffres donnés au départ
    function palier(n) {
      const k = indices(n);
      if (k >= 40) return { nom: "Échauffement", coul: "#A9D6F5" };
      if (k >= 36) return { nom: "Facile", coul: "#6bff9e" };
      if (k >= 31) return { nom: "Moyen", coul: "#FFD966" };
      if (k >= 27) return { nom: "Difficile", coul: "#ff9f5a" };
      if (k >= 24) return { nom: "Expert", coul: "#ff6b6b" };
      return { nom: "Diabolique", coul: "#9B7BFF" };
    }

    // ---------- Fabrication d'une grille (solution unique) ----------
    const LIGNE = (i) => Math.floor(i / 9), COL = (i) => i % 9, BLOC = (i) => Math.floor(LIGNE(i) / 3) * 3 + Math.floor(COL(i) / 3);
    function possibles(g, i) {
      let pris = 0;
      const l = LIGNE(i), c = COL(i), b = BLOC(i);
      for (let j = 0; j < 81; j++) {
        if (g[j] && (LIGNE(j) === l || COL(j) === c || BLOC(j) === b)) pris |= 1 << g[j];
      }
      const r = [];
      for (let v = 1; v <= 9; v++) if (!(pris & (1 << v))) r.push(v);
      return r;
    }
    // Compte les solutions (s'arrête à "limite") ; choisit toujours la case la plus contrainte
    function compter(g, limite) {
      let meilleure = -1, choix = null;
      for (let i = 0; i < 81; i++) {
        if (g[i]) continue;
        const ps = possibles(g, i);
        if (!ps.length) return 0;
        if (!choix || ps.length < choix.length) { meilleure = i; choix = ps; if (ps.length === 1) break; }
      }
      if (meilleure < 0) return 1;
      let total = 0;
      for (const v of choix) {
        g[meilleure] = v;
        total += compter(g, limite - total);
        if (total >= limite) break;
      }
      g[meilleure] = 0;
      return total;
    }
    // 🎲 chaque niveau a SA grille, la même pour tout le monde (tirée d'une « graine »).
    // Les graines des niveaux 1 à 80 ont été choisies pour que la difficulté monte régulièrement
    // (grilles notées selon les techniques nécessaires, puis rangées de la plus facile à la plus dure).
    const GRAINES = [1016,2025,3034,4043,5052,6061,7070,9088,8079,10097,12115,11106,13124,14133,15142,16151,17160,19178,18169,25232,21196,20187,24223,27250,23214,22205,32295,62565,28259,33304,72655,26241,37340,55502,54493,30277,67610,53484,43394,68619,46421,52475,76691,48439,74673,45412,58529,42385,39358,36331,65592,38349,66601,41376,49448,78709,56511,57520,61556,50457,79718,70637,47430,71646,40367,29268,31286,59538,64583,80727,34313,51466,69628,44403,60547,73664,63574,35322,75682,77700];
    const hasardGraine = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
    const melangerR = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    function remplir(g, r) {
      const i = g.indexOf(0);
      if (i < 0) return true;
      for (const v of melangerR(possibles(g, i), r)) {
        g[i] = v;
        if (remplir(g, r)) return true;
      }
      g[i] = 0;
      return false;
    }
    function fabriquer(n) {
      const r = GRAINES[n - 1] ? hasardGraine(GRAINES[n - 1]) : Math.random;
      const solution = new Array(81).fill(0);
      remplir(solution, r);
      const grille = solution.slice();
      let restants = 81;
      const cible = indices(n);
      for (const i of melangerR([...Array(81).keys()], r)) {
        if (restants <= cible) break;
        const garde = grille[i];
        grille[i] = 0;
        if (compter(grille.slice(), 2) !== 1) grille[i] = garde; // sinon il y aurait plusieurs solutions
        else restants--;
      }
      return { solution, depart: grille };
    }

    // ---------- 🏔️ La montagne : choisir son niveau ----------
    const CH = window.CHEMIN_MONTAGNE || null, SUR_CARTE = CH ? CH.niveaux.length : 0;
    let garderCourant = null;
    function montagne() {
      const ecran = M.el("div", "jeu-dom sdk-montagne");
      const carte = M.el("div", "sdk-carte"), plan = M.el("div", "sdk-plan");
      carte.append(plan);
      const titre = M.el("div", "sdk-mt-titre", "🏔️ Le Mont Papa-doku · niveau " + progres.niveau + " débloqué");
      let enCours = null;
      try { enCours = (JSON.parse(localStorage.getItem("carte-sudoku-encours")) || {}).niveau; } catch (e) {}
      const choisir = (n) => { M.son("clic"); ecran.remove(); garderCourant = jouer(n); };
      CH.niveaux.forEach(([x, y], i) => {
        const n = i + 1, ouvert = n <= progres.niveau, fait = n <= progres.meilleur, pl = palier(n);
        const b = M.el("button", "sdk-pastille" + (ouvert ? "" : " verrou") + (fait ? " fait" : "") + (n === progres.niveau ? " actuel" : ""), ouvert ? String(n) : "🔒");
        b.type = "button"; b.style.left = x + "%"; b.style.top = y + "%"; b.style.setProperty("--c", pl.coul);
        b.title = "Niveau " + n + " · " + pl.nom;
        if (enCours === n) b.append(M.el("i", "sdk-encours", "💾"));
        if (ouvert) p.on(b, "click", () => choisir(n));
        plan.append(b);
      });
      // au-delà du sommet : la suite de la campagne, toujours plus dure
      if (progres.niveau > SUR_CARTE) {
        const b = M.el("button", "sdk-pastille sommet actuel", "⛰️ " + progres.niveau);
        b.type = "button"; b.style.left = CH.sommet[0] + "%"; b.style.top = CH.sommet[1] + "%"; b.style.setProperty("--c", palier(progres.niveau).coul);
        b.title = "Au-delà du sommet : niveau " + progres.niveau;
        p.on(b, "click", () => choisir(progres.niveau));
        plan.append(b);
      }
      const reprendre = M.el("button", "bouton-principal sdk-continuer", "▶ Continuer : niveau " + progres.niveau);
      reprendre.type = "button"; p.on(reprendre, "click", () => choisir(progres.niveau));
      ecran.append(titre, carte, reprendre);
      zone.appendChild(ecran);
      // on fait défiler la montagne jusqu'au niveau actuel
      requestAnimationFrame(() => { const a = plan.querySelector(".actuel"); if (a) carte.scrollTop = a.offsetTop - carte.clientHeight / 2; else carte.scrollTop = carte.scrollHeight; });
    }

    function jouer(niveau) {
      // ---------- L'interface ----------
      const boite = M.el("div", "jeu-dom sudoku");
      const info = M.el("div", "jeu-info sdk-info");
      const plateau = M.el("div", "sdk-plateau");
      const outils = M.el("div", "sdk-outils");
      const pave = M.el("div", "sdk-pave");
      boite.append(info, plateau, outils, pave);
      zone.appendChild(boite);

      // À partir du palier « Difficile », les erreurs ne s'affichent plus : on paie pour les voir
      const cache = indices(niveau) <= 30, PRIX_VERIF = 20;
      const revelees = new Set();
      let flash = null, pleineFausse = false;
      // Pour les hauts niveaux, on fabrique plusieurs grilles et on garde la plus dépouillée
      // 💾 une grille commencée est gardée : en revenant, on la reprend telle quelle (chiffres, notes, erreurs, chrono)
      const CLE_EC = "carte-sudoku-encours";
      let reprise = null;
      try { reprise = JSON.parse(localStorage.getItem(CLE_EC)); } catch (e) {}
      if (!reprise || reprise.niveau !== niveau || !Array.isArray(reprise.depart) || reprise.depart.length !== 81) reprise = null;
      let grilleChoisie = reprise ? { solution: reprise.solution, depart: reprise.depart } : fabriquer(niveau);
      for (let essai = 0; essai < (!reprise && !GRAINES[niveau - 1] && indices(niveau) <= 26 ? 6 : 0); essai++) {
        const autre = fabriquer(niveau);
        if (autre.depart.filter((x) => x).length < grilleChoisie.depart.filter((x) => x).length) grilleChoisie = autre;
      }
      const { solution, depart } = grilleChoisie;
      const valeurs = depart.slice();
      const notes = Array.from({ length: 81 }, () => new Set());
      let selection = depart.indexOf(0), modeNotes = false, erreurs = 0, temps = 0, fini = false;
      const historique = [];
      if (reprise) {
        reprise.valeurs.forEach((v, i) => (valeurs[i] = v));
        reprise.notes.forEach((n, i) => (notes[i] = new Set(n)));
        erreurs = reprise.erreurs || 0; temps = reprise.temps || 0;
      }
      function garder() {
        if (fini) return;
        try { localStorage.setItem(CLE_EC, JSON.stringify({ niveau, solution, depart, valeurs, notes: notes.map((n) => [...n]), erreurs, temps })); } catch (e) {}
      }
      const oublier = () => { try { localStorage.removeItem(CLE_EC); } catch (e) {} };
      p.on(window, "pagehide", garder);
      p.on(document, "visibilitychange", () => { if (document.hidden) garder(); });

      const cases = [...Array(81).keys()].map((i) => {
        const c = M.el("button", "sdk-case");
        c.type = "button";
        if (COL(i) % 3 === 2 && COL(i) < 8) c.classList.add("bord-d");
        if (LIGNE(i) % 3 === 2 && LIGNE(i) < 8) c.classList.add("bord-b");
        p.on(c, "pointerdown", (e) => { e.preventDefault(); selection = i; dessiner(); });
        plateau.append(c);
        return c;
      });
      const boutonsChiffres = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((v) => {
        const b = M.el("button", "sdk-chiffre");
        b.type = "button";
        b.innerHTML = "<span>" + v + "</span><small></small>";
        p.on(b, "pointerdown", (e) => { e.preventDefault(); poser(v); });
        pave.append(b);
        return b;
      });
      function outil(txt, action) {
        const b = M.el("button", "sdk-outil", txt);
        b.type = "button";
        p.on(b, "pointerdown", (e) => { e.preventDefault(); action(); });
        outils.append(b);
        return b;
      }
      const bNotes = outil("✏️ Notes", () => { modeNotes = !modeNotes; M.son("clic"); dessiner(); });
      outil("⌫ Effacer", () => effacer());
      outil("↶ Annuler", () => annuler());
      // 🔍 Vérifier (mode caché) : montre en rouge les chiffres faux, contre quelques pièces
      if (cache) {
        const bVerif = outil("🔍 Vérifier · " + PRIX_VERIF + " 🪙", async () => {
          if (fini || bVerif.disabled) return;
          bVerif.disabled = true;
          const ok = window.Bourse ? await Bourse.depenser(PRIX_VERIF) : false;
          bVerif.disabled = false;
          if (!ok) {
            const solde = window.Bourse ? await Bourse.solde() : 0;
            flash = { txt: "Pas assez de pièces : il en faut " + PRIX_VERIF + " (tu en as " + solde + " 🪙). Gagne-en dans les autres jeux !", fin: temps + 4 };
            M.son("aie");
          } else {
            revelees.clear();
            valeurs.forEach((v, i) => { if (v && !depart[i] && v !== solution[i]) revelees.add(i); });
            flash = { txt: revelees.size ? "❌ " + revelees.size + " erreur" + (revelees.size > 1 ? "s" : "") + " en rouge · il te reste " + ok.pieces + " 🪙" : "✅ Aucune erreur pour l'instant ! · il te reste " + ok.pieces + " 🪙", fin: temps + 4 };
            M.son(revelees.size ? "aie" : "bonus");
          }
          dessiner();
        });
        bVerif.classList.add("sdk-verif");
      }

      function memoriser() { historique.push({ v: valeurs.slice(), n: notes.map((s) => new Set(s)) }); if (historique.length > 200) historique.shift(); }
      function poser(v) {
        if (fini || selection < 0 || depart[selection]) return;
        if (!cache && valeurs[selection] && valeurs[selection] === solution[selection]) return; // déjà juste
        memoriser();
        if (modeNotes) {
          const n = notes[selection];
          n.has(v) ? n.delete(v) : n.add(v);
          M.son("clic");
          dessiner();
          garder();
          return;
        }
        valeurs[selection] = v;
        notes[selection].clear();
        revelees.delete(selection);
        if (cache) {
          // mode caché : on ne dit rien, le chiffre efface quand même les notes autour
          M.son("clic");
          for (let j = 0; j < 81; j++) {
            if (j !== selection && (LIGNE(j) === LIGNE(selection) || COL(j) === COL(selection) || BLOC(j) === BLOC(selection))) notes[j].delete(v);
          }
          verifierVictoire();
        } else if (v === solution[selection]) {
          M.son("piece");
          // le chiffre posé efface les notes devenues impossibles autour
          for (let j = 0; j < 81; j++) {
            if (LIGNE(j) === LIGNE(selection) || COL(j) === COL(selection) || BLOC(j) === BLOC(selection)) notes[j].delete(v);
          }
          verifierVictoire();
        } else {
          erreurs++;
          M.son("aie");
          cases[selection].classList.remove("sdk-secousse"); void cases[selection].offsetWidth; cases[selection].classList.add("sdk-secousse");
          if (erreurs >= 3) perdu();
        }
        dessiner();
        garder();
      }
      function effacer() {
        if (fini || selection < 0 || depart[selection]) return;
        if (!cache && valeurs[selection] === solution[selection]) return;
        memoriser();
        revelees.delete(selection);
        valeurs[selection] = 0;
        notes[selection].clear();
        dessiner();
        garder();
      }
      function annuler() {
        if (fini || !historique.length) return;
        const h = historique.pop();
        h.v.forEach((x, i) => (valeurs[i] = x));
        h.n.forEach((x, i) => (notes[i] = x));
        M.son("clic");
        dessiner();
        garder();
      }
      function verifierVictoire() {
        pleineFausse = cache && valeurs.every((v) => v) && valeurs.some((v, i) => v !== solution[i]);
        if (valeurs.some((v, i) => v !== solution[i])) return;
        oublier();
        fini = true;
        const gain = 5 + Math.floor(niveau / 3) + (cache ? 10 : 0);
        const gainEnCours = window.Bourse ? Bourse.gagner(gain) : Promise.resolve(null);
        progres.meilleur = Math.max(progres.meilleur, niveau);
        progres.niveau = Math.max(progres.niveau, niveau + 1);
        sauver();
        M.son("bonus");
        boite.classList.add("sdk-gagne");
        info.textContent = "🎉 Niveau " + niveau + " réussi en " + chrono() + " ! " + (niveau + 1 >= progres.niveau ? "Le niveau " + (niveau + 1) + " est débloqué. " : "") + "🪙 ";
        const solde = M.el("strong", "bourse-solde", "…"); info.append(solde);
        gainEnCours.then((d) => { const total = d && typeof d.pieces === "number" ? d.pieces : null; if (total === null) solde.textContent = "+" + gain; M.feter({ grand: !!cache, pieces: gain, de: total === null ? undefined : total - gain, cible: total === null ? null : solde }); }).catch(() => M.feter({ pieces: gain }));
        p.plusTard(() => p.terminer(progres.meilleur), 3600);
      }
      function perdu() {
        oublier();
        fini = true;
        info.textContent = "💥 3 erreurs… Le niveau " + niveau + " t'attend pour une revanche !";
        p.plusTard(() => p.terminer(progres.meilleur), 1600);
      }
      const chrono = () => Math.floor(temps / 60) + ":" + String(Math.floor(temps % 60)).padStart(2, "0");

      function dessiner() {
        const sel = selection >= 0 ? valeurs[selection] : 0;
        cases.forEach((c, i) => {
          const v = valeurs[i];
          c.className = c.className.replace(/ ?(sdk-sel|sdk-zone|sdk-meme|sdk-donne|sdk-faux|sdk-juste)/g, "");
          if (depart[i]) c.classList.add("sdk-donne");
          else if (v && v !== solution[i] && (!cache || revelees.has(i))) c.classList.add("sdk-faux");
          else if (v) c.classList.add("sdk-juste");
          if (selection >= 0 && i !== selection && (LIGNE(i) === LIGNE(selection) || COL(i) === COL(selection) || BLOC(i) === BLOC(selection))) c.classList.add("sdk-zone");
          if (sel && v === sel && i !== selection) c.classList.add("sdk-meme");
          if (i === selection) c.classList.add("sdk-sel");
          if (v) c.textContent = v;
          else {
            c.innerHTML = "";
            if (notes[i].size) {
              const g = M.el("span", "sdk-notes");
              for (let k = 1; k <= 9; k++) g.append(M.el("i", null, notes[i].has(k) ? String(k) : ""));
              c.append(g);
            }
          }
        });
        // combien il en reste à placer pour chaque chiffre
        boutonsChiffres.forEach((b, k) => {
          // en mode caché, on compte tous les chiffres posés (sinon le compteur trahirait les erreurs)
          const reste = Math.max(0, 9 - valeurs.filter((v, i) => v === k + 1 && (cache || v === solution[i])).length);
          b.querySelector("small").textContent = reste ? reste : "";
          b.disabled = reste === 0 && !modeNotes;
          b.classList.toggle("sdk-mode-notes", modeNotes);
        });
        bNotes.classList.toggle("actif", modeNotes);
        if (!fini) {
          const pl = palier(niveau);
          info.innerHTML = "";
          const etiquette = M.el("span", "sdk-palier", pl.nom);
          etiquette.style.background = pl.coul;
          info.append(M.el("span", null, "Niveau " + niveau + " "), etiquette,
            M.el("span", null, (cache ? "  🙈 erreurs cachées" : "  ❤️".repeat(3 - erreurs) + "🖤".repeat(erreurs)) + "  ⏱ " + chrono()));
          if (flash && flash.fin > temps) info.append(M.el("div", "sdk-flash", flash.txt));
          else if (pleineFausse) info.append(M.el("div", "sdk-flash", "La grille est pleine… mais il reste des erreurs ! 🔍"));
        }
      }

      // Clavier (ordinateur)
      p.on(window, "keydown", (e) => {
        if (fini) return;
        if (/^[1-9]$/.test(e.key)) { e.preventDefault(); poser(Number(e.key)); }
        else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") { e.preventDefault(); effacer(); }
        else if (e.key === "n" || e.key === "N") { modeNotes = !modeNotes; dessiner(); }
        else if (e.key.startsWith("Arrow")) {
          e.preventDefault();
          const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9 }[e.key];
          selection = Math.max(0, Math.min(80, (selection < 0 ? 0 : selection) + d));
          dessiner();
        } else if ((e.key === "z" || e.key === "Z") && (e.ctrlKey || e.metaKey)) { e.preventDefault(); annuler(); }
      });

      let dernierAffichage = -1;
      p.boucle((dt, reel) => {
        if (fini) return;
        temps += reel; // ⏱ vraie horloge
        if (Math.floor(temps) !== dernierAffichage) { dernierAffichage = Math.floor(temps); dessiner(); if (dernierAffichage % 5 === 0) garder(); }
      }, { horloge: true });
      if (reprise) flash = { txt: "📂 Grille reprise là où tu l'avais laissée !", fin: temps + 4 };
      dessiner();
      return garder;
    }
    if (CH) montagne(); else garderCourant = jouer(progres.niveau);
    return () => { if (garderCourant) garderCourant(); p.arreter(); };
  }
});
