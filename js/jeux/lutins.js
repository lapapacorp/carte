// 🧝 TAPE-LUTINS (façon tape-taupe)
// Tu démarres avec 20 s. Chaque lutin tapé rapporte du temps, chaque erreur en coûte.
JEUX.push({
  id: "lutins2",          // v2 : bonus de temps selon ta vitesse + vagues de bombes (scores remis à zéro)
  ancien: "lutins",
  nom: "Tape-lutins",
  emoji: "🧝",
  image: "img/sprites/lutin.webp",
  desc: "Tape les lutins : plus tu es rapide, plus tu gagnes de temps (de +0,5 à +1,2 s). Le Père Noël coûte 3 pts et 2 s, les bombes 5 pts et 5 s. Attention aux vagues où un seul lutin se cache parmi les pièges !",
  commandes: "Clic ou toucher",
  sens: "desc",
  format: (s) => s + " pts",
  lancer(zone, fin) {
    const M = Moteur, p = M.partie(fin);
    const boite = M.el("div", "jeu-dom lutins");
    const info = M.el("div", "jeu-info");
    const barre = M.el("div", "lutins-barre");
    const jauge = M.el("div", "lutins-jauge");
    barre.append(jauge);
    const grille = M.el("div", "lutins-grille");
    const bulle = M.el("div", "lutins-bulle");
    boite.append(info, barre, grille, bulle);
    zone.appendChild(boite);

    const PERSOS = { lutin: "🧝", pere: "🎅", bombe: "💣" };
    const trous = Array.from({ length: 9 }, () => {
      const b = M.el("button", "trou");
      b.type = "button";
      const perso = M.el("span", "perso");
      b.appendChild(perso);
      grille.appendChild(b);
      return { b, perso, qui: null, finVisible: 0, debut: 0 };
    });

    const MAX = 30;
    let score = 0, temps = 20, prochain = 0.5, touches = 0, niveau = 1, horloge = 0, prochaineVague = 14;

    function message(txt, classe) {
      bulle.textContent = txt;
      bulle.className = "lutins-bulle visible " + (classe || "");
      p.plusTard(() => bulle.classList.remove("visible"), 500);
    }
    // le personnage dessiné (Gemini) s'il existe, sinon l'emoji
    function mettrePerso(tr, sprite, emoji) {
      tr.perso.textContent = "";
      if (!sprite) { tr.perso.textContent = emoji; return; }
      const im = M.el("img", "lt-sprite"); im.src = "img/sprites/" + sprite + ".webp"; im.alt = ""; im.draggable = false;
      im.onerror = () => { tr.perso.textContent = emoji; };
      tr.perso.append(im);
    }
    function cacher(tr) { tr.qui = null; tr.b.classList.remove("sorti"); }

    trous.forEach((tr) => p.on(tr.b, "pointerdown", (e) => {
      e.preventDefault();
      if (!tr.qui) return;
      if (tr.qui === "lutin") {
        score += 1;
        touches++;
        // Plus tu tapes vite après son apparition, plus tu gagnes de temps (minimum +0,5 s)
        const vitesse = 1 - Math.min(1, (horloge - tr.debut) / Math.max(1, tr.finVisible - tr.debut));
        const bonus = Math.round((0.5 + 0.7 * vitesse) * 10) / 10;
        temps = Math.min(MAX, temps + bonus);
        tr.b.classList.add("touche");
        mettrePerso(tr, tr.qui === "pere" ? "pere-noel-fache" : tr.qui === "bombe" ? "bombe" : "lutin-etourdi", "😵");
        M.son("piece");
        if (touches % 10 === 0) { niveau++; message("Niveau " + niveau + " !", "or"); M.son("niveau"); }
        else message("+" + String(bonus).replace(".", ",") + " s", bonus >= 1 ? "or" : "");
      } else if (tr.qui === "pere") {
        score -= 3; temps -= 2;
        tr.b.classList.add("rate");
        M.son("aie");
        message("Pas le Père Noël ! −2 s", "rouge");
      } else {
        score -= 5; temps -= 5;
        tr.b.classList.add("rate", "boum");
        M.son("boum");
        message("BOUM ! −5 s", "rouge");
      }
      p.plusTard(() => tr.b.classList.remove("touche", "rate", "boum"), 250);
      cacher(tr);
    }));

    p.boucle((dt, reel) => {
      temps -= reel; // ⏱ le chrono suit la VRAIE horloge, même sur un téléphone qui rame
      horloge += dt * 1000;
      const maintenant = horloge;
      trous.forEach((tr) => {
        if (tr.qui && maintenant > tr.finVisible) {
          if (tr.qui === "lutin") temps -= 0.5; // il s'est échappé
          cacher(tr);
        }
      });

      function sortir(tr, qui, duree) {
        tr.qui = qui;
        mettrePerso(tr, qui === "pere" ? "pere-noel" : qui, PERSOS[qui]);
        tr.debut = maintenant;
        tr.finVisible = maintenant + duree;
        tr.b.classList.add("sorti");
      }
      // 💣 Vague piège (à partir du niveau 3) : partout des bombes et des Pères Noël… sauf UN lutin
      prochaineVague -= dt;
      if (niveau >= 3 && prochaineVague <= 0) {
        prochaineVague = M.hasard(9, 14);
        const libres = trous.filter((tr) => !tr.qui && !tr.b.classList.contains("sorti"));
        if (libres.length >= 3) {
          const duree = Math.max(900, 1500 - niveau * 60);
          const elu = M.choisir(libres);
          libres.forEach((tr) => sortir(tr, tr === elu ? "lutin" : Math.random() < 0.5 ? "bombe" : "pere", duree));
          message("Trouve le lutin !", "or");
          prochain = duree / 1000 + 0.3;
        }
      }
      prochain -= dt;
      if (prochain <= 0) {
        const libres = trous.filter((tr) => !tr.qui && !tr.b.classList.contains("sorti"));
        if (libres.length) {
          const tr = M.choisir(libres);
          const r = Math.random();
          let qui = niveau >= 3 && r < 0.1 + niveau * 0.01 ? "bombe" : r < 0.3 ? "pere" : "lutin";
          if (qui === "pere" && Math.random() < 0.4) qui = "lutin";
          // Jamais 3 pièges visibles sans au moins un lutin à taper
          const pieges = trous.filter((t) => t.qui && t.qui !== "lutin").length;
          const lutins = trous.filter((t) => t.qui === "lutin").length;
          if (qui !== "lutin" && pieges >= 2 && lutins === 0) qui = "lutin";
          sortir(tr, qui, Math.max(420, 1150 - niveau * 80));
        }
        prochain = Math.max(0.22, 0.75 - niveau * 0.06);
      }
      info.textContent = "⏱ " + Math.max(0, temps).toFixed(1).replace(".", ",") + " s  ·  " + Math.max(0, score) + " pts  ·  niv. " + niveau;
      jauge.style.width = Math.max(0, Math.min(100, (temps / MAX) * 100)) + "%";
      jauge.classList.toggle("urgent", temps < 5);
      if (temps <= 0) {
        trous.forEach(cacher);
        p.terminer(Math.max(0, score));
      }
    });
    return p.arreter;
  }
});
