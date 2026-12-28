/* =========================================================
   Wedding website — animations + RSVP
   ========================================================= */
(() => {
  'use strict';

  const W = window.WEDDING;
  const Store = window.RSVPStore;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const easeInOut = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const escapeHTML = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- 1. Put wedding details into the page ---------- */
  const get = (path) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), W);
  $$('[data-bind]').forEach((el) => {
    const v = get(el.dataset.bind);
    if (v != null) el.textContent = v;
  });
  document.title = `${W.couple.one} & ${W.couple.two} · ${W.dateShort}`;
  $('.hero__names').setAttribute('aria-label', `${W.couple.one} and ${W.couple.two}`);

  /* ---------- 1b. Gift registry cards (from config.js) ---------- */
  (() => {
    const ICONS = {
      gift: '<path d="M5 13.5h22V25a2 2 0 01-2 2H7a2 2 0 01-2-2z"/><path d="M3.5 9.5h25v4h-25z"/><path d="M16 9.5V27"/><path d="M16 9.5c-1.6-3.6-6.5-5.2-6.5-2.2 0 2 3.3 2.2 6.5 2.2zM16 9.5c1.6-3.6 6.5-5.2 6.5-2.2 0 2-3.3 2.2-6.5 2.2z"/>',
      trip: '<path d="M28 4L3.5 13.5l9 3.8L28 4z"/><path d="M28 4l-9.5 24-6-10.7"/><path d="M12.5 17.3V24l3.6-3.5"/>',
      home: '<path d="M4.5 14.5L16 5l11.5 9.5"/><path d="M8 12v14h16V12"/><path d="M13 26v-7h6v7"/>',
      bag: '<path d="M7 10.5h18L23.5 27h-15z"/><path d="M12 13.5V9.5a4 4 0 018 0v4"/>',
    };
    const items = (W.registry && W.registry.items) || [];
    const sec = $('#registry');
    if (!items.length) {
      // nothing to show: hide the section and every link to it
      sec.hidden = true;
      $$('a[href="#registry"]').forEach((a) => { a.closest('li') ? (a.closest('li').hidden = true) : (a.hidden = true); });
      return;
    }
    const safeURL = (u) => (/^https?:\/\//i.test(u || '') ? u : '');
    const box = $('.gifts', sec);
    box.style.setProperty('--n', Math.min(items.length, 3));
    box.innerHTML = items.map((it, i) => {
      const icon = `<svg class="gift__icon" viewBox="0 0 32 32" aria-hidden="true">${(ICONS[it.icon] || ICONS.gift).replace(/<path /g, '<path pathLength="1" ')}</svg>`;
      if (it.fund) {
        // our own House fund: opens the Venmo / Zelle panel (no fees)
        return `<div class="gift-cell" data-reveal style="--d:${i * 110}ms"><button type="button" class="gift" data-fund aria-haspopup="dialog">
          ${icon}
          <p class="gift__store">${escapeHTML(it.store || '')}</p>
          <h3 class="gift__title">${escapeHTML(it.title || '')}</h3>
          <p class="gift__text">${escapeHTML(it.text || '')}</p>
          <span class="gift__cta gift__cta--in">${escapeHTML(it.cta || 'Give to our fund')}<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5L8 6l-3.5 3.5"/></svg></span>
        </button></div>`;
      }
      const url = safeURL(it.url);
      const tag = url ? 'a' : 'div';
      const attrs = url
        ? ` href="${escapeHTML(url)}" target="_blank" rel="noopener" aria-label="${escapeHTML(`${it.title} on ${it.store} (opens in a new tab)`)}"`
        : '';
      const cta = url
        ? `<span class="gift__cta">${escapeHTML(it.cta || 'View registry')}<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 8.5l5-5M4.5 3.5h4v4"/></svg></span>`
        : '<span class="gift__cta gift__cta--soon">Link coming soon</span>';
      return `<div class="gift-cell" data-reveal style="--d:${i * 110}ms"><${tag} class="gift${url ? '' : ' is-soon'}"${attrs}>
          ${icon}
          <p class="gift__store">${escapeHTML(it.store || '')}</p>
          <h3 class="gift__title">${escapeHTML(it.title || '')}</h3>
          <p class="gift__text">${escapeHTML(it.text || '')}</p>
          ${cta}
        </${tag}></div>`;
    }).join('');
  })();

  /* ---------- 2. Photos: show the real photo once it loads ---------- */
  $$('.photo img').forEach((img) => {
    const ok = () => img.closest('.photo').classList.add('has-img');
    if (img.complete && img.naturalWidth) ok();
    else img.addEventListener('load', ok, { once: true });
  });

  /* ---------- 3. Hero names: letters float in, one by one ---------- */
  (() => {
    let i = 0;
    const parts = $$('.hero__names .name, .hero__names .amp');
    parts.forEach((part) => {
      part.setAttribute('aria-hidden', 'true');
      if (part.hasAttribute('data-split')) {
        const text = part.textContent.trim();
        part.textContent = '';
        [...text].forEach((c) => {
          const s = document.createElement('span');
          s.className = 'ch';
          s.style.setProperty('--i', i++);
          s.textContent = c;
          part.appendChild(s);
        });
      } else {
        part.classList.add('ch');
        part.style.setProperty('--i', i++ + 1);
      }
    });
  })();

  /* ---------- 4. Fade-up when things scroll into view ---------- */
  const revealIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('is-in');
        revealIO.unobserve(e.target);
      }
    });
  }, { rootMargin: '0px 0px -10% 0px', threshold: 0.01 });
  $$('[data-reveal]').forEach((el) => revealIO.observe(el));

  /* ---------- 5. Top bar: blur when scrolled, mobile menu, active link ---------- */
  const nav = $('#nav');
  const menu = $('#menu');
  const menuBtn = $('.nav__menu');
  function setMenu(open) {
    menu.classList.toggle('is-open', open);
    nav.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    document.documentElement.classList.toggle('no-scroll', open);
  }
  menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
  $$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.classList.contains('is-open')) setMenu(false); });

  const navLinks = $$('.nav__links a');
  const spyIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) navLinks.forEach((a) => a.classList.toggle('is-active', a.hash === '#' + e.target.id));
    });
  }, { rootMargin: '-45% 0px -54% 0px' });
  ['story', 'photos', 'schedule', 'venue', 'faq', 'rsvp', 'registry'].forEach((id) => spyIO.observe(document.getElementById(id)));

  /* ---------- 6. Big hero photo grows to full screen ---------- */
  const media = $('.hero-media');
  const frame = $('.hero-media__frame');
  const mediaPhoto = $('.photo', frame);
  const shade = $('.hero-media__shade');
  const caption = $('.hero-media__caption');
  let cssNavH = 48;          // top bar height, read once (not on every scroll)
  function updateMedia(r = media.getBoundingClientRect(), vw = frame.clientWidth) {
    const vh = innerHeight;
    if (r.bottom < 0 || r.top > vh) return;
    const p = reduce ? 1 : clamp(-r.top / (r.height - vh));
    const e = easeInOut(clamp(p / .62));
    const navH = cssNavH;
    const startW = Math.min(vw - 40, 1040);
    const startH = vw > 734 ? Math.min(vh * .72, startW * .6) : Math.min(vh * .66, startW * 1.3);
    const top = Math.min((vh - startH) / 2, navH + 20);
    const bottom = vh - startH - top;
    const side = (vw - startW) / 2;
    const k = 1 - e;
    const px = (v) => Math.round(v * k);   // whole pixels = no thin seams
    frame.style.clipPath = `inset(${px(top)}px ${px(side)}px ${px(bottom)}px ${px(side)}px round ${px(28)}px)`;
    mediaPhoto.style.transform = `scale(${(1.14 - .14 * e).toFixed(4)})`;
    const c = clamp((p - .58) / .22);
    shade.style.opacity = c;
    caption.style.opacity = c;
    caption.style.transform = `translateY(${(1 - c) * 30}px)`;
  }

  /* ---------- 7. Words light up as you scroll ---------- */
  const stmt = $('[data-words]');
  const words = [];
  (() => {
    const nodes = [...stmt.childNodes];
    stmt.textContent = '';
    nodes.forEach((n) => {
      const isKey = n.nodeType === 1 && n.classList.contains('key');
      const text = n.textContent.replace(/\s+/g, ' ');
      text.split(/(\s+)/).forEach((t) => {
        if (!t) return;
        if (/^\s+$/.test(t)) { stmt.appendChild(document.createTextNode(' ')); return; }
        const s = document.createElement('span');
        s.className = 'w' + (isKey ? ' key' : '');
        s.textContent = t;
        stmt.appendChild(s);
        words.push(s);
      });
    });
  })();
  let litCount = -1;
  function updateWords(r = stmt.getBoundingClientRect()) {
    const vh = innerHeight;
    const start = vh * .85;
    const end = vh * .3;
    const p = reduce ? 1 : clamp((start - r.top) / (r.height + start - end));
    const n = Math.round(p * words.length);
    if (n === litCount) return;
    litCount = n;
    words.forEach((w, i) => w.classList.toggle('lit', i < n));
  }

  /* ---------- 8. Countdown + D-day ---------- */
  const target = new Date(W.date);
  const units = { d: $('[data-unit="d"]'), h: $('[data-unit="h"]'), m: $('[data-unit="m"]'), s: $('[data-unit="s"]') };
  const pad = (n) => String(n).padStart(2, '0');
  function setNum(el, v) {
    if (el.textContent === v) return;
    el.textContent = v;
    if (reduce) return;
    el.classList.remove('tick');
    void el.offsetWidth;
    el.classList.add('tick');
  }
  function tickCountdown() {
    const now = new Date();
    let diff = Math.max(0, target - now);
    const d = Math.floor(diff / 864e5); diff -= d * 864e5;
    const h = Math.floor(diff / 36e5); diff -= h * 36e5;
    const m = Math.floor(diff / 6e4); diff -= m * 6e4;
    const s = Math.floor(diff / 1000);
    setNum(units.d, String(d));
    setNum(units.h, pad(h));
    setNum(units.m, pad(m));
    setNum(units.s, pad(s));
    $('[data-unit-label="d"]').textContent = d === 1 ? 'day' : 'days';
    const startOf = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate());
    const dd = Math.round((startOf(target) - startOf(now)) / 864e5);
    $('#dday').textContent = dd > 1 ? `${dd} days to go` : dd === 1 ? 'Tomorrow!' : dd === 0 ? 'Today is the day!' : 'We got married!';
  }
  tickCountdown();
  setInterval(tickCountdown, 1000);

  /* ---------- 9. Our story: photo stays, chapters scroll past ---------- */
  const chapters = $$('.story__chapter');
  const storyPhotos = $$('.story__stage .photo');
  const storyDots = $$('.story__dots span');
  function setChapter(i) {
    chapters.forEach((c, j) => c.classList.toggle('is-active', i === j));
    storyPhotos.forEach((p, j) => p.classList.toggle('is-active', i === j));
    storyDots.forEach((d, j) => d.classList.toggle('is-active', i === j));
  }
  const mobile = matchMedia('(max-width: 833px)');
  let storyIO;
  function watchStory() {
    if (storyIO) storyIO.disconnect();
    storyIO = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) setChapter(chapters.indexOf(e.target)); });
    }, { rootMargin: mobile.matches ? '-74% 0px -24% 0px' : '-48% 0px -50% 0px' });
    chapters.forEach((c) => storyIO.observe(c));
  }
  watchStory();
  mobile.addEventListener('change', watchStory);

  /* ---------- 10. Photo carousel + photo viewer ---------- */
  const car = $('.carousel');
  const prevBtn = $('.paddle--prev');
  const nextBtn = $('.paddle--next');
  const cards = $$('.card', car);
  const stepSize = () => Math.max(car.clientWidth * .7, 280);
  prevBtn.addEventListener('click', () => car.scrollBy({ left: -stepSize(), behavior: reduce ? 'auto' : 'smooth' }));
  nextBtn.addEventListener('click', () => car.scrollBy({ left: stepSize(), behavior: reduce ? 'auto' : 'smooth' }));
  function updatePaddles() {
    prevBtn.disabled = car.scrollLeft < 4;
    nextBtn.disabled = car.scrollLeft + car.clientWidth > car.scrollWidth - 4;
  }
  car.addEventListener('scroll', () => requestAnimationFrame(updatePaddles), { passive: true });
  updatePaddles();

  const lb = $('.lightbox');
  const lbStage = $('.lightbox__stage');
  const lbCount = $('.lightbox__count');
  let lbIndex = 0;
  let lastFocus = null;
  function lbShow(i, dir = 0) {
    lbIndex = (i + cards.length) % cards.length;
    const card = cards[lbIndex];
    const src = $('.photo', card);
    const ph = src.cloneNode(true);
    const img = $('img', src);
    const r = img && img.naturalWidth ? img.naturalWidth / img.naturalHeight : (card.classList.contains('card--wide') ? 4 / 3 : 3 / 4);
    ph.style.setProperty('--r', r);
    ph.style.setProperty('--from', dir > 0 ? '60px' : dir < 0 ? '-60px' : '0px');
    const lbImg = $('img', ph);
    if (lbImg) lbImg.loading = 'eager';
    $$('.photo', lbStage).forEach((old) => {
      old.classList.add('is-leaving');
      setTimeout(() => old.remove(), 320);
    });
    lbStage.appendChild(ph);
    lbCount.textContent = `${lbIndex + 1} / ${cards.length}`;
  }
  function lbOpen(i) {
    lastFocus = document.activeElement;
    lb.hidden = false;
    requestAnimationFrame(() => lb.classList.add('is-open'));
    document.documentElement.classList.add('no-scroll');
    lbStage.textContent = '';
    lbShow(i);
    $('.lightbox__close').focus();
  }
  function lbClose() {
    lb.classList.remove('is-open');
    document.documentElement.classList.remove('no-scroll');
    setTimeout(() => { lb.hidden = true; lbStage.textContent = ''; }, 400);
    if (lastFocus) lastFocus.focus();
  }
  cards.forEach((card, i) => card.addEventListener('click', () => lbOpen(i)));
  $('.lightbox__close').addEventListener('click', lbClose);
  $('.lightbox__prev').addEventListener('click', () => lbShow(lbIndex - 1, -1));
  $('.lightbox__next').addEventListener('click', () => lbShow(lbIndex + 1, 1));
  lb.addEventListener('click', (e) => { if (e.target === lb || e.target === lbStage) lbClose(); });
  addEventListener('keydown', (e) => {
    if (lb.hidden) return;
    if (e.key === 'Escape') lbClose();
    if (e.key === 'ArrowLeft') lbShow(lbIndex - 1, -1);
    if (e.key === 'ArrowRight') lbShow(lbIndex + 1, 1);
  });
  let touchX = null;
  lb.addEventListener('touchstart', (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', (e) => {
    if (touchX == null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) lbShow(lbIndex + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
    touchX = null;
  });

  /* ---------- 11. Schedule: line fills as you scroll ---------- */
  const tl = $('.timeline');
  const tlFill = $('.timeline__fill');
  const tlItems = $$('.timeline li');
  let tlOffsets = tlItems.map((li) => li.offsetTop);   // read once, refreshed on resize
  function updateTimeline(r = tl.getBoundingClientRect()) {
    if (r.bottom < -200 || r.top > innerHeight + 200) return;
    const line = innerHeight * .62;
    const y = reduce ? r.height : line - r.top;
    tlFill.style.transform = `scaleY(${clamp(y / (r.height - 40))})`;
    tlItems.forEach((li, i) => li.classList.toggle('is-passed', y >= tlOffsets[i] + 14));
  }

  /* ---------- 12. Venue buttons ---------- */
  const fullAddress = `${W.venue.name}, ${W.venue.address}`;
  const q = encodeURIComponent(fullAddress);
  $('[data-map="google"]').href = `https://www.google.com/maps/search/?api=1&query=${q}`;
  $('[data-map="apple"]').href = `https://maps.apple.com/?q=${q}`;
  /* ---------- House fund panel (our own, no fees: Venmo / Zelle) ---------- */
  (() => {
    const sheet = $('#fund');
    if (!sheet) return;
    const F = (W.registry && W.registry.fund) || {};
    const venmo = String(F.venmo || '').trim().replace(/^@/, '');
    const venmoOK = /^[A-Za-z0-9_-]{1,40}$/.test(venmo);
    const zelle = String(F.zelle || '').trim();

    const vRow = $('[data-pay="venmo"]', sheet);
    const vBtn = $('.pay__go', vRow);
    $('.pay__id', vRow).textContent = venmoOK ? '@' + venmo : 'Coming soon';
    vRow.classList.toggle('is-soon', !venmoOK);
    if (venmoOK) vBtn.href = `https://venmo.com/u/${encodeURIComponent(venmo)}`;
    else { vBtn.removeAttribute('href'); vBtn.setAttribute('aria-disabled', 'true'); vBtn.tabIndex = -1; }

    const zRow = $('[data-pay="zelle"]', sheet);
    const zBtn = $('.pay__copy', zRow);
    $('.pay__id', zRow).textContent = zelle || 'Coming soon';
    zRow.classList.toggle('is-soon', !zelle);
    zBtn.disabled = !zelle;
    // phone numbers are copied as plain digits (every bank app accepts that)
    const zelleCopy = zelle.includes('@') ? zelle : zelle.replace(/[^\d+]/g, '');
    zBtn.addEventListener('click', async () => {
      await copyText(zelleCopy);
      zBtn.textContent = 'Copied';
      toast('Zelle info copied');
      setTimeout(() => { zBtn.textContent = 'Copy'; }, 1800);
    });

    // Zelle QR code (only a picture in our images folder, or an https link)
    const qr = String(F.zelleQR || '').trim();
    const qrBox = $('.pay__qr', zRow);
    if (zelle && /^(images\/[\w.-]+\.(png|jpe?g|svg|webp)|https:\/\/[^\s"'<>]+)$/i.test(qr)) {
      $('.pay__qr-img', qrBox).src = qr;
      qrBox.hidden = false;
      const tog = $('.pay__qr-toggle', qrBox);
      tog.addEventListener('click', () => {
        const open = qrBox.classList.toggle('is-open');
        tog.setAttribute('aria-expanded', String(open));
        tog.textContent = open ? 'Hide QR code' : 'Show QR code';
      });
    }

    const panelEl = $('.sheet__panel', sheet);
    let lastFocus = null, closeTimer;
    function openFund() {
      clearTimeout(closeTimer);
      lastFocus = document.activeElement;
      sheet.hidden = false;
      document.documentElement.classList.add('no-scroll');
      requestAnimationFrame(() => requestAnimationFrame(() => sheet.classList.add('is-open')));
      $('.sheet__close', sheet).focus({ preventScroll: true });
    }
    function closeFund() {
      if (sheet.hidden) return;
      sheet.classList.remove('is-open');
      document.documentElement.classList.remove('no-scroll');
      closeTimer = setTimeout(() => { sheet.hidden = true; }, reduce ? 0 : 380);
      if (lastFocus) lastFocus.focus({ preventScroll: true });
    }
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-fund]')) openFund();
      else if (e.target.closest('#fund [data-close]')) closeFund();
    });
    addEventListener('keydown', (e) => {
      if (sheet.hidden) return;
      if (e.key === 'Escape') closeFund();
      if (e.key === 'Tab') {            // keep keyboard focus inside the panel
        const f = $$('button:not([disabled]), a[href]', panelEl);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  })();

  // real map + the address on two lines (street, then city)
  const mapFrame = $('.venue-map iframe');
  if (mapFrame) mapFrame.src = `https://maps.google.com/maps?q=${q}&z=14&output=embed`;
  const comma = W.venue.address.indexOf(',');
  if (comma > 0) {
    $('.venue-addr__street').textContent = W.venue.address.slice(0, comma);
    $('.venue-addr__city').textContent = W.venue.address.slice(comma + 1).trim();
  } else {
    $('.venue-addr__street').textContent = W.venue.address;
    $('.venue-addr__city').textContent = '';
  }
  $('[data-copy="address"]').addEventListener('click', async () => {
    await copyText(fullAddress);
    toast('Address copied');
  });
  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); }
    catch (e) {
      const t = document.createElement('textarea');
      t.value = text; t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove();
    }
  }

  /* ---------- 13. FAQ open/close ---------- */
  $$('.faq__q').forEach((btn) => btn.addEventListener('click', () => {
    const item = btn.closest('.faq__item');
    const open = !item.classList.contains('is-open');
    item.classList.toggle('is-open', open);
    btn.setAttribute('aria-expanded', String(open));
  }));

  /* ---------- 14. Add to calendar (.ics file) ---------- */
  function downloadICS() {
    const fmt = (d) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n');
    const start = new Date(W.date);
    const end = new Date(W.endDate);
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Our Wedding//EN', 'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      `UID:wedding-${start.getTime()}@our-wedding`,
      `DTSTAMP:${fmt(new Date())}`,
      `DTSTART:${fmt(start)}`,
      `DTEND:${fmt(end)}`,
      `SUMMARY:${esc(`${W.couple.one} & ${W.couple.two}'s Wedding`)}`,
      `LOCATION:${esc(fullAddress)}`,
      `DESCRIPTION:${esc("We can't wait to celebrate with you!")}`,
      'END:VEVENT', 'END:VCALENDAR',
    ].join('\r\n');
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'our-wedding.ics';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Calendar file downloaded');
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-action="calendar"]')) downloadICS();
  });

  /* ---------- 15. Toast message ---------- */
  const toastEl = $('.toast');
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-on'), 2200);
  }

  /* =========================================================
     16. RSVP form
     ========================================================= */
  const form = $('#rsvp-form');
  const stepForm = $('.rsvp-form-step');
  const stepDone = $('.rsvp-done');
  const more = $('.rsvp-more');
  const goingBox = $('.rsvp-going');
  const choice = $('#choice');
  const choiceError = $('#choice-error');
  const nameField = $('#field-name');
  const submitBtn = $('.rsvp-submit');
  const countOut = $('#party-count');
  const rowsEl = $('#guest-rows');
  const [minusBtn, plusBtn] = $$('.stepper button');
  const MAX = W.maxPartySize || 6;
  let party = 1;
  let extra = [];          // extra guests: [{ name, type: 'adult' | 'child' }]
  let editingId = null;
  let replied = false;

  function onChoice() {
    const v = form.elements.attending.value;
    more.classList.add('is-open');
    goingBox.classList.toggle('is-open', v === 'yes');
    submitBtn.textContent = v === 'yes' ? 'Send RSVP' : 'Send reply';
    choiceError.hidden = true;
  }
  form.addEventListener('change', (e) => { if (e.target.name === 'attending') onChoice(); });

  function readRows() {
    $$('.guest-row', rowsEl).forEach((row, i) => {
      const checked = $('input[type="radio"]:checked', row);
      extra[i] = { name: $('input[type="text"]', row).value.trim(), type: checked ? checked.value : 'adult' };
    });
  }
  function makeRow(i, g) {
    const n = i + 2;
    const row = document.createElement('div');
    row.className = 'guest-row';
    row.innerHTML = `
      <div class="field">
        <label for="g${n}">Guest ${n} name</label>
        <input type="text" id="g${n}" placeholder=" " autocomplete="off" value="${escapeHTML(g.name)}">
      </div>
      <div class="seg" role="radiogroup" aria-label="Guest ${n} age">
        <span class="seg__thumb"></span>
        <label><input type="radio" name="t${n}" value="adult" ${g.type !== 'child' ? 'checked' : ''}><span>Adult</span></label>
        <label><input type="radio" name="t${n}" value="child" ${g.type === 'child' ? 'checked' : ''}><span>Child</span></label>
      </div>`;
    return row;
  }
  function setParty(n, animate = true) {
    readRows();
    n = clamp(n, 1, MAX);
    party = n;
    while (extra.length < n - 1) extra.push({ name: '', type: 'adult' });
    extra.length = n - 1;
    if (countOut.value !== String(n)) {
      countOut.value = n;
      if (animate && !reduce) { countOut.classList.remove('tick'); void countOut.offsetWidth; countOut.classList.add('tick'); }
    }
    const rows = $$('.guest-row', rowsEl);
    rows.slice(extra.length).forEach((r) => r.remove());
    for (let i = rows.length; i < extra.length; i++) rowsEl.appendChild(makeRow(i, extra[i]));
    minusBtn.disabled = n <= 1;
    plusBtn.disabled = n >= MAX;
  }
  $$('.stepper button').forEach((b) => b.addEventListener('click', () => setParty(party + Number(b.dataset.delta))));
  setParty(1, false);

  form.elements.fullname.addEventListener('input', () => {
    nameField.classList.remove('is-invalid');
    const err = $('.field__error', nameField);
    if (err) err.remove();
  });

  const formError = $('.form-error', form);
  // Real website but the Google Sheet isn't connected yet → don't take replies (none get lost)
  if (Store.closed) {
    submitBtn.disabled = true;
    submitBtn.textContent = 'Online RSVP opens soon';
    const note = $('.form-note', form);
    if (note) note.textContent = 'Please check back soon. Thank you for your patience!';
  }
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    readRows();
    const attending = form.elements.attending.value;
    const name = form.elements.fullname.value.trim();
    let ok = true;
    if (!attending) {
      ok = false;
      choiceError.hidden = false;
      choice.classList.remove('is-invalid'); void choice.offsetWidth; choice.classList.add('is-invalid');
    }
    if (attending && !name) {
      ok = false;
      nameField.classList.add('is-invalid');
      if (!$('.field__error', nameField)) nameField.insertAdjacentHTML('beforeend', '<p class="field__error">Please enter your name.</p>');
      form.elements.fullname.focus();
    }
    if (!ok) return;

    const going = attending === 'yes';
    const rec = {
      id: editingId || undefined,
      attending: going,
      name,
      contact: form.elements.contact.value.trim(),
      partySize: going ? party : 0,
      guests: going ? extra.map((g) => ({ name: g.name, type: g.type })) : [],
      dietary: going ? form.elements.dietary.value.trim() : '',
      message: form.elements.message.value.trim(),
    };

    submitBtn.classList.add('is-loading');
    formError.hidden = true;
    if (Store.mode === 'local') await wait(reduce ? 0 : 750);   // preview: a little pause feels real
    let saved;
    try {
      saved = await Store.save(rec);
    } catch (err) {
      // Never say "Thank you" if the reply didn't reach us
      submitBtn.classList.remove('is-loading');
      formError.textContent = "Sorry, your reply didn't go through. Please check your internet connection and tap Send RSVP again.";
      formError.hidden = false;
      return;
    }
    Store.setMine(saved.id);
    editingId = saved.id;
    submitBtn.classList.remove('is-loading');
    showDone(saved, { celebrate: true });
  });

  function guestLine(rec) {
    const names = ['You'].concat(rec.guests.map((g, i) => (g.name || `Guest ${i + 2}`) + (g.type === 'child' ? ' (child)' : '')));
    return names.join(', ');
  }

  function showDone(rec, { celebrate = false, returning = false } = {}) {
    replied = true;
    const first = rec.name.split(/\s+/)[0] || 'friend';
    const title = $('.done-title', stepDone);
    const text = $('.done-text', stepDone);
    const summary = $('.done-summary', stepDone);
    const mark = $('.done-icon .mark', stepDone);

    if (rec.attending) {
      title.textContent = returning ? `You're on the list, ${first}!` : `Thank you, ${first}!`;
      text.textContent = "We can't wait to celebrate with you.";
      mark.setAttribute('d', 'M31 51l13 13 26-28');
      summary.hidden = false;
      summary.innerHTML = `<strong>${rec.partySize === 1 ? '1 seat' : rec.partySize + ' seats'} saved</strong><br>${escapeHTML(guestLine(rec))}`;
      $('[data-action="calendar"]', stepDone).hidden = false;
    } else {
      title.textContent = `We'll miss you, ${first}.`;
      text.textContent = "Thank you for letting us know. We'll be thinking of you on the day.";
      mark.setAttribute('d', 'M50 70s-17-10.5-17-23a9.5 9.5 0 0117-5.7 9.5 9.5 0 0117 5.7c0 12.5-17 23-17 23z');
      summary.hidden = true;
      $('[data-action="calendar"]', stepDone).hidden = true;
    }

    // restart the draw animation (and fit the dash to the shape's real length)
    const icon = $('.done-icon', stepDone);
    const fresh = icon.cloneNode(true);
    icon.replaceWith(fresh);
    const markEl = $('.mark', fresh);
    const len = Math.ceil(markEl.getTotalLength()) + 2;
    markEl.style.strokeDasharray = len;
    markEl.style.strokeDashoffset = len;

    stepForm.hidden = true;
    stepDone.hidden = false;
    stepDone.style.animation = 'none'; void stepDone.offsetWidth; stepDone.style.animation = '';
    updateFloat();

    if (celebrate && rec.attending && !reduce) {
      const r = $('.done-icon', stepDone).getBoundingClientRect();
      confetti(r.left + r.width / 2, r.top + r.height / 2);
    }
    if (celebrate) {
      // bring the thank-you card neatly into view, just under the top bar
      const r = form.getBoundingClientRect();
      const navH = nav.offsetHeight;
      if (r.top < navH + 16 || r.top > innerHeight * .45) {
        scrollTo({ top: r.top + scrollY - navH - 32, behavior: reduce ? 'auto' : 'smooth' });
      }
    }
  }

  stepDone.addEventListener('click', async (e) => {
    if (!e.target.closest('[data-action="edit"]')) return;
    const mine = await Store.mine();
    if (mine) fillForm(mine);
    stepDone.hidden = true;
    stepForm.hidden = false;
    stepForm.style.animation = 'none'; void stepForm.offsetWidth; stepForm.style.animation = '';
  });

  function fillForm(rec) {
    editingId = rec.id;
    $$('input[name="attending"]', form).forEach((r) => { r.checked = r.value === (rec.attending ? 'yes' : 'no'); });
    form.elements.fullname.value = rec.name || '';
    form.elements.contact.value = rec.contact || '';
    form.elements.dietary.value = rec.dietary || '';
    form.elements.message.value = rec.message || '';
    rowsEl.textContent = '';
    extra = (rec.guests || []).map((g) => ({ ...g }));
    party = 0;
    setParty(rec.attending ? rec.partySize : 1, false);
    onChoice();
  }

  // If this phone/computer already replied, show the thank-you card.
  Store.mine().then((mine) => {
    if (mine) {
      editingId = mine.id;
      showDone(mine, { returning: true });
    }
  });

  /* ---------- 17. Little confetti burst (for "Going") ---------- */
  function confetti(x, y) {
    const c = document.createElement('canvas');
    const dpr = Math.min(devicePixelRatio || 1, 2);
    c.width = innerWidth * dpr; c.height = innerHeight * dpr;
    Object.assign(c.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: 90 });
    document.body.appendChild(c);
    const ctx = c.getContext('2d');
    ctx.scale(dpr, dpr);
    const colors = ['#2c3b58', '#4a5e85', '#9cb386', '#5b7550', '#c9d2e3', '#ffffff'];  // navy + sage + white
    const parts = Array.from({ length: 110 }, () => {
      const a = Math.random() * Math.PI * 2;
      const sp = 4 + Math.random() * 9;
      return {
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 6,
        w: 5 + Math.random() * 5, h: 8 + Math.random() * 8,
        rot: Math.random() * Math.PI, vr: (Math.random() - .5) * .3,
        color: colors[(Math.random() * colors.length) | 0], round: Math.random() < .35,
      };
    });
    let frame = 0;
    (function draw() {
      frame++;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      const fade = clamp(1 - (frame - 90) / 50);
      parts.forEach((p) => {
        p.vx *= .985; p.vy = p.vy * .985 + .32;
        p.x += p.vx; p.y += p.vy; p.rot += p.vr;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2); ctx.fill(); }
        else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot * 2)) + 1);
        ctx.restore();
      });
      if (frame < 140) requestAnimationFrame(draw); else c.remove();
    })();
  }

  /* ---------- 18. Floating RSVP pill ---------- */
  const floatBar = $('.float-rsvp');
  const rsvpSec = $('#rsvp');
  // The pill hides while you scroll DOWN (reading) and comes back when you scroll UP,
  // so it never sits on top of what you're reading or trying to tap.
  let lastY = scrollY, goingDown = false;
  function updateFloat(rr = rsvpSec.getBoundingClientRect()) {
    const y = scrollY;
    if (Math.abs(y - lastY) > 6) { goingDown = y > lastY; lastY = y; }
    const show = !replied && !goingDown && y > innerHeight * 1.1 && rr.top > innerHeight * .9;
    floatBar.classList.toggle('is-visible', show);
  }

  /* ---------- One smooth scroll loop for everything ---------- */
  let ticking = false;
  const darkSections = $$('[data-nav-dark]');
  let navMid = nav.offsetHeight / 2;
  function readSizes() {                 // things that only change when the window size changes
    cssNavH = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav-h')) || 48;
    navMid = nav.offsetHeight / 2;
    tlOffsets = tlItems.map((li) => li.offsetTop);
  }
  function update() {
    ticking = false;
    // 1) measure everything first (one layout pass) ...
    const m = {
      media: media.getBoundingClientRect(), vw: frame.clientWidth,
      stmt: stmt.getBoundingClientRect(), tl: tl.getBoundingClientRect(),
      rsvp: rsvpSec.getBoundingClientRect(), dark: darkSections.map((s) => s.getBoundingClientRect()),
    };
    // 2) ... then change things (no measuring in between = smooth scrolling)
    nav.classList.toggle('is-scrolled', scrollY > 8);
    nav.classList.toggle('is-dark', m.dark.some((r) => r.top <= navMid && r.bottom >= navMid));
    updateMedia(m.media, m.vw);
    updateWords(m.stmt);
    updateTimeline(m.tl);
    updateFloat(m.rsvp);
  }
  function requestUpdate() {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }
  addEventListener('scroll', requestUpdate, { passive: true });
  addEventListener('resize', () => { readSizes(); requestUpdate(); });
  addEventListener('load', () => { readSizes(); requestUpdate(); });
  if (document.fonts) document.fonts.ready.then(() => { readSizes(); requestUpdate(); });
  readSizes();
  update();

  /* ---------- Pause the soft glow at the top when it can't be seen ---------- */
  const aura = $('.hero__aura');
  if (aura) new IntersectionObserver(([e]) => aura.classList.toggle('is-paused', !e.isIntersecting)).observe(aura);
})();
