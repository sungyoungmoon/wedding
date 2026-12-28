/* Guest list page (for the couple) */
(() => {
  'use strict';
  const W = window.WEDDING;
  const Store = window.RSVPStore;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  $$('[data-bind]').forEach((el) => {
    const v = el.dataset.bind.split('.').reduce((o, k) => (o == null ? o : o[k]), W);
    if (v != null) el.textContent = v;
  });

  let filter = 'all';
  let query = '';
  const shown = {};

  function timeAgo(iso) {
    const s = (Date.now() - new Date(iso)) / 1000;
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + ' min ago';
    if (s < 86400) return Math.floor(s / 3600) + ' h ago';
    const d = Math.floor(s / 86400);
    return d === 1 ? 'yesterday' : d + ' days ago';
  }

  // Numbers count up smoothly (Apple-style)
  function countTo(el, to) {
    const key = el.dataset.stat;
    const from = shown[key] || 0;
    shown[key] = to;
    if (reduce || from === to) { el.textContent = to; return; }
    const t0 = performance.now();
    const dur = 700;
    (function step(t) {
      const p = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(from + (to - from) * e);
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  // ---- Google Sheet mode: password once per device, then replies come from the Sheet ----
  const live = Store.mode === 'sheet';
  const gate = $('#keygate');
  if (live) {
    $('#mode-note').innerHTML = '<strong>Live.</strong> Replies come from your Google Sheet. You can also open the Sheet itself to see or edit them.';
    $('#sample').hidden = true;
    $('#clear').hidden = true;
  }
  function askKey(msg) {
    gate.hidden = false;
    $('#key-error').hidden = !msg;
    $('#key-error').textContent = msg || '';
    $('#key').focus();
  }
  gate.addEventListener('submit', (e) => {
    e.preventDefault();
    Store.setKey($('#key').value.trim());
    gate.hidden = true;
    render();
  });

  async function render() {
    let all;
    try {
      all = await Store.all();
    } catch (err) {
      if (err.message === 'need-key') return askKey('');
      if (err.message === 'wrong-key') { Store.forgetKey(); return askKey('That password didn\'t work. Please try again.'); }
      toast("Couldn't load replies. Check your internet and try again.");
      return;
    }
    gate.hidden = true;
    const yes = all.filter((r) => r.attending);
    const no = all.filter((r) => !r.attending);
    const people = yes.reduce((n, r) => n + (r.partySize || 1), 0);
    const kids = yes.reduce((n, r) => n + (r.guests || []).filter((g) => g.type === 'child').length, 0);
    const diet = yes.filter((r) => r.dietary).length;

    countTo($('[data-stat="people"]'), people);
    countTo($('[data-stat="yes"]'), yes.length);
    countTo($('[data-stat="no"]'), no.length);
    countTo($('[data-stat="diet"]'), diet);
    $('[data-stat="people-sub"]').textContent = `${people - kids} adults · ${kids} ${kids === 1 ? 'kid' : 'kids'}`;

    const q = query.toLowerCase();
    const list = all.filter((r) => {
      if (filter === 'yes' && !r.attending) return false;
      if (filter === 'no' && r.attending) return false;
      if (!q) return true;
      const hay = [r.name, r.contact, r.dietary, r.message, ...(r.guests || []).map((g) => g.name)].join(' ').toLowerCase();
      return hay.includes(q);
    });

    $('#empty').hidden = all.length > 0;
    $('#list').hidden = all.length === 0;
    $('#list').innerHTML = list.map((r, i) => {
      const initial = esc((r.name || '?').trim().charAt(0).toUpperCase());
      const guests = (r.guests || []).map((g, j) => esc(g.name || `Guest ${j + 2}`) + (g.type === 'child' ? ' <span style="color:var(--text-3)">(child)</span>' : ''));
      const detail = r.attending
        ? `<div>${guests.length ? `<b>With:</b> ${guests.join(', ')}` : '<b>Coming alone</b>'}</div>`
          + (r.dietary ? `<div><b>Food:</b> ${esc(r.dietary)}</div>` : '')
        : '';
      const note = r.message ? `<div class="g-note">“${esc(r.message)}”</div>` : '';
      return `
        <li class="g-row ${r.attending ? 'is-yes' : 'is-no'}" style="--d:${Math.min(i, 12) * 40}ms">
          <div class="g-avatar" aria-hidden="true">${initial}</div>
          <div style="min-width:0">
            <div class="g-name">${esc(r.name)}</div>
            <div class="g-meta">${r.contact ? esc(r.contact) + ' · ' : ''}${timeAgo(r.updatedAt || r.createdAt)}</div>
          </div>
          <span class="pill ${r.attending ? 'pill--yes' : 'pill--no'}">${r.attending ? `Going · ${r.partySize}` : "Can't go"}</span>
          <div class="g-detail">${detail}${note}</div>
          <button class="g-del" data-del="${esc(r.id)}" aria-label="Delete reply from ${esc(r.name)}" type="button">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M5 7h14M10 11v6M14 11v6M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V4h6v3"/></svg>
          </button>
        </li>`;
    }).join('') || (all.length ? '<li class="g-row" style="grid-template-columns:1fr;color:var(--text-2)">No matches.</li>' : '');
  }

  // Search + filter
  $('#search').addEventListener('input', (e) => { query = e.target.value.trim(); render(); });
  $$('input[name="filter"]').forEach((r) => r.addEventListener('change', () => { filter = r.value; render(); }));

  // Delete one
  $('#list').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-del]');
    if (!b) return;
    if (!confirm('Delete this reply?')) return;
    try { await Store.remove(b.dataset.del); }
    catch (err) { toast("Couldn't delete it. Please try again."); return; }
    render();
  });

  // Clear all
  $('#clear').addEventListener('click', async () => {
    if (!confirm('Delete ALL replies in this preview?')) return;
    await Store.clear();
    render();
  });

  // Sample data (made-up names) so you can see a full list
  $('#sample').addEventListener('click', async () => {
    const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString();
    await Store.addMany([
      { attending: true, name: 'Minji Park', contact: 'minji@example.com', partySize: 2, guests: [{ name: 'Daniel Park', type: 'adult' }], dietary: '', message: 'So happy for you both!', createdAt: ago(80), updatedAt: ago(80) },
      { attending: true, name: 'Emily Carter', contact: '555-0142', partySize: 4, guests: [{ name: 'James Carter', type: 'adult' }, { name: 'Lily', type: 'child' }, { name: 'Max', type: 'child' }], dietary: 'Lily: no nuts', message: '', createdAt: ago(60), updatedAt: ago(60) },
      { attending: false, name: 'Aunt Hyejin', contact: '', partySize: 0, guests: [], dietary: '', message: "I'm so sorry I can't make it. Sending all my love!", createdAt: ago(40), updatedAt: ago(40) },
      { attending: true, name: 'Chris Lee', contact: 'chris.lee@example.com', partySize: 1, guests: [], dietary: 'Vegetarian', message: 'Wouldn\'t miss it.', createdAt: ago(26), updatedAt: ago(26) },
      { attending: true, name: 'Jiwoo Kim', contact: '555-0199', partySize: 3, guests: [{ name: 'Sora Kim', type: 'adult' }, { name: 'Haneul', type: 'child' }], dietary: '', message: '', createdAt: ago(5), updatedAt: ago(5) },
      { attending: false, name: 'Ben Ortiz', contact: 'ben@example.com', partySize: 0, guests: [], dietary: '', message: 'Congrats! We\'ll celebrate when you\'re back.', createdAt: ago(2), updatedAt: ago(2) },
    ]);
    render();
    toast('Added 6 sample replies');
  });

  // Export to CSV (opens in Excel / Numbers / Google Sheets)
  $('#export').addEventListener('click', async () => {
    let all;
    try { all = await Store.all(); } catch (err) { toast("Couldn't load replies."); return; }
    const cell = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const head = ['Name', 'Contact', 'Status', 'People', 'Kids', 'Guest names', 'Food needs', 'Note', 'Replied at'];
    const rows = all.map((r) => [
      r.name, r.contact, r.attending ? 'Going' : "Can't go", r.attending ? r.partySize : 0,
      (r.guests || []).filter((g) => g.type === 'child').length,
      (r.guests || []).map((g, j) => (g.name || `Guest ${j + 2}`) + (g.type === 'child' ? ' (child)' : '')).join('; '),
      r.dietary, r.message, new Date(r.updatedAt || r.createdAt).toLocaleString(),
    ]);
    const csv = '﻿' + [head, ...rows].map((row) => row.map(cell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'wedding-guest-list.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Guest list downloaded');
  });

  const toastEl = $('.toast');
  let tt;
  function toast(m) {
    toastEl.textContent = m;
    toastEl.classList.add('is-on');
    clearTimeout(tt);
    tt = setTimeout(() => toastEl.classList.remove('is-on'), 2200);
  }

  // Live update if a guest replies in another tab
  addEventListener('storage', (e) => { if (e.key === Store.KEY) render(); });
  // Live: check the Sheet again every minute, and when you come back to this tab
  if (live) {
    setInterval(() => { if (Store.hasKey() && !document.hidden) render(); }, 60000);
    addEventListener('focus', () => { if (Store.hasKey()) render(); });
  }
  render();
})();
