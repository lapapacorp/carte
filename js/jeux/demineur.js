// 💣 LE DÉMINEUR DES EMOTES
// Les emotes diaboliques se cachent sous les cases. Les chiffres disent combien il y en a autour.
// Le premier coup n'est jamais piégé. Classement : le temps pour tout déminer, par difficulté.
JEUX.push({
  id: "demineur",
  nom: "Le démineur des emotes",
  emoji: "💣",
  image: "img/emotes/devil.png",
  desc: "Des emotes diaboliques se cachent sous les cases ! Les chiffres disent combien il y en a autour. Découvre toutes les cases sans en réveiller une, le plus vite possible.",
  commandes: "Toucher = creuser · appui long, clic droit ou mode 🚩 = drapeau · toucher un chiffre déjà entouré de ses drapeaux = creuse tout autour",
  pause: false,
  sens: "asc",
  format: (s) => String(s).replace(".", ",") + " s",
  variantes: [
    { id: "demineur_facile", nom: "Facile", detail: "8 × 8 · 10 emotes", n: 8, mines: 10 },
    { id: "demineur_moyen", nom: "Moyen", detail: "10 × 10 · 17 emotes", n: 10, mines: 17 },
    { id: "demineur_difficile", nom: "Difficile", detail: "12 × 12 · 28 emotes", n: 12, mines: 28, principale: true },
    { id: "demineur_expert", nom: "Expert", detail: "14 × 14 · 42 emotes", n: 14, mines: 42 }
  ],
  lancer(zone, fin, variante) {
    const M = Moteur, p = M.partie(fin);
    const v = variante || this.variantes[0], N = v.n, TOTAL = N * N;
    const boite = M.el("div", "jeu-dom demineur");
    const info = M.el("div", "jeu-info dm-info");
    const grille = M.el("div", "dm-grille");
    grille.style.gridTemplateColumns = "repeat(" + N + ", 1fr)";
    grille.style.gridTemplateRows = "repeat(" + N + ", 1fr)";
    const outils = M.el("div", "dm-outils");
    const bMode = M.el("button", "sdk-outil", "⛏️ Mode : creuser");
    bMode.type = "button";
    outils.append(bMode);
    boite.append(info, grille, outils);
    zone.appendChild(boite);

    let mines = null, revele = new Array(TOTAL).fill(false), drapeau = new Array(TOTAL).fill(false);
    let modeDrapeau = false, debut = null, fini = false, appuiLong = null;
    const voisins = (i) => {
      const l = Math.floor(i / N), c = i % N, r = [];
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        if ((a || b) && l + a >= 0 && l + a < N && c + b >= 0 && c + b < N) r.push((l + a) * N + c + b);
      }
      return r;
    };
    const autour = (i) => voisins(i).filter((j) => mines[j]).length;

    function poserMines(sauf) {
      mines = new Array(TOTAL).fill(false);
      const interdit = new Set([sauf, ...voisins(sauf)]); // le premier coup tombe toujours sur une case vide
      const libres = [...Array(TOTAL).keys()].filter((i) => !interdit.has(i));
      M.melanger(libres).slice(0, v.mines).forEach((i) => (mines[i] = true));
    }

    const cases = [...Array(TOTAL).keys()].map((i) => {
      const c = M.el("button", "dm-case");
      c.type = "button";
      c.dataset.i = i;
      grille.append(c);
      return c;
    });

    function creuser(i) {
      if (fini || drapeau[i]) return;
      if (!mines) { poserMines(i); debut = performance.now(); }
      if (revele[i]) { // "accord" : un chiffre entouré du bon nombre de drapeaux creuse tout autour
        const vs = voisins(i);
        if (vs.filter((j) => drapeau[j]).length === autour(i)) vs.forEach((j) => { if (!revele[j] && !drapeau[j]) ouvrir(j); });
      } else ouvrir(i);
      dessiner();
      if (!fini && revele.filter((x) => x).length === TOTAL - v.mines) gagne();
    }
    function ouvrir(i) {
      if (revele[i] || drapeau[i] || fini) return;
      if (mines[i]) { boum(i); return; }
      // on ouvre en cascade toutes les cases vides voisines
      const pile = [i];
      while (pile.length) {
        const j = pile.pop();
        if (revele[j] || drapeau[j]) continue;
        revele[j] = true;
        if (autour(j) === 0) voisins(j).forEach((k) => { if (!revele[k] && !mines[k]) pile.push(k); });
      }
      M.son("clic");
    }
    function planter(i) {
      if (fini || revele[i]) return;
      if (!mines) return; // pas de drapeau avant le premier coup
      drapeau[i] = !drapeau[i];
      M.son("rebond");
      dessiner();
    }
    function boum(i) {
      fini = true;
      // 1) l'emote se réveille et tremble… 2) tremble très fort… 3) BOUM !
      revele[i] = true;
      cases[i].classList.add("dm-boum");
      dessiner();
      cases[i].classList.add("dm-tremble");
      info.textContent = "😈 Oh oh… une emote diabolique se réveille…";
      M.son("meche");
      p.plusTard(() => { cases[i].classList.remove("dm-tremble"); cases[i].classList.add("dm-tremble-fort"); info.textContent = "😱 Elle va exploser !"; }, 650);
      p.plusTard(() => {
        const r = cases[i].getBoundingClientRect();
        cases[i].classList.remove("dm-tremble-fort"); cases[i].classList.add("dm-eclate");
        M.son("dynamite");
        if (M.exploser) M.exploser(r.left + r.width / 2, r.top + r.height / 2, 1.3);
        info.textContent = "💥 BOUM ! Une emote diabolique a explosé…";
      }, 1300);
      p.plusTard(() => {
        mines.forEach((m, j) => { if (m) revele[j] = true; });
        dessiner();
        let k = 0;
        mines.forEach((m, j) => { if (m && j !== i) { cases[j].classList.add("dm-apparait"); const im = cases[j].querySelector("img"); if (im) im.style.animationDelay = (k++ * 0.04) + "s"; } });
      }, 1650);
      p.plusTard(() => p.terminer(null), 3400); // pas de score quand on perd
    }
    function gagne() {
      fini = true;
      const t = Math.round((performance.now() - debut) / 100) / 10;
      mines.forEach((m, j) => { if (m) drapeau[j] = true; });
      dessiner();
      info.textContent = "🎉 Déminé en " + String(t).replace(".", ",") + " s !";
      if (M.feter) M.feter({ grand: v.n >= 12 });
      p.plusTard(() => p.terminer(t), 1800);
    }

    // Toucher / appui long / clic droit
    p.on(grille, "contextmenu", (e) => e.preventDefault());
    p.on(grille, "pointerdown", (e) => {
      const c = e.target.closest(".dm-case");
      if (!c) return;
      e.preventDefault();
      const i = Number(c.dataset.i);
      if (e.button === 2) { planter(i); return; }
      appuiLong = { i, minuteur: setTimeout(() => { planter(i); appuiLong = null; if (navigator.vibrate) navigator.vibrate(30); }, 420) };
    });
    p.on(window, "pointerup", () => {
      if (!appuiLong) return;
      clearTimeout(appuiLong.minuteur);
      const i = appuiLong.i;
      appuiLong = null;
      modeDrapeau && !revele[i] ? planter(i) : creuser(i);
    });
    p.on(grille, "pointerleave", () => { if (appuiLong) { clearTimeout(appuiLong.minuteur); appuiLong = null; } });
    p.on(bMode, "click", () => {
      modeDrapeau = !modeDrapeau;
      bMode.textContent = modeDrapeau ? "🚩 Mode : drapeau" : "⛏️ Mode : creuser";
      bMode.classList.toggle("actif", modeDrapeau);
    });

    const COULEURS = ["", "#3A8DDE", "#2e9e5b", "#e05a4a", "#6b3fa0", "#b5651d", "#1a8a8a", "#222", "#777"];
    function dessiner() {
      cases.forEach((c, i) => {
        c.className = "dm-case" + (revele[i] ? " dm-ouverte" : "") + (c.classList.contains("dm-boum") ? " dm-boum" : "");
        c.innerHTML = "";
        if (revele[i] && mines && mines[i]) {
          const im = M.el("img"); im.src = "img/emotes/devil.png"; im.alt = ""; im.draggable = false; c.append(im);
        } else if (revele[i]) {
          const n = autour(i);
          if (n) { c.textContent = n; c.style.color = COULEURS[n]; }
        } else if (drapeau[i]) c.textContent = "🚩";
      });
      if (!fini) {
        const restant = v.mines - drapeau.filter((x) => x).length;
        info.textContent = "😈 " + restant + "  ·  ⏱ " + (debut ? ((performance.now() - debut) / 1000).toFixed(1).replace(".", ",") : "0,0") + " s  ·  " + v.nom;
      }
    }
    let dernier = -1;
    p.boucle(() => {
      if (!debut || fini) return;
      const t = Math.floor((performance.now() - debut) / 100);
      if (t !== dernier) { dernier = t; const restant = v.mines - drapeau.filter((x) => x).length; info.textContent = "😈 " + restant + "  ·  ⏱ " + (t / 10).toFixed(1).replace(".", ",") + " s  ·  " + v.nom; }
    });
    dessiner();
    return p.arreter;
  }
});
