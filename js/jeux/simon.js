// 🔔 SIMON LUMINEUX
// 4 ampoules au début, puis mode expert à 6 ampoules après le niveau 10.
JEUX.push({
  id: "simon",
  nom: "Simon lumineux",
  emoji: "🔔",
  image: "img/sprites/mem-cloche.webp",
  desc: "Regarde quelles ampoules s'allument, puis répète la séquence. Au niveau 10, mode expert : 6 ampoules !",
  commandes: "Clic ou toucher sur les ampoules (son conseillé 🔊)",
  pause: false,
  sens: "desc",
  format: (s) => "niveau " + s,
  lancer(zone, fin) {
    const M = Moteur, p = M.partie(fin);
    const boite = M.el("div", "jeu-dom simon");
    const info = M.el("div", "jeu-info", "Regarde bien…");
    const grille = M.el("div", "simon-grille");
    boite.append(info, grille);
    zone.appendChild(boite);

    const notes = [330, 392, 494, 587, 440, 659];
    const pads = ["bleu", "or", "clair", "blanc", "turquoise", "violet"].map((c, i) => {
      const b = M.el("button", "pad pad-" + c);
      b.type = "button";
      b.disabled = true;
      if (i >= 4) b.hidden = true;
      grille.appendChild(b);
      p.on(b, "pointerdown", (e) => { e.preventDefault(); appui(i); });
      return b;
    });

    let suite = [], position = 0, aMoi = false, niveau = 0, nbPads = 4;

    function allumer(i, duree) {
      pads[i].classList.add("allume");
      M.bip(notes[i], duree / 1000);
      p.plusTard(() => pads[i].classList.remove("allume"), duree);
    }
    function ajouter() {
      // Pas plus de 2 fois la même ampoule d'affilée
      let n;
      do { n = Math.floor(Math.random() * nbPads); }
      while (suite.length >= 2 && suite[suite.length - 1] === n && suite[suite.length - 2] === n);
      suite.push(n);
    }
    function nouveauTour() {
      ajouter();
      aMoi = false;
      pads.forEach((b) => (b.disabled = true));
      info.textContent = "Regarde bien… (" + suite.length + ")";
      const duree = Math.max(170, 400 - suite.length * 16);
      const pause = Math.max(70, 120 - suite.length * 3);
      suite.forEach((n, k) => p.plusTard(() => allumer(n, duree), 450 + k * (duree + pause)));
      p.plusTard(() => {
        aMoi = true;
        position = 0;
        pads.forEach((b) => (b.disabled = false));
        info.textContent = "À toi !";
      }, 450 + suite.length * (duree + pause));
    }
    function appui(i) {
      if (!aMoi) return;
      allumer(i, 180);
      if (i !== suite[position]) {
        aMoi = false;
        info.textContent = "Raté ! Il fallait celle-là…";
        pads[suite[position]].classList.add("allume");
        p.terminer(niveau);
        return;
      }
      position++;
      if (position === suite.length) {
        niveau = suite.length;
        aMoi = false;
        if (niveau === 10 && nbPads === 4) {
          nbPads = 6;
          pads[4].hidden = pads[5].hidden = false;
          grille.classList.add("six");
          info.textContent = "🔥 Mode expert : 6 ampoules !";
          p.plusTard(nouveauTour, 1600);
        } else {
          info.textContent = "Bravo ! ✨";
          p.plusTard(nouveauTour, 550);
        }
      }
    }
    nouveauTour();
    return p.arreter;
  }
});
