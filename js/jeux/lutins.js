// 🧝 TAPE-LUTINS (façon tape-taupe)
// Tu démarres avec 20 s. Chaque lutin tapé rapporte du temps, chaque erreur en coûte.
JEUX.push({
  id: "lutins",
  nom: "Tape-lutins",
  emoji: "🧝",
  desc: "Tape les lutins pour gagner des points ET du temps. Le Père Noël coûte 3 pts et 2 s, les bombes 5 pts et 5 s. Un lutin qui s'échappe : −0,5 s.",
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
      return { b, perso, qui: null, finVisible: 0 };
    });

    const MAX = 30;
    let score = 0, temps = 20, prochain = 0.5, touches = 0, niveau = 1, horloge = 0;

    function message(txt, classe) {
      bulle.textContent = txt;
      bulle.className = "lutins-bulle visible " + (classe || "");
      p.plusTard(() => bulle.classList.remove("visible"), 500);
    }
    function cacher(tr) { tr.qui = null; tr.b.classList.remove("sorti"); }

    trous.forEach((tr) => p.on(tr.b, "pointerdown", (e) => {
      e.preventDefault();
      if (!tr.qui) return;
      if (tr.qui === "lutin") {
        score += 1;
        touches++;
        const bonus = Math.max(0.3, 0.7 - niveau * 0.05);
        temps = Math.min(MAX, temps + bonus);
        tr.b.classList.add("touche");
        if (touches % 10 === 0) { niveau++; message("Niveau " + niveau + " !", "or"); }
      } else if (tr.qui === "pere") {
        score -= 3; temps -= 2;
        tr.b.classList.add("rate");
        message("Pas le Père Noël ! −2 s", "rouge");
      } else {
        score -= 5; temps -= 5;
        tr.b.classList.add("rate", "boum");
        message("BOUM ! −5 s", "rouge");
      }
      p.plusTard(() => tr.b.classList.remove("touche", "rate", "boum"), 250);
      cacher(tr);
    }));

    p.boucle((dt) => {
      temps -= dt;
      horloge += dt * 1000;
      const maintenant = horloge;
      trous.forEach((tr) => {
        if (tr.qui && maintenant > tr.finVisible) {
          if (tr.qui === "lutin") temps -= 0.5; // il s'est échappé
          cacher(tr);
        }
      });

      prochain -= dt;
      if (prochain <= 0) {
        const libres = trous.filter((tr) => !tr.qui && !tr.b.classList.contains("sorti"));
        if (libres.length) {
          const tr = M.choisir(libres);
          const r = Math.random();
          tr.qui = niveau >= 3 && r < 0.1 + niveau * 0.01 ? "bombe" : r < 0.3 ? "pere" : "lutin";
          if (tr.qui === "pere" && Math.random() < 0.4) tr.qui = "lutin";
          tr.perso.textContent = PERSOS[tr.qui];
          tr.finVisible = maintenant + Math.max(420, 1150 - niveau * 80);
          tr.b.classList.add("sorti");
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
