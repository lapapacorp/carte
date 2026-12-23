// 👀 L'EMOTE COMMUNE (inspiré de Dobble, en solo et au chrono)
// 21 cartes de 5 emotes : deux cartes ont TOUJOURS exactement une emote en commun.
// Trouve-la et clique dessus, 15 fois de suite, le plus vite possible.
JEUX.push({
  id: "emote",
  nom: "L'emote commune",
  emoji: "👀",
  image: "img/emotes/shocked.png",
  desc: "Ta carte et la pioche ont toujours UNE seule emote en commun. Trouve-la et clique dessus ! 15 cartes au chrono, et chaque erreur coûte 2 secondes.",
  commandes: "Clic ou toucher sur l'emote commune (sur l'une ou l'autre carte)",
  pause: false,
  sens: "asc", // ici, le plus petit temps gagne
  format: (s) => String(s).replace(".", ",") + " s",
  lancer(zone, fin) {
    const M = Moteur, p = M.partie(fin);
    const NB = 15;
    const SYMBOLES = [
      "emotes/hype", "emotes/party", "emotes/stonks", "emotes/bigbrain", "emotes/yo", "emotes/facepalm",
      "emotes/sadclown", "emotes/shocked", "emotes/crown", "emotes/devil", "emotes/angry", "emotes/heart",
      "emotes/hugdog", "emotes/money", "emotes/kiss", "darwin-assis", "emotes/prof",
      "noel-pere", "noel-guirlande", "noel-cadeau", "noel-chocolat"
    ].map((n) => "img/" + n + ".png");

    // Construction des 21 cartes (plan projectif d'ordre 4, sur le corps à 4 éléments)
    const MUL = [[0, 0, 0, 0], [0, 1, 2, 3], [0, 2, 3, 1], [0, 3, 1, 2]];
    const cartes = [];
    for (let m = 0; m < 4; m++) for (let b = 0; b < 4; b++) {
      const c = [];
      for (let x = 0; x < 4; x++) c.push(x * 4 + (MUL[m][x] ^ b));
      c.push(16 + m);
      cartes.push(c);
    }
    for (let x = 0; x < 4; x++) cartes.push([0, 1, 2, 3].map((y) => x * 4 + y).concat(20));
    cartes.push([16, 17, 18, 19, 20]);

    const paquet = M.melanger(cartes.slice()).slice(0, NB + 1);
    let pioche = paquet[0], main = paquet[1], tour = 1, debut = null, penalite = 0, bloque = false;

    const boite = M.el("div", "jeu-dom emote-commune");
    const info = M.el("div", "jeu-info", "Carte 1 / " + NB);
    const table = M.el("div", "ec-table");
    const zPioche = M.el("div", "ec-carte ec-pioche");
    const zMain = M.el("div", "ec-carte ec-main");
    const legende = M.el("div", "ec-legende");
    legende.append(M.el("span", null, "Pioche"), M.el("span", null, "Ta carte"));
    table.append(zPioche, zMain);
    boite.append(info, table, legende);
    zone.appendChild(boite);
    SYMBOLES.forEach((src) => M.image(src)); // préchargement

    function commun(a, b) { return a.find((s) => b.includes(s)); }
    function dessinerCarte(div, carte) {
      div.innerHTML = "";
      const tourne = Math.random() * Math.PI * 2;
      M.melanger(carte.slice()).forEach((sym, k) => {
        const im = M.el("img", "ec-symbole");
        im.src = SYMBOLES[sym];
        im.alt = "";
        im.draggable = false;
        // tailles bien variées (environ ±20 %) et emotes tournées dans tous les sens, même à l'envers
        const taille = (k === 0 ? 27 : 25) * M.hasard(0.76, 1.24);
        const a = tourne + (k - 1) * Math.PI / 2;
        const r = k === 0 ? 0 : 30;
        im.style.width = taille + "%";
        im.style.left = (50 + Math.cos(a) * r - taille / 2) + "%";
        im.style.top = (50 + Math.sin(a) * r - taille / 2) + "%";
        im.style.transform = "rotate(" + Math.round(M.hasard(0, 360)) + "deg)";
        p.on(im, "pointerdown", (e) => { e.preventDefault(); choisir(sym, im); });
        div.append(im);
      });
    }
    function afficher() {
      dessinerCarte(zPioche, pioche);
      dessinerCarte(zMain, main);
      info.textContent = "Carte " + tour + " / " + NB + (penalite ? "  ·  pénalités +" + penalite + " s" : "");
    }
    function choisir(sym, im) {
      if (bloque || p.finie()) return;
      if (debut === null) debut = performance.now();
      if (sym === commun(pioche, main)) {
        M.son("piece");
        bloque = true;
        document.querySelectorAll(".ec-symbole").forEach((s) => { if (s.src.endsWith(SYMBOLES[sym].slice(3))) s.classList.add("ec-bon"); });
        p.plusTard(() => {
          bloque = false;
          if (tour === NB) {
            const temps = Math.round(((performance.now() - debut) / 1000 + penalite) * 10) / 10;
            info.textContent = "Bravo ! " + String(temps).replace(".", ",") + " s";
            p.terminer(temps);
            return;
          }
          tour++;
          pioche = main;          // ta carte part sur la pioche…
          main = paquet[tour];    // …et tu en reçois une nouvelle
          afficher();
        }, 220);
      } else {
        M.son("aie");
        penalite += 2;
        im.classList.remove("ec-faux");
        void im.offsetWidth;
        im.classList.add("ec-faux");
        info.textContent = "Carte " + tour + " / " + NB + "  ·  pénalités +" + penalite + " s";
      }
    }
    afficher();
    p.boucle(() => {
      if (debut === null || p.finie()) return;
      const t = (performance.now() - debut) / 1000 + penalite;
      info.textContent = "Carte " + tour + " / " + NB + "  ·  ⏱ " + t.toFixed(1).replace(".", ",") + " s";
    });
    return p.arreter;
  }
});
