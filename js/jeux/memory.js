// 🧦 MEMORY DES FÊTES (3 difficultés, chacune a son classement)
JEUX.push({
  id: "memory",
  nom: "Memory des fêtes",
  emoji: "🧦",
  image: "img/sprites/mem-chaussette.webp",
  desc: "Retrouve toutes les paires le plus vite possible. Choisis ta difficulté : plus il y a de cartes, moins la chance compte !",
  commandes: "Clic ou toucher sur les cartes",
  pause: false,
  sens: "asc", // ici, le plus petit temps gagne
  format: (s) => String(s).replace(".", ",") + " s",
  variantes: [
    { id: "memory", nom: "Facile", detail: "16 cartes", colonnes: 4, paires: 8 },
    { id: "memory_moyen", nom: "Moyen", detail: "20 cartes", colonnes: 5, paires: 10 },
    { id: "memory_expert", nom: "Expert", detail: "36 cartes", colonnes: 6, paires: 18, principale: true }
  ],
  lancer(zone, fin, variante) {
    const M = Moteur, p = M.partie(fin);
    const v = variante || this.variantes[0];
    const boite = M.el("div", "jeu-dom memory");
    const info = M.el("div", "jeu-info", "⏱ 0,0 s  ·  0 coup  ·  " + v.nom);
    const grille = M.el("div", "memory-grille");
    grille.style.gridTemplateColumns = "repeat(" + v.colonnes + ", 1fr)";
    grille.style.maxWidth = v.colonnes * 72 + "px";
    boite.append(info, grille);
    zone.appendChild(boite);

    const DESSINS = { "🎁": "cadeau-rouge", "🎄": "sapin-grand", "⛄": "bonhomme-course1", "🦌": "mem-renne", "🔔": "mem-cloche", "⭐": "etoile", "🧦": "mem-chaussette", "🍪": "mem-biscuit", "🎅": "pere-noel", "🕯️": "mem-bougie", "🧣": "mem-echarpe", "🧤": "mem-moufles", "❄️": "mem-flocon", "🍫": "mem-chocolat", "🥂": "mem-champagne", "🛷": "traineau", "🎉": "mem-cotillon", "🎶": "mem-notes" };
    const tous = ["🎁", "🎄", "⛄", "🦌", "🔔", "⭐", "🧦", "🍪", "🎅", "🕯️", "🧣", "🧤", "❄️", "🎉", "🍫", "🎶", "🥂", "🛷"];
    const motifs = M.melanger(tous.slice()).slice(0, v.paires);
    const cartes = M.melanger([...motifs, ...motifs]).map((m) => {
      const b = M.el("button", "mcarte");
      b.type = "button";
      b.innerHTML = '<span class="face dos-carte">✦</span><span class="face recto"></span>';
      // le dessin Gemini de la carte s'il existe, sinon l'emoji
      const recto = b.querySelector(".recto"), sp = DESSINS[m];
      if (sp) { const im = M.el("img", "mem-sprite"); im.src = "img/sprites/" + sp + ".webp"; im.alt = m; im.draggable = false; im.onerror = () => { recto.textContent = m; }; recto.append(im); }
      else recto.textContent = m;
      grille.appendChild(b);
      const c = { b, m, trouvee: false };
      p.on(b, "pointerdown", (e) => { e.preventDefault(); retourner(c); });
      return c;
    });

    let ouvertes = [], coups = 0, debut = null, paires = 0;

    function retourner(c) {
      if (c.trouvee || ouvertes.includes(c)) return;
      // Si 2 cartes ratées sont encore visibles, on les referme tout de suite (on peut jouer vite)
      if (ouvertes.length === 2) { ouvertes.forEach((o) => o.b.classList.remove("retournee")); ouvertes = []; }
      if (debut === null) debut = performance.now();
      c.b.classList.add("retournee");
      M.son("clic");
      ouvertes.push(c);
      if (ouvertes.length < 2) return;
      coups++;
      const [a, b] = ouvertes;
      if (a.m === b.m) {
        a.trouvee = b.trouvee = true;
        a.b.classList.add("trouvee");
        b.b.classList.add("trouvee");
        ouvertes = [];
        paires++;
        M.son("piece");
        if (paires === v.paires) {
          const temps = Math.round((performance.now() - debut) / 100) / 10;
          info.textContent = "⏱ " + String(temps).replace(".", ",") + " s  ·  " + coups + " coups  ·  " + v.nom;
          p.terminer(temps);
        }
      } else {
        const paire = [a, b];
        p.plusTard(() => {
          if (ouvertes[0] === paire[0] && ouvertes[1] === paire[1]) {
            paire.forEach((o) => o.b.classList.remove("retournee"));
            ouvertes = [];
          }
        }, 750);
      }
    }

    p.boucle(() => {
      if (debut === null || p.finie()) return;
      const t = (performance.now() - debut) / 1000;
      info.textContent = "⏱ " + t.toFixed(1).replace(".", ",") + " s  ·  " + coups + (coups > 1 ? " coups" : " coup") + "  ·  " + v.nom;
    });
    return p.arreter;
  }
});
