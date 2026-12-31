// 🗺️ CHACUN CHEZ SOI : L'AVENTURE
// 200 niveaux sur 10 mondes, toujours les mêmes grilles pour tout le monde (une graine par niveau).
// Boss tous les 10 niveaux, étoiles, jokers, coffres, pions à collectionner, titres.
// Les pièces sont communes à tous les jeux (même sauvegarde que Papapêche).
JEUX.push({
  id: "aventure",
  nom: "Chacun chez soi : l'Aventure",
  emoji: "🗺️",
  image: "img/emotes/crown.png",
  desc: "200 grilles de plus en plus rusées sur une carte, 10 mondes, des boss, des étoiles, des jokers… et des pièces 🪙 à gagner !",
  commandes: "Touche un niveau sur la carte · dans la grille : toucher = ✕ (retoucher l'enlève), glisser = plein de ✕, double-toucher = emote",
  cache: true, // pas de tuile à elle : on y entre par « Chacun chez soi »
  pause: false,
  sens: "desc",
  // score = niveau atteint × 1000 + total d'étoiles
  format: (s) => "Niv. " + Math.floor(s / 1000) + " · " + (s % 1000) + " ⭐",
  // le titre affiché au classement selon le nombre de mondes terminés
  titres: ["", "Promeneur des neiges", "Apprenti lutin", "Briseur de glace", "Chef d'atelier", "Chercheur de cristaux", "Roi de la fête foraine", "Plongeur des abysses", "Oiseau de nuit", "Châtelain de Papa", "Roi du chacun-chez-soi"],
  lancer(zone, fin) {
    const M = Moteur, K = window.ChacunCore, p = M.partie(fin);

    // ===================== LES MONDES =====================
    const MONDES = [
      { nom: "La forêt enneigée", gardien: "hugdog", titre: "Promeneur des neiges", deco: ["🌲", "❄️", "🌲", "⛄", "🦌", "🌲"], fond: ["#244a6b", "#3d6e8f"], tailles: [5, 6], tech: [1, 2] },
      { nom: "Le village de Noël", gardien: "party", titre: "Apprenti lutin", deco: ["🏠", "🎄", "🕯️", "🍪", "🔔", "🎁"], fond: ["#5a2a3a", "#8a3d4f"], tailles: [6, 6], tech: [2, 3] },
      { nom: "La banquise", gardien: "shocked", titre: "Briseur de glace", deco: ["🧊", "🐧", "🐻‍❄️", "❄️", "🦭", "🧊"], fond: ["#2a5a7a", "#6fa3c4"], tailles: [6, 7], tech: [2, 3] },
      { nom: "L'atelier des lutins", gardien: "prof", titre: "Chef d'atelier", deco: ["🔨", "🧸", "🪀", "🎁", "🪚", "🚂"], fond: ["#4a3a22", "#7a5f36"], tailles: [7, 7], tech: [3, 4] },
      { nom: "La grotte de cristal", gardien: "bigbrain", titre: "Chercheur de cristaux", deco: ["💎", "🦇", "🔮", "💎", "🕯️", "🪨"], fond: ["#2a1f4a", "#4a3a7a"], tailles: [7, 8], tech: [3, 4] },
      { nom: "La fête foraine", gardien: "money", titre: "Roi de la fête foraine", deco: ["🎡", "🎠", "🍭", "🎪", "🎈", "🍿"], fond: ["#5a2a5a", "#8a4a7a"], tailles: [8, 8], tech: [3, 4] },
      { nom: "Les fonds marins", gardien: "kiss", titre: "Plongeur des abysses", deco: ["🐠", "🐙", "🪸", "🐚", "🐡", "🫧"], fond: ["#0f3c5a", "#1f6a8a"], tailles: [8, 8], tech: [4, 5] },
      { nom: "La ville la nuit", gardien: "yo", titre: "Oiseau de nuit", deco: ["🏙️", "🌙", "🚕", "💡", "🦉", "🌃"], fond: ["#141c33", "#2a3557"], tailles: [8, 9], tech: [4, 5] },
      { nom: "Le château de Papa", gardien: "crown", titre: "Châtelain de Papa", carte: 10, deco: ["🏰", "👑", "🛡️", "⚔️", "🐉", "🏰"], fond: ["#3a2a12", "#7a5a22"], tailles: [9, 9], tech: [4, 5] },
      { nom: "L'univers", gardien: "stonks", titre: "Roi du chacun-chez-soi", carte: 9, deco: ["🪐", "🚀", "⭐", "☄️", "🛸", "🌙"], fond: ["#0b0b24", "#24245a"], tailles: [9, 9], tech: [4, 5] }
    ];
    const DEFIS = ["chrono", "nuit", "sanscroix"]; // la règle surprise des grands boss
    const NOM_DEFI = {
      chrono: "⏳ Compte à rebours : finis avant la fin du temps !",
      nuit: "🌙 Nuit noire : les couleurs ont disparu, seules les frontières restent.",
      sanscroix: "🚫 Sans croix : impossible de poser des ✕, tout se joue dans ta tête.",
      final: "🌙⏳🚫 Nuit noire, compte à rebours ET sans croix. Le boss ultime… bonne chance !"
    };
    const TOTAL = 200;

    // ===================== LA FICHE D'UN NIVEAU =====================
    function fiche(n) {
      const w = Math.ceil(n / 20) - 1, k = n - w * 20, m = MONDES[w];
      const mini = k === 10, grand = k === 20;
      let N = k <= 10 ? m.tailles[0] : m.tailles[1];
      if (w === 0 && k <= 8) N = 5;
      if (mini || grand) N = Math.min(grand && w >= 8 ? 10 : 9, (grand ? m.tailles[1] : m.tailles[0]) + 1);
      let tech = m.tech.slice();
      if (w === 0 && k <= 3) tech = [1, 1];
      if (mini || grand) tech = [m.tech[1], grand ? Math.min(5, m.tech[1] + 1) : m.tech[1]];
      let defi = null;
      if (grand) defi = n === TOTAL ? "final" : DEFIS[w % 3];
      return { n, w, k, m, N, tech, boss: mini ? "mini" : grand ? "grand" : null, defi };
    }
    const memo = {};
    // 📈 dans chaque moitié de monde, les niveaux (hors boss) sont rangés du plus facile au plus dur,
    // d'après la difficulté MESURÉE de leur grille : plus de « niveau 5 » plus dur que le 7 !
    const ordres = {};
    const durete = (r) => r.niveau * 100 + (r.dures || 0) * 8 + (r.etapes || 0) * 0.3;
    function emplacement(n) {
      const f = fiche(n);
      if (f.boss) return n;
      const deb = f.k < 10 ? 1 : 11, fin = f.k < 10 ? 9 : 19, cle = f.w + ":" + deb;
      if (!ordres[cle]) {
        const ns = []; for (let k = deb; k <= fin; k++) ns.push(f.w * 20 + k);
        const tri = ns.map((m) => { const G = brouillon(m); return { m, N: G.fiche.N, s: durete(G.r) }; }).sort((a, b) => a.N - b.N || a.s - b.s);
        ordres[cle] = {}; ns.forEach((m, i) => { ordres[cle][m] = tri[i].m; });
      }
      return ordres[cle][n];
    }
    const servis = {};
    function grilleDu(n) {
      if (servis[n]) return servis[n];
      const B = brouillon(emplacement(n)), f = fiche(n);
      servis[n] = Object.assign({}, B, { fiche: Object.assign({}, B.fiche, { n, k: f.k }) });
      return servis[n];
    }
    function brouillon(n) {
      if (memo[n]) return memo[n];
      const f = fiche(n);
      const essais = f.N >= 10 ? 5 : f.N >= 9 ? 25 : f.N <= 6 ? 600 : 150; // les petites grilles se fabriquent en un éclair : on cherche longtemps la bonne difficulté
      let meilleur = null, ecart = 99;
      for (let a = 0; a < essais; a++) {
        const g = K.generer(f.N, K.hasard(n * 1000003 + a * 7919 + 2026));
        const r = K.noter(f.N, g.carte);
        if (!r.resolu) continue;
        const e = r.niveau < f.tech[0] ? f.tech[0] - r.niveau : r.niveau > f.tech[1] ? r.niveau - f.tech[1] : 0;
        if (e < ecart || (e === 0 && f.boss && r.dures > meilleur.r.dures)) { meilleur = { g, r }; ecart = e; }
        if (e === 0 && !f.boss) break;
        if (e === 0 && f.boss && (a >= 12 || f.N >= 9)) break;
      }
      if (!meilleur) { const g = K.generer(f.N, K.hasard(n)); meilleur = { g, r: K.noter(f.N, g.carte) }; }
      const t = Math.round(f.N * f.N * (0.55 + 0.15 * Math.min(5, meilleur.r.niveau)) * (f.boss ? 1.2 : 1));
      memo[n] = Object.assign({ fiche: f, cible: t }, meilleur);
      return memo[n];
    }

    // ===================== LA SAUVEGARDE (partagée avec Papapêche) =====================
    const CLE = "carte-peche";
    const session = window.CarteSession;
    const lire = () => { try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch (e) { return {}; } };
    function completer(d) {
      d.pieces = d.pieces || 0;
      d.gagne = d.gagne || 0;
      const a = d.aventure = Object.assign({ etoiles: {}, temps: {}, jokers: { indice: 1, loupe: 1, bouclier: 1 }, coffres: 0, pions: "", boss: {} }, d.aventure || {});
      a.jokers = Object.assign({ indice: 0, loupe: 0, bouclier: 0 }, a.jokers);
      return d;
    }
    let save = completer(lire());
    const A = () => save.aventure;
    // on n'écrit en ligne qu'après avoir lu la sauvegarde en ligne (sinon on risquerait de l'écraser)
    let enLigneOk = false;
    function sauver() {
      save.maj = Date.now();
      try { localStorage.setItem(CLE, JSON.stringify(save)); } catch (e) {}
      if (enLigneOk && session && session.sb && session.utilisateur()) {
        clearTimeout(sauver.minuteur);
        sauver.minuteur = setTimeout(() => {
          session.sb.from("carte_peche").upsert({ user_id: session.utilisateur().id, donnees: save, maj: new Date().toISOString() })
            .then(({ error }) => { if (error) console.warn("sauvegarde aventure", error); });
        }, 600);
      }
    }
    async function chargerEnLigne() {
      if (!session || !session.sb || !session.utilisateur()) return;
      const { data, error } = await session.sb.from("carte_peche").select("donnees").eq("user_id", session.utilisateur().id).maybeSingle();
      if (error) return; // pas de réseau : on n'écrit rien en ligne
      enLigneOk = true;
      if (data && data.donnees && (data.donnees.gagne || 0) >= (save.gagne || 0)) {
        save = completer(data.donnees);
        try { localStorage.setItem(CLE, JSON.stringify(save)); } catch (e) {}
        if (vue === "carte") afficherCarte();
      } else if ((save.gagne || 0) > 0) sauver();
    }
    function gagnerPieces(x) { save.pieces += x; save.gagne += x; }
    const etoilesDe = (n) => A().etoiles[n] || 0;
    const totalEtoiles = () => Object.values(A().etoiles).reduce((s, x) => s + x, 0);
    function dernierFini() { let n = 0; while (n < TOTAL && etoilesDe(n + 1) > 0) n++; return n; }
    const ouvert = (n) => n === 1 || etoilesDe(n - 1) > 0;
    const mondesFinis = () => MONDES.filter((m, w) => etoilesDe(w * 20 + 20) > 0).length;
    const titre = () => mondesFinis() ? MONDES[mondesFinis() - 1].titre : "Nouvel habitant";
    function envoyerScore() {
      const s = dernierFini() * 1000 + totalEtoiles();
      if (s > 0 && session && session.enregistrer) session.enregistrer("aventure", s);
    }

    // ===================== L'INTERFACE =====================
    const boite = M.el("div", "jeu-dom av");
    zone.appendChild(boite);
    let vue = "carte", arreterNiveau = null;
    const jetons = () => "💡" + A().jokers.indice + " 🔍" + A().jokers.loupe + " 🛡️" + A().jokers.bouclier;

    function barre() {
      const b = M.el("div", "av-barre");
      const coffre = totalEtoiles() % 30;
      b.append(
        M.el("span", "av-pieces", save.pieces + " 🪙"),
        M.el("span", null, "⭐ " + totalEtoiles() + "/600"),
        M.el("span", null, jetons()),
        M.el("span", "av-coffre", "🎁 " + coffre + "/30")
      );
      const modes = M.el("button", "av-mini-bouton", "← Modes");
      modes.type = "button";
      modes.onclick = () => { if (session && session.ouvrir) session.ouvrir("chacun"); };
      b.prepend(modes);
      const pions = M.el("button", "av-mini-bouton", "🎨 Pions");
      pions.type = "button";
      pions.onclick = choisirPions;
      b.append(pions);
      return b;
    }

    // ---------- 🗺️ La carte ----------
    function afficherCarte() {
      vue = "carte";
      boite.innerHTML = "";
      boite.classList.remove("av-en-niveau");
      boite.style.backgroundImage = "";
      boite.append(barre());
      boite.append(M.el("div", "av-titre", "🏅 " + titre()));
      const carte = M.el("div", "av-carte");
      boite.append(carte);
      const prochain = Math.min(TOTAL, dernierFini() + 1);
      let cible = null;
      MONDES.forEach((m, w) => {
        const debut = w * 20 + 1;
        const verrou = !ouvert(debut);
        const sec = M.el("section", "av-monde" + (verrou ? " av-monde-verrou" : ""));
        const imgMonde = "img/aventure/monde" + (m.carte || w + 1) + ".webp";
        sec.style.background = "linear-gradient(180deg, " + m.fond[0] + ", " + m.fond[1] + ")";
        const etoilesMonde = [...Array(20).keys()].reduce((s, k) => s + etoilesDe(debut + k), 0);
        const tete = M.el("div", "av-entete");
        const g = M.el("img", "av-gardien");
        g.src = "img/emotes/" + m.gardien + ".png"; g.alt = "";
        tete.append(g, M.el("div", null, ""));
        tete.lastChild.append(M.el("strong", null, "Monde " + (w + 1) + " · " + m.nom), M.el("small", null, verrou ? "🔒 Bats le boss du monde " + w + " pour entrer" : "⭐ " + etoilesMonde + "/60"));
        sec.append(tete);
        // la carte garde TOUJOURS le format de l'image (9:16) : les niveaux sont posés en % sur le chemin dessiné,
        // donc ils tombent au bon endroit quel que soit l'écran (téléphone carré, 9:16, ordinateur)
        const RATIO = 960 / 540, HV = 100 * RATIO;
        const plan = M.el("div", "av-plan");
        plan.style.backgroundImage = "linear-gradient(rgba(8,16,32,0.12), rgba(8,16,32,0.12)), url(" + imgMonde + ")";
        const ch = (window.CHEMINS_AVENTURE || {})[m.carte || w + 1];
        const pos = ch ? (k) => ({ x: ch.niveaux[k - 1][0], y: ch.niveaux[k - 1][1] })
          : (k) => ({ x: 50 + 30 * Math.sin((k - 1) * 0.8 + w), y: 4 + (k - 1) * 4.8 });
        // le chemin en pointillés, qui suit la route dessinée
        const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        svg.setAttribute("viewBox", "0 0 100 " + HV);
        svg.setAttribute("preserveAspectRatio", "none");
        svg.classList.add("av-chemin");
        const chemin = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
        const ptsChemin = ch ? ch.trace.filter((q) => q[1] >= ch.niveaux[0][1] - 0.5 && q[1] <= 101) : [...Array(20).keys()].map((k) => { const q = pos(k + 1); return [q.x, q.y]; });
        chemin.setAttribute("points", ptsChemin.map((q) => q[0] + "," + (q[1] * RATIO)).join(" "));
        if (!ch) svg.append(chemin);           // sur une carte dont le chemin est connu, la route dessinée suffit
        plan.append(svg);
        // les décorations
        if (false) m.deco.forEach((d, j) => { // (les décorations emoji ne servent plus : la carte est dessinée)
          const k = 2 + j * 3, q = pos(k);
          const s = M.el("span", "av-deco", d);
          s.style.left = (q.x > 50 ? 6 + (j % 2) * 8 : 80 - (j % 2) * 8) + "%";
          s.style.top = (q.y + 20) + "px";
          plan.append(s);
        });
        // les niveaux
        for (let k = 1; k <= 20; k++) {
          const n = debut + k - 1, q = pos(k), f = fiche(n);
          const b = M.el("button", "av-noeud" + (f.boss ? " av-boss av-" + f.boss : "") + (!ouvert(n) ? " av-verrou" : "") + (n === prochain ? " av-actuel" : "") + (etoilesDe(n) ? " av-fait" : ""));
          b.type = "button";
          b.style.left = q.x + "%";
          b.style.top = q.y + "%";
          if (f.boss === "grand") {
            const im = M.el("img"); im.src = "img/emotes/" + m.gardien + ".png"; im.alt = ""; b.append(im);
          } else b.append(M.el("span", "av-num", !ouvert(n) ? "🔒" : f.boss ? "👹" : String(n)));
          const st = M.el("span", "av-etoiles");
          for (let e = 1; e <= 3; e++) st.append(M.el("i", e <= etoilesDe(n) ? "on" : null, "★"));
          if (ouvert(n)) b.append(st);
          if (f.boss) b.append(M.el("span", "av-etiquette", f.boss === "grand" ? "BOSS " + n : "Boss " + n));
          b.disabled = !ouvert(n);
          b.onclick = () => { M.son("clic"); jouer(n); };
          plan.append(b);
          if (n === prochain) cible = b;
        }
        sec.append(plan);
        carte.append(sec);
      });
      if (cible) requestAnimationFrame(() => { carte.scrollTop = cible.offsetTop + cible.closest(".av-monde").offsetTop - carte.clientHeight / 2; });
    }

    // ---------- 🎨 Les pions ----------
    function choisirPions() {
      const fenetre = M.el("div", "ecran av-fenetre");
      fenetre.append(M.el("div", "ecran-titre", "🎨 Tes pions"), M.el("div", "ecran-message", "Chaque grand boss vaincu t'offre un nouveau set d'emotes à poser dans les grilles."));
      const liste = M.el("div", "av-pions");
      const options = [{ id: "", nom: "Les classiques", img: "hype" }].concat(MONDES.map((m, w) => ({ id: m.gardien, nom: m.nom, img: m.gardien, w })));
      options.forEach((o) => {
        const pris = o.w === undefined || etoilesDe(o.w * 20 + 20) > 0;
        const b = M.el("button", "av-pion" + (A().pions === o.id ? " actif" : ""));
        b.type = "button";
        const im = M.el("img"); im.src = "img/emotes/" + o.img + ".png"; im.alt = "";
        b.append(im, M.el("small", null, pris ? o.nom : "🔒 Monde " + (o.w + 1)));
        b.disabled = !pris;
        b.onclick = () => { A().pions = o.id; sauver(); fenetre.remove(); afficherCarte(); };
        liste.append(b);
      });
      const fermer = M.el("button", "bouton-secondaire", "Fermer");
      fermer.type = "button";
      fermer.onclick = () => fenetre.remove();
      fenetre.append(liste, fermer);
      boite.append(fenetre);
    }

    // ---------- 🧩 Un niveau ----------
    function jouer(n) {
      if (arreterNiveau) arreterNiveau();
      vue = "niveau";
      boite.innerHTML = "";
      const f = fiche(n);
      const attente = M.el("div", "av-attente", "🧩 Préparation de la grille…");
      boite.append(attente);
      p.plusTard(() => demarrer(n, f), 30);
    }
    function demarrer(n, f) {
      const G = grilleDu(n);
      // 🔄 à chaque essai, la grille est tournée et/ou retournée au hasard (8 façons) : impossible de l'apprendre par cœur
      const g = K.symetrie(f.N, G.g.carte, G.g.solution, Math.floor(Math.random() * 8));
      boite.innerHTML = "";
      // 🖼️ le décor du monde en fond, pour savoir où on est
      boite.classList.add("av-en-niveau");
      boite.style.backgroundImage = "linear-gradient(rgba(10,20,40,0.78), rgba(10,20,40,0.86)), url(img/aventure/monde" + (f.m.carte || f.w + 1) + ".webp)";
      const q = M.partie(() => {}); // une « sous-partie » pour ranger les écouteurs du niveau
      Moteur.partieEnCours = p;
      arreterNiveau = () => { q.arreter(); arreterNiveau = null; };
      const haut = M.el("div", "av-haut");
      const retour = M.el("button", "av-mini-bouton", "← Carte");
      retour.type = "button";
      retour.onclick = () => { arreterNiveau(); afficherCarte(); };
      haut.append(retour, M.el("strong", null, (f.boss === "grand" ? "👑 BOSS · " : f.boss ? "👹 Boss · " : "") + "Niveau " + n), M.el("span", "av-monde-nom", f.m.nom));
      boite.append(haut);
      const chrono = f.defi === "chrono" || f.defi === "final";
      const limite = chrono ? G.cible * 2 : null;
      const objectif = M.el("div", "av-objectif", "⭐⭐⭐ : 0 erreur et moins de " + G.cible + " s" + (A().temps[n] ? " · ton record : " + String(A().temps[n]).replace(".", ",") + " s" : ""));
      boite.append(objectif);
      if (f.boss) boite.append(M.el("div", "av-alerte", "💥 Boss : aucune erreur permise, et deux emotes qui se gênent comptent aussi !" + (f.defi ? " " + NOM_DEFI[f.defi] : "")));
      // ❤️ les vies : une emote posée là où il n'y en a pas = une vie en moins (le boss n'en a qu'une)
      let vies = f.boss ? 1 : 3;
      const info = M.el("div", "jeu-info cc-info-fixe", "⏱ 0,0 s");
      const outils = M.el("div", "av-outils");
      boite.append(info, outils);
      let aide = false, debut = performance.now(), fini = false;
      const grille = K.grille(boite, {
        p: q, N: f.N, carte: g.carte, solution: g.solution,
        // une autre palette pour la 2e moitié de l'aventure, aussi franche (les zones ne sont séparées que par la couleur)
        couleurs: f.w >= 6 ? ["#3f8f6b", "#d9708a", "#e8a33a", "#6a5bb8", "#4aa3c9", "#b7c95a", "#c4553f", "#8c6a4a", "#7f8fa6", "#e3d36b"] : null,
        emotes: A().pions || null,
        nuit: f.defi === "nuit" || f.defi === "final",
        sansCroix: f.defi === "sanscroix" || f.defi === "final",
        solutionStricte: true,      // une emote là où il n'y en a pas = erreur
        conflitCompte: !!f.boss,    // deux emotes qui se gênent : juste en rouge… sauf contre un boss
        onErreur(i, genre) {
          M.son("aie");
          if (f.boss) { grille.figer(true); collision(i, genre); return; }
          vies--;
          info.classList.remove("av-secoue"); void info.offsetWidth; info.classList.add("av-secoue");
          if (vies <= 0) { fini = true; grille.figer(true); setTimeout(() => perdu(n, "💔 Plus de vies !", "Les emotes mal placées t'ont eu… Nouvel essai, nouvelle grille !"), 700); }
        },
        onGagne(r) { if (!fini) { fini = true; gagne(n, f, G, (performance.now() - debut) / 1000, grille.erreurs(), aide); } }
      });
      boite.append(M.el("div", "cc-aide", "1 emote par ligne · par colonne · par couleur · jamais collées"));
      // les jokers
      function boutonJoker(type, emoji, nom) {
        const b = M.el("button", "av-joker", emoji + " " + nom + " (" + A().jokers[type] + ")");
        b.type = "button";
        b.disabled = !A().jokers[type];
        return b;
      }
      function majOutils() {
        outils.innerHTML = "";
        const bi = boutonJoker("indice", "💡", "Indice");
        bi.onclick = () => { if (grille.indice()) { A().jokers.indice--; aide = true; sauver(); M.son("bonus"); majOutils(); } };
        const bl = boutonJoker("loupe", "🔍", "Loupe");
        bl.onclick = () => {
          bl.textContent = "🔍 Touche une zone…";
          grille.armerLoupe((ok) => {
            if (ok) { A().jokers.loupe--; aide = true; sauver(); M.son("bonus"); }
            else M.son("aie");
            majOutils();
          });
        };
        outils.append(bi, bl);
      }
      majOutils();
      // 💥 une erreur pendant un boss
      function collision(i, genre) {
        const fen = M.el("div", "ecran av-fenetre");
        fen.append(M.el("div", "ecran-emoji", "💥"), M.el("div", "ecran-titre", genre === "faux" ? "Raté, il n'y avait rien là !" : "Collision !"));
        const bt = M.el("div", "ecran-boutons");
        if (A().jokers.bouclier > 0) {
          fen.append(M.el("div", "ecran-message", "Un boss ne pardonne pas… sauf avec un bouclier !"));
          const b = M.el("button", "bouton-principal", "🛡️ Utiliser un bouclier (" + A().jokers.bouclier + ")");
          b.type = "button";
          b.onclick = () => { A().jokers.bouclier--; aide = true; sauver(); grille.retirer(i); grille.figer(false); fen.remove(); M.son("bonus"); };
          bt.append(b);
        } else fen.append(M.el("div", "ecran-message", "Le boss t'a eu ! Pas de bouclier en réserve…"));
        const r = M.el("button", A().jokers.bouclier > 0 ? "bouton-secondaire" : "bouton-principal", "↻ Réessayer");
        r.type = "button";
        r.onclick = () => { arreterNiveau(); jouer(n); };
        const c = M.el("button", "bouton-secondaire", "🗺️ Carte");
        c.type = "button";
        c.onclick = () => { arreterNiveau(); afficherCarte(); };
        bt.append(r, c);
        fen.append(bt);
        boite.append(fen);
      }
      q.boucle(() => {
        if (fini) return;
        const t = (performance.now() - debut) / 1000;
        if (limite) {
          const reste = Math.max(0, limite - t);
          info.textContent = "⏳ " + reste.toFixed(1).replace(".", ",") + " s · " + "❤️".repeat(Math.max(0, vies));
          info.classList.toggle("av-urgent", reste < 15);
          if (reste <= 0) { fini = true; grille.figer(true); perdu(n, "⏳ Temps écoulé !"); }
        } else info.textContent = "⏱ " + t.toFixed(1).replace(".", ",") + " s · " + "❤️".repeat(Math.max(0, vies)) + "🖤".repeat((f.boss ? 1 : 3) - Math.max(0, vies)) + (t <= G.cible ? "" : " · ⭐⭐⭐ ratée");
      });
    }
    function perdu(n, texte, sous) {
      M.son("fin");
      const fen = M.el("div", "ecran av-fenetre");
      const r = M.el("button", "bouton-principal", "↻ Réessayer");
      r.type = "button";
      r.onclick = () => { arreterNiveau(); jouer(n); };
      const c = M.el("button", "bouton-secondaire", "🗺️ Carte");
      c.type = "button";
      c.onclick = () => { arreterNiveau(); afficherCarte(); };
      const bt = M.el("div", "ecran-boutons");
      bt.append(r, c);
      fen.append(M.el("div", "ecran-titre", texte), M.el("div", "ecran-message", sous || "Le boss t'attend… retente ta chance !"), bt);
      boite.append(fen);
    }

    // ---------- 🎉 Victoire : étoiles et récompenses ----------
    function gagne(n, f, G, temps, erreurs, aide) {
      temps = Math.round(temps * 10) / 10;
      let etoiles = 1;
      if (erreurs <= 1) etoiles = 2;
      if (erreurs === 0 && temps <= G.cible) etoiles = 3;
      if (aide) etoiles = Math.min(etoiles, 2);
      const avant = etoilesDe(n), premiere = avant === 0, avantTotal = totalEtoiles(), piecesAvant = save.pieces;
      const gains = [];
      const valeurEtoile = 5 + 3 * (f.w + 1);
      let pieces = 0;
      if (premiere) pieces += valeurEtoile;
      if (etoiles > avant) pieces += (etoiles - avant) * valeurEtoile;
      if (!pieces) pieces = 1;
      A().etoiles[n] = Math.max(avant, etoiles);
      if (!A().temps[n] || temps < A().temps[n]) A().temps[n] = temps;
      gagnerPieces(pieces);
      gains.push("+" + pieces + " 🪙");
      // les boss (récompenses une seule fois)
      if (f.boss && !A().boss[n]) {
        A().boss[n] = 1;
        if (f.boss === "mini") {
          const bonus = 30 + 10 * (f.w + 1), type = f.w % 2 ? "loupe" : "indice";
          gagnerPieces(bonus); A().jokers[type]++;
          gains.push("+" + bonus + " 🪙", "+1 " + (type === "loupe" ? "🔍 loupe" : "💡 indice"));
        } else {
          const bonus = 80 + 20 * (f.w + 1);
          gagnerPieces(bonus); A().jokers.bouclier++; A().jokers.indice++; A().jokers.loupe++;
          gains.push("+" + bonus + " 🪙", "+1 🛡️ +1 💡 +1 🔍", "🎨 Nouveaux pions : " + f.m.nom, "🏅 Nouveau titre : « " + f.m.titre + " »");
        }
      }
      // les coffres d'étoiles (tous les 30 ⭐)
      const coffresDus = Math.floor(totalEtoiles() / 30);
      while (A().coffres < coffresDus) {
        A().coffres++;
        const type = ["indice", "loupe", "bouclier"][A().coffres % 3];
        A().jokers[type]++;
        gagnerPieces(25);
        gains.push("🎁 Coffre ouvert : +1 " + { indice: "💡", loupe: "🔍", bouclier: "🛡️" }[type] + " +25 🪙");
      }
      sauver();
      envoyerScore();
      M.son(etoiles === 3 ? "record" : "niveau");
      // l'écran de victoire
      const fen = M.el("div", "ecran av-fenetre av-victoire");
      const st = M.el("div", "av-grandes-etoiles");
      for (let e = 1; e <= 3; e++) { const i = M.el("i", e <= etoiles ? "on" : null, "★"); i.style.animationDelay = (e * 0.25) + "s"; st.append(i); }
      const im = M.el("img", "ecran-reaction");
      im.src = "img/emotes/" + (f.boss === "grand" ? f.m.gardien : M.choisir(["party", "hype", "stonks", "heart"])) + ".png"; im.alt = "";
      fen.append(im, M.el("div", "ecran-titre", f.boss === "grand" ? "Boss vaincu !" : "Niveau " + n + " réussi !"), st,
        M.el("div", "ecran-message", "⏱ " + String(temps).replace(".", ",") + " s · " + erreurs + " erreur" + (erreurs > 1 ? "s" : "") + (aide ? " · joker utilisé (max ⭐⭐)" : "")));
      const lg = M.el("div", "av-gains");
      gains.forEach((x) => lg.append(M.el("div", null, x)));
      fen.append(lg);
      // le total de pièces, que le pot de la fête vient remplir
      const tot = M.el("div", "fete-total", "🪙 Total : "); const solde = M.el("strong", "bourse-solde", String(piecesAvant)); tot.append(solde); fen.append(tot);
      const bt = M.el("div", "ecran-boutons");
      if (n < TOTAL) {
        const s = M.el("button", "bouton-principal", "Niveau suivant ▶");
        s.type = "button";
        s.onclick = () => { arreterNiveau(); jouer(n + 1); };
        bt.append(s);
      } else fen.append(M.el("div", "nouveau-record", "👑 Tu as terminé l'Aventure ! Tu es le roi du chacun-chez-soi !"));
      const r = M.el("button", "bouton-secondaire", "↻ Rejouer");
      r.type = "button";
      r.onclick = () => { arreterNiveau(); jouer(n); };
      const c = M.el("button", "bouton-secondaire", "🗺️ Carte");
      c.type = "button";
      c.onclick = () => { arreterNiveau(); afficherCarte(); };
      bt.append(r, c);
      fen.append(bt);
      setTimeout(() => { boite.append(fen); M.feter({ grand: !!f.boss, pieces: save.pieces - piecesAvant, de: piecesAvant, cible: solde }); }, 500);
    }

    afficherCarte();
    chargerEnLigne();
    return () => { if (arreterNiveau) arreterNiveau(); p.arreter(); };
  }
});
