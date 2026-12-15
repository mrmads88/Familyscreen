/* Familietavlen – fælles data på tværs af skærme via Home Assistant.
   Børn, opgaver, stjerner, belønninger og de fleste indstillinger gemmes i Home Assistants brugerdata
   (samme lager som HA's egen brugerflade bruger til sine indstillinger). Alle skærme der bruger en nøgle
   fra samme HA-bruger deler dem, og en ændring når de andre skærme med det samme.
   Ændrer to skærme samtidig (eller en skærm uden forbindelse), flettes ændringerne: stjerner lægges
   sammen, og nye børn, opgaver og klarede opgaver fra begge skærme beholdes. */
const Sync = (() => {
  // nøgle i HA's brugerdata (kan overstyres til test, så en testskærm ikke rører de rigtige data)
  const KEY = (() => { try { return localStorage.getItem('familietavle.synk-test') || 'familietavle'; } catch (e) { return 'familietavle'; } })();
  const BASE_KEY = 'familietavle.synk';      // sidst kendte fælles data – grundlaget for fletningen
  const PRE_KEY = 'familietavle.før-synk';   // skærmens egne data fra før den første gang hentede fra HA
  const MAX = 3.5e6;                         // HA tager imod beskeder op til 4 MB

  /* ---------- trevejs-fletning: grundlag (b), denne skærm (l), Home Assistant (r) ---------- */
  const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
  const J = v => JSON.stringify(v);
  const same = (a, b) => a === b || J(a) === J(b);
  const ADD = new Set(['stars', 'lifetime']); // tællere: begge skærmes ændringer lægges sammen

  function merge(b, l, r, key) {
    if (same(l, r) || same(b, l)) return r;
    if (same(b, r)) return l;
    // begge sider har ændret
    if (isObj(l) && isObj(r)) {
      const B = isObj(b) ? b : {}, out = {};
      for (const k of new Set([...Object.keys(r), ...Object.keys(l)])) {
        const v = merge(B[k], l[k], r[k], k);
        if (v !== undefined) out[k] = v;
      }
      return out;
    }
    if (ADD.has(key) && [b, l, r].every(n => typeof n === 'number')) return Math.max(0, l + r - b);
    if (Array.isArray(l) && Array.isArray(r)) {
      const B = Array.isArray(b) ? b : [];
      return [...B, ...l, ...r].some(x => isObj(x) && x.id != null) ? mergeById(B, l, r) : mergeSet(B, l, r);
    }
    return l; // samme værdi ændret begge steder: ændringen på denne skærm vinder
  }
  // lister med id (børn, opgaver, belønninger, biler …): flet element for element
  function mergeById(b, l, r) {
    const map = a => new Map(a.filter(x => isObj(x) && x.id != null).map(x => [x.id, x]));
    const B = map(b), L = map(l), R = map(r);
    const out = [];
    for (const id of [...R.keys(), ...[...L.keys()].filter(id => !R.has(id))]) {
      const v = merge(B.get(id), L.get(id), R.get(id));
      if (v !== undefined) out.push(v);
    }
    return out;
  }
  // andre lister (ugedage, historik): som mængder – tilføjelser og sletninger fra begge sider
  function mergeSet(b, l, r) {
    const bk = new Set(b.map(J)), lk = new Set(l.map(J)), rk = new Set(r.map(J));
    const out = r.filter(x => !(bk.has(J(x)) && !lk.has(J(x))));
    l.forEach(x => { if (!bk.has(J(x)) && !rk.has(J(x))) out.push(x); });
    return out.some(x => isObj(x) && x.at) ? out.sort((x, y) => (x.at || 0) - (y.at || 0)) : out;
  }

  /* ---------- tilstand ---------- */
  const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const write = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { console.warn('Kunne ikke gemme', k, e); return false; } };

  let ha = null, gen = 0, live = false, base = read(BASE_KEY), remoteEmpty = false, pushT = 0, busy = false;
  const st = { state: 'off', user: '', at: 0, by: '', err: '' };
  const listeners = new Set();
  let applied = () => {};

  const enabled = () => Store.state.settings.sync !== false;
  const set = patch => { Object.assign(st, patch); listeners.forEach(f => { try { f(st); } catch (e) { console.error(e); } }); };
  const saveBase = v => { base = v; write(BASE_KEY, v); };

  function deviceName() {
    const ua = navigator.userAgent;
    if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'iPad';
    if (/iPhone/.test(ua)) return 'iPhone';
    if (/Android/.test(ua)) return 'Android';
    if (/Windows/.test(ua)) return 'pc';
    if (/Mac/.test(ua)) return 'Mac';
    if (/Linux|CrOS/.test(ua)) return 'vægskærm';
    return 'skærm';
  }

  /* ---------- forbindelse ---------- */
  function attach(client) {
    ha = client; live = false; gen++;
    clearTimeout(pushT);
    if (!client || client.isDemo || !client.send) return set({ state: 'demo', user: '', err: '' });
    if (!enabled()) return set({ state: 'off', err: '' });
    set({ state: 'connecting', err: '' });
    const g = gen;
    client.on(c => { if (g === gen) onHA(c); });
    onHA(client);
  }

  function onHA(c) {
    if (c.status === 'connected') { if (!live) start(c); }
    else if (live) { live = false; set({ state: 'offline' }); }
  }

  async function start(c) {
    live = true;
    const g = gen;
    try {
      const u = await c.send({ type: 'auth/current_user' }).catch(() => null);
      if (g !== gen) return;
      set({ user: u?.name || '' });
      await c.send({ type: 'frontend/subscribe_user_data', key: KEY }, ev => { if (g === gen) onRemote(ev?.value); });
    } catch (e) {
      if (g !== gen) return;
      live = false;
      set({ state: 'error', err: 'Kunne ikke dele data via Home Assistant: ' + e.message });
    }
  }

  /* ---------- fra Home Assistant ---------- */
  function onRemote(v) {
    if (!enabled()) return;
    const r = v?.data;
    const local = Store.shared();
    if (!r) { // HA har ingen fælles data endnu – en skærm der er sat op lægger sine op
      remoteEmpty = true;
      if (Store.state.settings.setupDone || base) push(true);
      else set({ state: 'ok', err: '' });
      return;
    }
    remoteEmpty = false;
    set({ by: v.by || '', at: v.at || 0 });
    let next, first = false;
    if (!base) {
      // første gang denne skærm deler: brug de fælles data, men gem skærmens egne, så de kan hentes tilbage
      if (!same(local.kids, r.kids) || !same(local.tasks, r.tasks)) { write(PRE_KEY, { at: Date.now(), state: Store.state }); first = true; }
      next = r;
    } else {
      next = merge(base, local, r);
    }
    saveBase(r);
    if (!same(next, local)) { Store.applyShared(next); applied({ first }); }
    if (!same(next, r)) schedule();
    else set({ state: 'ok', err: '' });
  }

  /* ---------- til Home Assistant ---------- */
  function schedule(ms = 400) { clearTimeout(pushT); pushT = setTimeout(() => push(), ms); }

  async function push(force = false) {
    if (!live || !enabled()) return;
    if (busy) return schedule();
    if (!base && !force && !(remoteEmpty && Store.state.settings.setupDone)) return; // vent på første svar fra HA
    const data = Store.shared();
    if (!force && same(data, base)) return set({ state: 'ok', err: '' });
    const size = J(data).length;
    if (size > MAX) return set({ state: 'error', err: `For meget data til at dele (${(size / 1e6).toFixed(1)} MB) – brug mindre billeder af børn og biler` });
    busy = true;
    const at = Date.now(), by = deviceName(), c = ha;
    try {
      await c.send({ type: 'frontend/set_user_data', key: KEY, value: { data, by, at } });
      if (c === ha) { saveBase(data); remoteEmpty = false; set({ state: 'ok', err: '', at, by }); }
    } catch (e) {
      if (c === ha) set({ state: 'error', err: 'Kunne ikke gemme i Home Assistant: ' + e.message });
    } finally { busy = false; }
  }

  // gemt lokalt → del med de andre skærme (uden forbindelse flettes det ind, når forbindelsen er tilbage)
  Store.onSave(() => { if (live && enabled()) schedule(); });

  return {
    attach,
    status: () => ({ ...st, device: deviceName(), pre: read(PRE_KEY)?.at || 0 }),
    on: fn => { listeners.add(fn); return () => listeners.delete(fn); },
    onApply: fn => { applied = fn; },
    // glem grundlaget, så skærmen henter de fælles data igen (fx efter "Nulstil alt" på denne skærm)
    forget: () => { saveBase(null); },
    // brug skærmens data fra før den første synkronisering – og del dem med alle skærme
    restorePre() {
      const p = read(PRE_KEY);
      if (!p?.state) return false;
      Store.applyShared(Store.sharedOf(p.state));
      write(PRE_KEY, null);
      push(true);
      return true;
    },
    dropPre: () => write(PRE_KEY, null),
    deviceName,
    _merge: merge, // til test
  };
})();
