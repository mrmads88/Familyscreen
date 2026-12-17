/* Familietavlen – madplan: forslag til ugens aftensmad.
   Retterne herunder er almindelig dansk familiemad. Familiens egne retter, favoritter og
   "aldrig igen" gemmes i indstillingerne og deles mellem skærmene. */
const Meals = (() => {
  // [emoji, navn, minutter, mærker]
  // mærker: hurtig, fisk, vegetar, hygge, klassiker, pasta, kylling, okse, svin, suppe, ovn, weekend, børn, sommer, jul
  const RAW = [
    ['🍖', 'Frikadeller med kartofler og brun sovs', 45, 'klassiker svin børn'],
    ['🍛', 'Kylling i karry med ris', 35, 'klassiker kylling børn'],
    ['🍛', 'Boller i karry med ris', 50, 'klassiker svin'],
    ['🥩', 'Hakkebøf med bløde løg og kartofler', 35, 'klassiker okse'],
    ['🥔', 'Brændende kærlighed', 40, 'klassiker svin børn'],
    ['🥓', 'Stegt flæsk med persillesovs', 50, 'klassiker svin'],
    ['🍳', 'Biksemad med spejlæg og rødbeder', 30, 'hurtig klassiker'],
    ['🥘', 'Millionbøf med kartoffelmos', 35, 'klassiker okse børn'],
    ['🌭', 'Medisterpølse med stuvet hvidkål', 45, 'klassiker svin'],
    ['🍲', 'Gullasch med kartoffelmos', 100, 'okse weekend'],
    ['🥘', 'Mørbradgryde med ris', 40, 'svin'],
    ['🍖', 'Forloren hare med waldorfsalat', 80, 'klassiker weekend'],
    ['🍳', 'Æggekage med bacon og rugbrød', 20, 'hurtig klassiker'],
    ['🥪', 'Lun leverpostej med bacon, champignon og rugbrød', 15, 'hurtig klassiker'],
    ['🍗', 'Wienerschnitzel med kartofler og ærter', 40, 'klassiker'],
    ['🍚', 'Æg i karry med ris', 30, 'vegetar klassiker'],
    ['🍚', 'Risengrød med kanelsukker', 60, 'vegetar klassiker børn jul'],
    ['🦆', 'Andesteg med brunede kartofler', 150, 'weekend jul'],

    ['🐟', 'Fiskefrikadeller med remoulade og kartofler', 35, 'fisk klassiker'],
    ['🐟', 'Stegt rødspætte med persillekartofler', 35, 'fisk klassiker'],
    ['🍣', 'Laks i ovn med kartofler og grøntsager', 35, 'fisk ovn'],
    ['🐠', 'Fiskefilet i ovn med citron og ris', 30, 'fisk ovn hurtig'],
    ['🐟', 'Torsk med sennepssovs og kartofler', 35, 'fisk klassiker'],
    ['🐟', 'Fiskepinde med kartoffelbåde og ærter', 30, 'fisk hurtig børn'],
    ['🍝', 'Pasta med laks og spinat', 25, 'fisk pasta hurtig'],
    ['🥫', 'Tunpasta i fad med ost', 35, 'fisk pasta ovn'],
    ['🍱', 'Laks teriyaki med ris og broccoli', 30, 'fisk hurtig'],
    ['🍣', 'Hjemmelavet sushi', 70, 'fisk hygge weekend'],
    ['🍟', 'Fish and chips med remoulade', 40, 'fisk hygge'],

    ['🍝', 'Spaghetti bolognese', 35, 'pasta okse børn'],
    ['🍝', 'Lasagne', 80, 'pasta okse ovn weekend børn'],
    ['🍝', 'Pasta carbonara', 25, 'pasta hurtig svin'],
    ['🍝', 'Pasta med kylling og pesto', 25, 'pasta kylling hurtig'],
    ['🧀', 'Mac and cheese', 30, 'pasta vegetar børn'],
    ['🍝', 'Tortellini med tomatsauce', 15, 'pasta vegetar hurtig børn'],
    ['🧆', 'Kødboller i tomatsauce med pasta', 40, 'pasta okse børn'],
    ['🥗', 'Pastasalat med kylling og grønt', 25, 'pasta kylling hurtig sommer'],
    ['🥟', 'Gnocchi med tomat og mozzarella', 25, 'vegetar hurtig'],

    ['🍗', 'Kyllingeoverlår i ovn med kartoffelbåde', 50, 'kylling ovn børn'],
    ['🍗', 'Hel kylling i ovn med kartofler og salat', 90, 'kylling ovn weekend'],
    ['🥡', 'Kyllingewok med nudler og grønt', 25, 'kylling hurtig'],
    ['🍢', 'Kyllingespyd med ris og tzatziki', 35, 'kylling sommer'],
    ['🍛', 'Butter chicken med ris og naan', 45, 'kylling'],
    ['🍗', 'Hjemmelavede kyllingenuggets med pommes frites', 40, 'kylling børn hygge'],
    ['🍲', 'Hønsekødssuppe med boller', 90, 'kylling suppe klassiker weekend'],
    ['🌯', 'Kyllingewraps med grønt og dressing', 25, 'kylling hurtig hygge'],

    ['🍕', 'Hjemmelavet pizza', 60, 'hygge weekend børn'],
    ['🌮', 'Tacos', 30, 'hygge okse børn'],
    ['🍔', 'Burgere med pommes frites', 40, 'hygge okse børn'],
    ['🌯', 'Burritos med oksekød og ris', 35, 'hygge okse'],
    ['🌭', 'Hotdogs med det hele', 20, 'hygge hurtig børn'],
    ['🧀', 'Nachos i fad med oksekød og ost', 30, 'hygge okse'],
    ['🥞', 'Pandekager til aftensmad', 35, 'vegetar hygge børn'],
    ['🥧', 'Tærte med skinke og ost', 60, 'ovn'],
    ['🍔', 'Pulled pork-burgere', 240, 'svin weekend hygge'],

    ['🥬', 'Grøntsagslasagne', 75, 'vegetar pasta ovn'],
    ['🍲', 'Linsedal med ris og naan', 35, 'vegetar suppe'],
    ['🍅', 'Tomatsuppe med grilled cheese', 30, 'vegetar suppe hurtig børn'],
    ['🥕', 'Grøntsagssuppe med brød', 40, 'vegetar suppe'],
    ['🧆', 'Falafel i pitabrød med hummus', 30, 'vegetar hygge'],
    ['🌶️', 'Vegetarchili med ris', 40, 'vegetar'],
    ['🍄', 'Risotto med svampe og ærter', 40, 'vegetar'],
    ['🫓', 'Quesadillas med bønner og ost', 25, 'vegetar hurtig børn'],
    ['🍳', 'Shakshuka med brød', 30, 'vegetar hurtig'],
    ['🥔', 'Kartoffelsuppe med sprød bacon', 40, 'suppe'],

    ['🌶️', 'Chili con carne med ris', 50, 'okse'],
    ['🍚', 'Stegt ris med æg og grøntsager', 25, 'hurtig'],
    ['🥩', 'Svinemørbrad i ovn med kartofler', 50, 'svin ovn'],
    ['🍆', 'Moussaka', 90, 'okse ovn weekend'],
    ['🍜', 'Ramen med æg og grønt', 30, 'hurtig suppe'],
    ['🥙', 'Kebab i pita med salat', 30, 'hygge okse'],
    ['🌭', 'Grillpølser med kartoffelsalat', 25, 'hurtig sommer børn'],
    ['🥪', 'Smørrebrød til aftensmad', 20, 'hurtig klassiker'],
  ];
  const DISHES = RAW.map(([e, n, min, tags]) => ({ e, n, min, tags: tags.split(' ') }));

  // særlige valg, der ikke er en ret
  const SPECIAL = [
    { e: '♻️', n: 'Rester', special: true },
    { e: '🍽️', n: 'Vi spiser ude', special: true },
    { e: '🥡', n: 'Takeaway', special: true },
  ];

  const FILTERS = [['', 'Alle'], ['hurtig', 'Hurtig'], ['fisk', 'Fisk'], ['vegetar', 'Vegetar'], ['hygge', 'Hygge'],
    ['klassiker', 'Klassiker'], ['børn', 'Børnefavorit'], ['pasta', 'Pasta'], ['suppe', 'Suppe'], ['weekend', 'Weekend'], ['fav', '⭐ Favoritter'], ['own', 'Vores egne']];

  const pad = n => String(n).padStart(2, '0');
  const dkey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const monday = (d = new Date(), weeks = 0) => { const x = new Date(d); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7) + weeks * 7); return x; };
  const days = mon => Array.from({ length: 7 }, (_, i) => { const d = new Date(mon); d.setDate(d.getDate() + i); return d; });

  // alle retter, man kan vælge imellem: vores egne + de indbyggede, uden "aldrig igen"
  function pool(settings) {
    const own = (settings.mealOwn || []).map(o => ({ e: o.e || '🍽️', n: o.n, min: o.min || 0, tags: ['own', ...(o.tags || [])] }));
    return [...own, ...DISHES];
  }
  const likeOf = (settings, n) => (settings.mealLikes || {})[n] || 0;
  const find = (settings, n) => pool(settings).find(d => d.n === n) || SPECIAL.find(d => d.n === n) || null;

  function fits(dish, dow, month) {
    if (dish.tags.includes('jul') && month !== 12) return false;
    if (dish.tags.includes('sommer') && (month < 5 || month > 8)) return false;
    if (dow <= 3) return dish.min <= 50 && !dish.tags.includes('weekend'); // hverdage: hurtigt
    if (dow === 4) return dish.min <= 70;
    return true;
  }
  function pick(list, rnd = Math.random) {
    const total = list.reduce((s, x) => s + x.w, 0);
    let r = rnd() * total;
    for (const x of list) { r -= x.w; if (r <= 0) return x.d; }
    return list[list.length - 1]?.d;
  }
  // ét forslag til en dag – undgår retter, der allerede er brugt (fx resten af ugen og de sidste to uger)
  function suggest(settings, date, avoid = new Set(), want = null, notTag = null) {
    const dow = (date.getDay() + 6) % 7, month = date.getMonth() + 1;
    let cands = pool(settings).filter(d => likeOf(settings, d.n) >= 0 && !avoid.has(d.n));
    if (want) cands = cands.filter(d => d.tags.includes(want));
    if (notTag) cands = cands.filter(d => !d.tags.includes(notTag));
    const ok = cands.filter(d => fits(d, dow, month));
    if (ok.length) cands = ok;
    const w = cands.map(d => {
      let x = 1;
      if (likeOf(settings, d.n) > 0) x *= 3;
      if (d.tags.includes('own')) x *= 1.5;
      if (dow === 4 && d.tags.includes('hygge')) x *= 6;      // fredag = hyggemad
      if (dow >= 5 && (d.tags.includes('weekend') || d.tags.includes('hygge'))) x *= 2.5;
      if (dow <= 3 && d.tags.includes('hurtig')) x *= 1.6;
      return { d, w: x };
    });
    return pick(w);
  }

  // lav forslag til de dage i ugen, der mangler (eller alle der ikke er låst, hvis redo)
  function fillWeek(state, mon, redo = false) {
    const settings = state.settings, meals = state.meals || (state.meals = {});
    const ds = days(mon), keys = ds.map(dkey);
    const recent = new Set();
    for (let i = 1; i <= 14; i++) { const d = new Date(mon); d.setDate(d.getDate() - i); const m = meals[dkey(d)]; if (m) recent.add(m.n); }
    const kept = new Set(keys.filter(k => meals[k] && (!redo || meals[k].lock)));
    const keep = k => kept.has(k);
    const used = new Set(keys.filter(keep).map(k => meals[k].n));
    let changed = false;
    ds.forEach((d, i) => {
      const k = keys[i];
      if (keep(k)) return;
      const dish = suggest(settings, d, new Set([...used, ...recent])) || suggest(settings, d, used);
      if (!dish) return;
      meals[k] = { n: dish.n, e: dish.e, at: Date.now() };
      used.add(dish.n); changed = true;
    });
    const tagOf = (k, t) => !!find(settings, meals[k]?.n)?.tags?.includes(t);
    // højst to gange fisk om ugen
    let fish = keys.filter(k => tagOf(k, 'fisk'));
    while (fish.length > 2) {
      const k = fish.filter(x => !keep(x)).pop();
      if (!k) break;
      const dish = suggest(settings, new Date(k + 'T12:00'), used, null, 'fisk');
      if (!dish) break;
      used.delete(meals[k].n); meals[k] = { n: dish.n, e: dish.e, at: Date.now() }; used.add(dish.n); changed = true;
      fish = keys.filter(x => tagOf(x, 'fisk'));
    }
    // mindst én gang fisk og én gang vegetar om ugen
    ['fisk', 'vegetar'].forEach(tag => {
      const has = keys.some(k => find(settings, meals[k]?.n)?.tags?.includes(tag));
      if (has) return;
      const free = [0, 1, 2, 3, 5, 6].map(i => keys[i]).filter(k => !keep(k) && !find(settings, meals[k]?.n)?.tags?.includes(tag === 'fisk' ? 'vegetar' : 'fisk'));
      const k = free[Math.floor(Math.random() * free.length)];
      if (!k) return;
      const dish = suggest(settings, new Date(k + 'T12:00'), used, tag);
      if (dish) { used.delete(meals[k].n); meals[k] = { n: dish.n, e: dish.e, at: Date.now() }; used.add(dish.n); changed = true; }
    });
    // ryd gamle uger (> 6 uger)
    const cut = dkey(monday(new Date(), -6));
    Object.keys(meals).forEach(k => { if (k < cut) { delete meals[k]; changed = true; } });
    return changed;
  }

  return { DISHES, SPECIAL, FILTERS, pool, find, suggest, fillWeek, monday, days, dkey, likeOf };
})();
