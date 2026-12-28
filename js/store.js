/*
  RSVP STORE — where replies are kept.

  - If js/config.js has rsvp.sheetUrl (our Google Sheet "web app" address), every reply is
    sent to the Google Sheet. The guest's own phone also keeps a copy, so "Change my reply"
    works and updates the same row in the Sheet.
  - No sheetUrl + opened on this Mac / home Wi-Fi  → preview: replies stay in this browser.
  - No sheetUrl + opened on the real website       → RSVP is "closed" (shows "opens soon"),
    so no reply can get lost.
  Every function is async, so the rest of the site doesn't care which one is used.
*/
(function () {
  const KEY = 'wedding.rsvps.v1';        // replies kept on this device
  const MINE = 'wedding.myReply.v1';     // id of the reply sent from this device
  const ADMIN = 'wedding.adminKey.v1';   // guest-list password (only on the couple's devices)

  const cfg = (window.WEDDING && window.WEDDING.rsvp) || {};
  const SHEET = /^https?:\/\/[^\s"'<>]+\/exec$/.test(cfg.sheetUrl || '') ? cfg.sheetUrl : '';
  const h = location.hostname;
  const isLocal = location.protocol === 'file:' || !h || h === 'localhost' || h.endsWith('.local') ||
    /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h);

  const read = () => {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; }
    catch (e) { return []; }
  };
  const write = (list) => localStorage.setItem(KEY, JSON.stringify(list));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  // Talk to the Google Sheet. Plain text body = no extra "permission" request from the browser.
  async function sheet(payload) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 20000);
    try {
      const res = await fetch(SHEET, { method: 'POST', body: JSON.stringify(payload), signal: ctl.signal });
      return await res.json();
    } finally { clearTimeout(timer); }
  }
  async function sheetList(key) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 20000);
    try {
      const res = await fetch(`${SHEET}?action=list&key=${encodeURIComponent(key)}`, { signal: ctl.signal });
      return await res.json();
    } finally { clearTimeout(timer); }
  }

  window.RSVPStore = {
    KEY,
    mode: SHEET ? 'sheet' : 'local',
    closed: !SHEET && !isLocal,          // real website without a Sheet yet → don't take replies

    // All replies (guest-list page). With the Sheet this needs the guest-list password.
    async all() {
      if (!SHEET) return read();
      const key = localStorage.getItem(ADMIN) || '';
      if (!key) throw new Error('need-key');
      const res = await sheetList(key);
      if (!res || !res.ok) throw new Error(res && res.error === 'wrong key' ? 'wrong-key' : 'load-failed');
      return res.replies || [];
    },

    // Insert a new reply, or update one that already has an id.
    async save(reply) {
      const list = read();
      const now = new Date().toISOString();
      const old = reply.id ? list.find((r) => r.id === reply.id) : null;
      const rec = old ? { ...old, ...reply, updatedAt: now } : { ...reply, id: reply.id || uid(), createdAt: now, updatedAt: now };
      if (SHEET) {
        const res = await sheet({ action: 'save', reply: rec });
        if (!res || !res.ok) throw new Error((res && res.error) || 'not-saved');
      }
      const i = list.findIndex((r) => r.id === rec.id);
      if (i > -1) list[i] = rec; else list.unshift(rec);
      write(list);
      return rec;
    },

    async remove(id) {
      if (SHEET) {
        const res = await sheet({ action: 'delete', id, key: localStorage.getItem(ADMIN) || '' });
        if (!res || !res.ok) throw new Error((res && res.error) || 'not-deleted');
        return;
      }
      write(read().filter((r) => r.id !== id));
    },

    // Preview-only helpers (the guest-list page hides these when the Sheet is used)
    async addMany(replies) {
      const list = read();
      replies.forEach((r) => list.unshift({ ...r, id: uid() }));
      write(list);
    },
    async clear() { write([]); },

    // "My reply" = the reply sent from this phone/computer, so guests can edit it.
    async mine() {
      const id = localStorage.getItem(MINE);
      return id ? read().find((r) => r.id === id) || null : null;
    },
    setMine(id) { localStorage.setItem(MINE, id); },

    // Guest-list password (kept only on the couple's own devices)
    hasKey() { return !!localStorage.getItem(ADMIN); },
    setKey(k) { localStorage.setItem(ADMIN, k); },
    forgetKey() { localStorage.removeItem(ADMIN); },
  };
})();
