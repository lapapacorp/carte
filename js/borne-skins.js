// 🕹️ Les skins de la borne d'arcade : achetés en papamoula, choisis dans « Mon avatar » → onglet Borne
window.SkinsBorne = (function () {
  const SKINS = [
    { id: "", nom: "Borne classique", pm: 0 },
    { id: "bois", nom: "Borne en bois cosy", pm: 50000 },
    { id: "givree", nom: "Borne givrée", pm: 60000 },
    { id: "rougenoir", nom: "Borne rouge et noire", pm: 75000 },
    { id: "vertblanc", nom: "Borne vert prairie", pm: 75000 },
    { id: "bleucosmique", nom: "Borne bleu cosmique", pm: 75000 },
    { id: "jaunelectrique", nom: "Borne jaune électrique", pm: 75000 },
    { id: "bonbon", nom: "Borne bonbon", pm: 90000 },
    { id: "noire", nom: "Borne noire néon", pm: 100000 },
    { id: "synthwave", nom: "Borne synthwave 80s", pm: 120000 },
    { id: "licorne", nom: "Borne super-licorne", pm: 150000 },
    { id: "doree", nom: "Borne dorée de luxe", pm: 200000 }
  ];
  const CLE = "carte-borne";
  const actuel = () => { try { return localStorage.getItem(CLE) || ""; } catch (e) { return ""; } };
  function appliquer(id) {
    document.querySelectorAll(".borne:not(.skin-mini)").forEach((b) => {
      SKINS.forEach((s) => s.id && b.classList.remove("skin-" + s.id));
      if (id) b.classList.add("skin-" + id);
    });
  }
  function choisir(id) { try { localStorage.setItem(CLE, id); } catch (e) { /* stockage indisponible */ } appliquer(id); }
  // une borne qu'on n'a plus (autre appareil, achats pas encore lus) revient à la classique
  async function verifier() {
    const id = actuel();
    if (!id) return;
    if (window.Papamoula && Papamoula.connecte()) { await Papamoula.achats(); if (!Papamoula.possede("borne", id)) choisir(""); }
  }
  document.addEventListener("DOMContentLoaded", () => appliquer(actuel()));
  if (document.readyState !== "loading") appliquer(actuel());
  return { SKINS, actuel, appliquer, choisir, verifier };
})();
