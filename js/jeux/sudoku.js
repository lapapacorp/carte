// 🔢 PAPA-DOKU (sudoku) : une campagne de niveaux de plus en plus difficiles
// Chaque grille est fabriquée au hasard et n'a qu'UNE seule solution.
// Plus on monte, moins il y a de chiffres de départ. 3 erreurs = on recommence le niveau.
// Le classement retient le plus haut niveau réussi.
JEUX.push({
  id: "sudoku",
  nom: "Papa-doku",
  emoji: "🔢",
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
    function remplir(g) {
      const i = g.indexOf(0);
      if (i < 0) return true;
      for (const v of M.melanger(possibles(g, i))) {
        g[i] = v;
        if (remplir(g)) return true;
      }
      g[i] = 0;
      return false;
    }
    function fabriquer(n) {
      const solution = new Array(81).fill(0);
      remplir(solution);
      const grille = solution.slice();
      let restants = 81;
      const cible = indices(n);
      for (const i of M.melanger([...Array(81).keys()])) {
        if (restants <= cible) break;
        const garde = grille[i];
        grille[i] = 0;
        if (compter(grille.slice(), 2) !== 1) grille[i] = garde; // sinon il y aurait plusieurs solutions
        else restants--;
      }
      return { solution, depart: grille };
    }

    // ---------- L'interface ----------
    const boite = M.el("div", "jeu-dom sudoku");
    const info = M.el("div", "jeu-info sdk-info");
    const plateau = M.el("div", "sdk-plateau");
    const outils = M.el("div", "sdk-outils");
    const pave = M.el("div", "sdk-pave");
    boite.append(info, plateau, outils, pave);
    zone.appendChild(boite);

    const niveau = progres.niveau;
    // À partir du palier « Difficile », les erreurs ne s'affichent plus : on paie pour les voir
    const cache = indices(niveau) <= 30, PRIX_VERIF = 20;
    const revelees = new Set();
    let flash = null, pleineFausse = false;
    // Pour les hauts niveaux, on fabrique plusieurs grilles et on garde la plus dépouillée
    let grilleChoisie = fabriquer(niveau);
    for (let essai = 0; essai < (indices(niveau) <= 26 ? 6 : 0); essai++) {
      const autre = fabriquer(niveau);
      if (autre.depart.filter((x) => x).length < grilleChoisie.depart.filter((x) => x).length) grilleChoisie = autre;
    }
    const { solution, depart } = grilleChoisie;
    const valeurs = depart.slice();
    const notes = Array.from({ length: 81 }, () => new Set());
    let selection = depart.indexOf(0), modeNotes = false, erreurs = 0, temps = 0, fini = false;
    const historique = [];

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
    }
    function effacer() {
      if (fini || selection < 0 || depart[selection]) return;
      if (!cache && valeurs[selection] === solution[selection]) return;
      memoriser();
      revelees.delete(selection);
      valeurs[selection] = 0;
      notes[selection].clear();
      dessiner();
    }
    function annuler() {
      if (fini || !historique.length) return;
      const h = historique.pop();
      h.v.forEach((x, i) => (valeurs[i] = x));
      h.n.forEach((x, i) => (notes[i] = x));
      M.son("clic");
      dessiner();
    }
    function verifierVictoire() {
      pleineFausse = cache && valeurs.every((v) => v) && valeurs.some((v, i) => v !== solution[i]);
      if (valeurs.some((v, i) => v !== solution[i])) return;
      fini = true;
      const gain = 5 + Math.floor(niveau / 3) + (cache ? 10 : 0);
      const gainEnCours = window.Bourse ? Bourse.gagner(gain) : Promise.resolve(null);
      progres.meilleur = Math.max(progres.meilleur, niveau);
      progres.niveau = niveau + 1;
      sauver();
      M.son("bonus");
      boite.classList.add("sdk-gagne");
      info.textContent = "🎉 Niveau " + niveau + " réussi en " + chrono() + " ! Le niveau " + (niveau + 1) + " est débloqué. 🪙 ";
      const solde = M.el("strong", "bourse-solde", "…"); info.append(solde);
      gainEnCours.then((d) => { const total = d && typeof d.pieces === "number" ? d.pieces : null; if (total === null) solde.textContent = "+" + gain; M.feter({ grand: !!cache, pieces: gain, de: total === null ? undefined : total - gain, cible: total === null ? null : solde }); }).catch(() => M.feter({ pieces: gain }));
      p.plusTard(() => p.terminer(progres.meilleur), 3600);
    }
    function perdu() {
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
    p.boucle((dt) => {
      if (fini) return;
      temps += dt;
      if (Math.floor(temps) !== dernierAffichage) { dernierAffichage = Math.floor(temps); dessiner(); }
    });
    dessiner();
    return p.arreter;
  }
});
