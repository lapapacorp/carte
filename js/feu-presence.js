// 🔥 LE FEU DE CAMP : quand on est connecté sur la carte, notre avatar rejoint le campement
// (présence en temps réel Supabase : canal « carte-feu », personne n'écrit dans la base)
(function () {
  const ESSAI_MS = 2000;
  let canal = null, dernier = "", idActuel = null;

  // le pseudo Twitch (login en minuscules, pour reconnaître les messages du chat)
  function identite(u) {
    const m = (u && u.user_metadata) || {};
    const pseudo = m.nickname || m.full_name || m.name || m.preferred_username || "Viewer";
    const login = String(m.slug || m.preferred_username || m.user_name || m.name || pseudo).toLowerCase();
    return { id: u.id, pseudo, login };
  }
  function avatar() {
    try { return window.Avatar && window.Avatar.existe() ? window.Avatar.charger() : null; } catch (e) { return null; }
  }
  function charge(u) {
    return Object.assign(identite(u), { cfg: avatar(), depuis: Date.now() });
  }

  async function rejoindre(sb, u) {
    if (canal) { try { await sb.removeChannel(canal); } catch (e) {} }
    idActuel = u.id;
    canal = sb.channel("carte-feu", { config: { presence: { key: u.id }, broadcast: { self: true } } });
    canal.subscribe(async (etat) => {
      if (etat !== "SUBSCRIBED") return;
      const c = charge(u); dernier = JSON.stringify(c.cfg);
      await canal.track(c);
    });
    window.FeuPresence.canal = canal;
  }

  function surveiller() {
    const s = window.CarteSession;
    if (!s || !s.sb) return;
    const u = s.utilisateur();
    if (!u) {
      if (canal) { s.sb.removeChannel(canal); canal = null; idActuel = null; window.FeuPresence.canal = null; }
      return;
    }
    if (u.id !== idActuel) { rejoindre(s.sb, u); return; }
    // l'avatar a changé dans l'éditeur : on prévient le campement
    const cfg = avatar(), j = JSON.stringify(cfg);
    if (canal && j !== dernier) { dernier = j; canal.track(charge(u)); }
  }

  window.FeuPresence = {
    canal: null,
    // une action (coucou, cœurs, chamallow…) que tout le campement verra
    action: (nom) => { if (canal && idActuel) canal.send({ type: "broadcast", event: "action", payload: { id: idActuel, action: nom } }); }
  };
  setInterval(surveiller, ESSAI_MS);
  setTimeout(surveiller, 600);
})();
