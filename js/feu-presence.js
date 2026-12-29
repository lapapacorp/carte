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
    if (u.id !== idActuel) { rejoindre(s.sb, u); if (!chatLance && !window.FeuDeCamp) { chatLance = true; ecouterChat(); } return; }
    // l'avatar a changé dans l'éditeur : on prévient le campement
    const cfg = avatar(), j = JSON.stringify(cfg);
    if (canal && j !== dernier) { dernier = j; canal.track(charge(u)); }
  }

  // 💸 commandes payantes tapées dans le chat (!chamallow, !feu, !confettis, !prout) :
  // la page de la personne connectée les paie en papamoula puis prévient le campement.
  // Un message n'est traité qu'une fois, même si la carte et le feu sont ouverts dans deux onglets.
  window.FeuCommande = {
    prendre(idMsg) {
      const cle = "feu-cmd-" + idMsg;
      try { if (localStorage.getItem(cle)) return false; localStorage.setItem(cle, Date.now()); setTimeout(() => localStorage.removeItem(cle), 60000); } catch (e) {}
      return true;
    }
  };
  const PAYANTES = ["confettis", "prout", "feu", "chamallow"];
  function ecouterChat() {
    const chaine = (window.CONFIG && window.CONFIG.chaineTwitch) || "papajoue";
    let ws;
    const ouvrir = () => {
      ws = new WebSocket("wss://irc-ws.chat.twitch.tv:443");
      ws.onopen = () => { ws.send("CAP REQ :twitch.tv/tags"); ws.send("PASS SCHMOOPIIE"); ws.send("NICK justinfan" + Math.floor(10000 + Math.random() * 80000)); ws.send("JOIN #" + chaine); };
      ws.onmessage = (ev) => String(ev.data).split("\r\n").forEach(async (l) => {
        if (l.startsWith("PING")) { ws.send("PONG :tmi.twitch.tv"); return; }
        const m = l.match(/^(?:@(\S+) )?:(\w+)!\S+ PRIVMSG #\S+ :!(\w+)/);
        if (!m || !canal || !idActuel) return;
        const tags = {}; (m[1] || "").split(";").forEach((kv) => { const [k, v] = kv.split("="); tags[k] = v; });
        const s2 = window.CarteSession, u = s2 && s2.utilisateur();
        if (!u || identite(u).login !== m[2].toLowerCase()) return;
        const nom = m[3].toLowerCase();
        if (!PAYANTES.includes(nom) || !window.FeuCommande.prendre(tags.id || l)) return;
        try {
          const { data } = await s2.sb.rpc("carte_papamoula_depenser", { p_article: nom });
          if (data && data.ok) canal.send({ type: "broadcast", event: "evt", payload: { t: "action", id: idActuel, action: nom } });
        } catch (e) {}
      });
      ws.onclose = () => setTimeout(ouvrir, 8000);
    };
    ouvrir();
  }
  let chatLance = false;
  window.FeuPresence = {
    canal: null,
    // une action (coucou, cœurs, chamallow…) que tout le campement verra
    action: (nom) => { if (canal && idActuel) canal.send({ type: "broadcast", event: "evt", payload: { t: "action", id: idActuel, action: nom } }); }
  };
  setInterval(surveiller, ESSAI_MS);
  setTimeout(surveiller, 600);
})();
