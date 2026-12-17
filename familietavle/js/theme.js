/* Familietavlen – temaer efter årstid (jul, påske, sommer …).
   Et tema skifter farverne, baggrunden og en stille animation bag kortene (sne, blade, æg …).
   "Automatisk" vælger selv tema efter datoen. */
const Theme = (() => {
  // b1–b3 = de tre slørede lyskugler i baggrunden, top = farven øverst i baggrunden
  const THEMES = [
    { id: 'standard', name: 'Standard', group: 'Altid', deco: '👋',
      v: { accent: '#8b6cff', accent2: '#5ad1ff', bg: '#080c18', top: '#18204a', b1: '#6a4bff', b2: '#0aa8ff', b3: '#ff4fa3' } },

    { id: 'jul-sne', name: 'Snenat', group: 'Jul', deco: '❄️', fx: 'snow',
      v: { accent: '#7fb8ff', accent2: '#e8f3ff', bg: '#060b1a', top: '#132a52', b1: '#2a5bd7', b2: '#7fd3ff', b3: '#b9a6ff' } },
    { id: 'jul-klassisk', name: 'Rød & guld', group: 'Jul', deco: '🎄', fx: 'snow-light',
      v: { accent: '#e23b4a', accent2: '#ffcf5a', bg: '#0b0a0c', top: '#3a0f17', b1: '#c4162a', b2: '#0f7a43', b3: '#ffb838' } },
    { id: 'jul-nisse', name: 'Nisser & gaver', group: 'Jul', deco: '🎅', fx: 'emoji', emoji: ['⭐', '❄️', '🎁', '🍪'],
      v: { accent: '#ff4d5e', accent2: '#3ddc84', bg: '#0a0d0b', top: '#123222', b1: '#d81e3a', b2: '#1f9d55', b3: '#ffd24d' } },

    { id: 'nytaar', name: 'Nytår', group: 'Vinter', deco: '🎆', fx: 'sparkle',
      v: { ink: '#231a00', accent: '#ffcc4d', accent2: '#f6f1ff', bg: '#07060c', top: '#221a3d', b1: '#7a4dff', b2: '#ffb000', b3: '#ff4fa3' } },
    { id: 'vinter', name: 'Vinter', group: 'Vinter', deco: '⛄', fx: 'snow',
      v: { accent: '#6fc3ff', accent2: '#c7e9ff', bg: '#070b14', top: '#1a2b44', b1: '#3d7bd9', b2: '#8fd8ff', b3: '#9b8cff' } },
    { id: 'hjerter', name: 'Hjerter', group: 'Vinter', deco: '💖', fx: 'emoji', emoji: ['💖', '💕', '🌸'],
      v: { accent: '#ff5fa2', accent2: '#ffb3d1', bg: '#0e0710', top: '#3d1230', b1: '#ff3d8b', b2: '#b14dff', b3: '#ff9ec7' } },

    { id: 'paaske', name: 'Påskegul', group: 'Påske', deco: '🐣', fx: 'emoji', emoji: ['🐣', '🌼', '🥚', '🌷'],
      v: { ink: '#231a00', accent: '#ffcf3a', accent2: '#8ee06c', bg: '#0b0d08', top: '#2f3412', b1: '#f5c400', b2: '#5cc44d', b3: '#ff9d3a' } },
    { id: 'paaske-pastel', name: 'Pastel', group: 'Påske', deco: '🐰', fx: 'emoji', emoji: ['🥚', '🌸', '🐰', '🌷'],
      v: { accent: '#c49bff', accent2: '#ffd0e6', bg: '#0d0a12', top: '#2e2447', b1: '#b68cff', b2: '#ff9ccf', b3: '#9be7c4' } },

    { id: 'foraar', name: 'Forår', group: 'Forår & sommer', deco: '🌸', fx: 'emoji', emoji: ['🌸', '🌱', '🦋'],
      v: { accent: '#5ee08f', accent2: '#ffb0d4', bg: '#070d0b', top: '#163a2a', b1: '#2fbf71', b2: '#ff8ac0', b3: '#a6e35b' } },
    { id: 'sommer', name: 'Sommer', group: 'Forår & sommer', deco: '☀️', fx: 'bubbles',
      v: { ink: '#231a00', accent: '#ffb547', accent2: '#3fe0e0', bg: '#06101a', top: '#0d3550', b1: '#00b4d8', b2: '#ff9f1c', b3: '#ffd166' } },

    { id: 'efteraar', name: 'Efterår', group: 'Efterår', deco: '🍂', fx: 'emoji', emoji: ['🍂', '🍁', '🍄'],
      v: { accent: '#ff8c3a', accent2: '#ffd166', bg: '#0f0a07', top: '#3a2010', b1: '#d4561c', b2: '#9c6b1f', b3: '#ff6b35' } },
    { id: 'halloween', name: 'Halloween', group: 'Efterår', deco: '🎃', fx: 'emoji', emoji: ['🎃', '🦇', '👻'],
      v: { accent: '#ff7a1a', accent2: '#b26bff', bg: '#09060c', top: '#2a1338', b1: '#ff6a00', b2: '#7b2cbf', b3: '#3ddc84' } },
  ];
  const byId = id => THEMES.find(t => t.id === id);

  // påskedag (gregoriansk kalender)
  function easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(y, month - 1, day);
  }
  // hvilket tema "Automatisk" bruger på en given dag
  function seasonal(d = new Date()) {
    const m = d.getMonth() + 1, day = d.getDate();
    const e = easter(d.getFullYear()), t = new Date(d.getFullYear(), m - 1, day);
    const fromEaster = Math.round((t - e) / 864e5);
    if (m === 12 && day <= 27) return 'jul-sne';
    if ((m === 12 && day >= 28) || (m === 1 && day <= 2)) return 'nytaar';
    if (fromEaster >= -14 && fromEaster <= 1) return 'paaske';
    if (m === 2 && day >= 10 && day <= 14) return 'hjerter';
    if (m <= 2) return 'vinter';
    if (m <= 5) return 'foraar';
    if (m <= 8) return 'sommer';
    if (m === 10 && day >= 25) return 'halloween';
    return 'efteraar';
  }
  const resolve = choice => byId(!choice || choice === 'auto' ? seasonal() : choice) || THEMES[0];

  /* ---------- baggrundsanimation ---------- */
  const cv = document.getElementById('season');
  const ctx = cv?.getContext('2d');
  let parts = [], raf = 0, fx = null, lite = false, cache = {};
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  function size() {
    if (!cv) return;
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
    cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
  }
  addEventListener('resize', size);

  // emoji tegnes én gang til et lille lærred – meget billigere end at tegne tekst hvert billede
  function sprite(ch, px) {
    const k = ch + px;
    if (cache[k]) return cache[k];
    const c = document.createElement('canvas'); c.width = c.height = px * 1.3;
    const x = c.getContext('2d');
    x.font = `${px}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(ch, c.width / 2, c.height / 2 + px * .05);
    return (cache[k] = c);
  }

  function make(t, init) {
    const W = cv.width, H = cv.height, r = Math.random;
    const p = { x: r() * W, y: init ? r() * H : -40 * dpr, ph: r() * 6.28, rot: r() * 6.28, vr: (r() - .5) * .02 };
    if (t.fx === 'snow' || t.fx === 'snow-light') Object.assign(p, { s: (1.2 + r() * 2.8) * dpr, vy: (.35 + r() * .9) * dpr, sway: .4 + r() * .8, a: .35 + r() * .5 });
    else if (t.fx === 'sparkle') Object.assign(p, { y: r() * H, s: (1 + r() * 2.2) * dpr, vy: 0, sway: 0, tw: .01 + r() * .03, a: 0 });
    else if (t.fx === 'bubbles') Object.assign(p, { y: init ? r() * H : H + 40 * dpr, s: (4 + r() * 12) * dpr, vy: -(.25 + r() * .5) * dpr, sway: .3 + r() * .6, a: .12 + r() * .18 });
    else Object.assign(p, { img: sprite(t.emoji[Math.floor(r() * t.emoji.length)], Math.round((18 + r() * 16) * dpr)), vy: (.3 + r() * .6) * dpr, sway: .5 + r() * 1, a: .35 + r() * .35 });
    return p;
  }

  function count(t) {
    const area = innerWidth * innerHeight / 1e6; // ca. 1 pr. megapixel-ish
    const n = { snow: 110, 'snow-light': 45, sparkle: 70, bubbles: 26, emoji: 22 }[t.fx] || 0;
    return Math.round(n * Math.min(1.6, Math.max(.5, area)));
  }

  function loop() {
    raf = 0;
    if (!fx || document.hidden) return;
    const W = cv.width, H = cv.height;
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      p.ph += .012;
      p.y += p.vy;
      p.x += Math.sin(p.ph) * p.sway * .5 * dpr;
      if (fx.fx === 'sparkle') {
        p.a = Math.max(0, Math.sin(p.ph * p.tw * 80)) * .9;
        ctx.globalAlpha = p.a; ctx.fillStyle = fx.v.accent;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 6.28); ctx.fill();
        continue;
      }
      if (p.y > H + 50 * dpr || p.y < -60 * dpr) { parts[i] = make(fx, false); continue; }
      ctx.globalAlpha = p.a;
      if (p.img) {
        p.rot += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(Math.sin(p.rot) * .6);
        ctx.drawImage(p.img, -p.img.width / 2, -p.img.height / 2); ctx.restore();
      } else if (fx.fx === 'bubbles') {
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.2 * dpr;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 6.28); ctx.stroke();
      } else {
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 6.28); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(loop);
  }
  function startFx(t) {
    if (!ctx) return;
    cancelAnimationFrame(raf); raf = 0;
    size();
    ctx.clearRect(0, 0, cv.width, cv.height);
    fx = t.fx && !lite ? t : null;
    parts = fx ? Array.from({ length: count(fx) }, () => make(fx, true)) : [];
    if (fx) raf = requestAnimationFrame(loop);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && fx && !raf) raf = requestAnimationFrame(loop); });

  /* ---------- anvend ---------- */
  let current = null, choiceNow = null;
  function apply(choice, opts = {}) {
    lite = !!opts.lite;
    const t = resolve(choice);
    choiceNow = choice || 'auto';
    const r = document.documentElement.style, v = t.v;
    r.setProperty('--accent', v.accent); r.setProperty('--accent-2', v.accent2); r.setProperty('--bg', v.bg);
    r.setProperty('--on-accent', v.ink || '#fff'); r.setProperty('--bg-top', v.top); r.setProperty('--b1', v.b1); r.setProperty('--b2', v.b2); r.setProperty('--b3', v.b3);
    document.body.dataset.theme = t.id;
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', v.bg);
    const key = t.id + '|' + lite;
    if (key !== current) { current = key; startFx(t); }
    return t;
  }
  // skift selv, når datoen skifter sæson
  setInterval(() => { if (choiceNow === 'auto') apply('auto', { lite }); }, 30 * 60e3);

  return { THEMES, byId, seasonal, resolve, apply, get current() { return resolve(choiceNow); } };
})();
