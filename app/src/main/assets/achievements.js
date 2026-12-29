/* Graft achievements. Each badge has a progress function over the training stats built up
   workout by workout, so every badge is dated to the workout that earned it. */
(function () {
  const T = 1000; // kg in a tonne
  const lift = (id, kg) => c => [c.max[id] || 0, kg];
  const n = goal => c => [c.n, goal];
  const tiers = ['bronze', 'silver', 'gold', 'plat'];

  // [id, group, tier (0-3), title, description, progress(ctx) -> [current, goal], unit]
  const A = [
    // Consistency
    ['first', 'Consistency', 0, 'First rep', 'Finish your first workout', n(1)],
    ['w10', 'Consistency', 0, 'Getting into it', 'Finish 10 workouts', n(10)],
    ['w25', 'Consistency', 1, 'Regular', 'Finish 25 workouts', n(25)],
    ['w50', 'Consistency', 1, 'Committed', 'Finish 50 workouts', n(50)],
    ['w100', 'Consistency', 2, 'Century', 'Finish 100 workouts', n(100)],
    ['w250', 'Consistency', 2, 'Iron will', 'Finish 250 workouts', n(250)],
    ['w500', 'Consistency', 3, 'Lifer', 'Finish 500 workouts', n(500)],
    ['wk3', 'Consistency', 0, 'Three in a week', 'Train 3 times in one week', c => [c.bestWeek, 3]],
    ['wk5', 'Consistency', 1, 'Five-a-week', 'Train 5 times in one week', c => [c.bestWeek, 5]],
    ['early', 'Consistency', 0, 'Early shift', 'Start a workout before 6:30 am', c => [c.early, 1]],
    ['late', 'Consistency', 0, 'Night shift', 'Start a workout after 9 pm', c => [c.late, 1]],
    // Streaks
    ['st4', 'Streaks', 0, 'Month strong', 'Train every week for 4 weeks in a row', c => [c.streak, 4], 'weeks'],
    ['st8', 'Streaks', 1, 'Two months solid', 'Train every week for 8 weeks in a row', c => [c.streak, 8], 'weeks'],
    ['st12', 'Streaks', 1, 'Quarter', 'Train every week for 12 weeks in a row', c => [c.streak, 12], 'weeks'],
    ['st26', 'Streaks', 2, 'Half year', 'Train every week for 26 weeks in a row', c => [c.streak, 26], 'weeks'],
    ['st52', 'Streaks', 3, 'Year round', 'Train every week for a whole year', c => [c.streak, 52], 'weeks'],
    // Volume
    ['v10', 'Volume', 0, '10 tonnes', 'Lift 10 tonnes in total', c => [c.vol / T, 10], 't'],
    ['v50', 'Volume', 1, '50 tonnes', 'Lift 50 tonnes in total', c => [c.vol / T, 50], 't'],
    ['v100', 'Volume', 1, '100 tonnes', 'Lift 100 tonnes in total', c => [c.vol / T, 100], 't'],
    ['v250', 'Volume', 2, '250 tonnes', 'Lift 250 tonnes in total', c => [c.vol / T, 250], 't'],
    ['v500', 'Volume', 2, '500 tonnes', 'Lift 500 tonnes in total', c => [c.vol / T, 500], 't'],
    ['v1000', 'Volume', 3, 'Moved a mountain', 'Lift 1,000 tonnes in total', c => [c.vol / T, 1000], 't'],
    ['s5', 'Volume', 0, 'Big session', 'Lift 5 tonnes in one workout', c => [c.bigSession / T, 5], 't'],
    ['s10', 'Volume', 1, 'Huge session', 'Lift 10 tonnes in one workout', c => [c.bigSession / T, 10], 't'],
    ['s20', 'Volume', 2, 'Monster session', 'Lift 20 tonnes in one workout', c => [c.bigSession / T, 20], 't'],
    // Big lifts (heaviest weight for at least one rep)
    ['b60', 'Big lifts', 0, 'Plate bench', 'Bench press 60 kg', lift('bench', 60), 'kg'],
    ['b80', 'Big lifts', 1, 'Bench 80', 'Bench press 80 kg', lift('bench', 80), 'kg'],
    ['b100', 'Big lifts', 2, 'Two-plate bench', 'Bench press 100 kg', lift('bench', 100), 'kg'],
    ['b120', 'Big lifts', 2, 'Bench 120', 'Bench press 120 kg', lift('bench', 120), 'kg'],
    ['b140', 'Big lifts', 3, 'Three-plate bench', 'Bench press 140 kg', lift('bench', 140), 'kg'],
    ['q100', 'Big lifts', 0, 'Squat 100', 'Back squat 100 kg', lift('squat', 100), 'kg'],
    ['q140', 'Big lifts', 1, 'Three-plate squat', 'Back squat 140 kg', lift('squat', 140), 'kg'],
    ['q180', 'Big lifts', 2, 'Four-plate squat', 'Back squat 180 kg', lift('squat', 180), 'kg'],
    ['q220', 'Big lifts', 3, 'Five-plate squat', 'Back squat 220 kg', lift('squat', 220), 'kg'],
    ['d100', 'Big lifts', 0, 'Deadlift 100', 'Deadlift 100 kg', lift('deadlift', 100), 'kg'],
    ['d140', 'Big lifts', 1, 'Three-plate pull', 'Deadlift 140 kg', lift('deadlift', 140), 'kg'],
    ['d180', 'Big lifts', 2, 'Four-plate pull', 'Deadlift 180 kg', lift('deadlift', 180), 'kg'],
    ['d220', 'Big lifts', 3, 'Five-plate pull', 'Deadlift 220 kg', lift('deadlift', 220), 'kg'],
    ['o40', 'Big lifts', 0, 'Press 40', 'Overhead press 40 kg', lift('ohp', 40), 'kg'],
    ['o60', 'Big lifts', 1, 'Press 60', 'Overhead press 60 kg', lift('ohp', 60), 'kg'],
    ['o80', 'Big lifts', 2, 'Press 80', 'Overhead press 80 kg', lift('ohp', 80), 'kg'],
    ['t300', 'Big lifts', 1, '300 club', 'Bench, squat and deadlift add up to 300 kg', c => [(c.max.bench || 0) + (c.max.squat || 0) + (c.max.deadlift || 0), 300], 'kg'],
    ['t400', 'Big lifts', 2, '400 club', 'Bench, squat and deadlift add up to 400 kg', c => [(c.max.bench || 0) + (c.max.squat || 0) + (c.max.deadlift || 0), 400], 'kg'],
    ['t500', 'Big lifts', 3, '500 club', 'Bench, squat and deadlift add up to 500 kg', c => [(c.max.bench || 0) + (c.max.squat || 0) + (c.max.deadlift || 0), 500], 'kg'],
    ['rb1', 'Big lifts', 2, 'Bodyweight bench', 'Bench press your own bodyweight', c => [c.rel.bench || 0, 1], 'x'],
    ['rq15', 'Big lifts', 2, 'Squat 1.5× bodyweight', 'Back squat one and a half times your bodyweight', c => [c.rel.squat || 0, 1.5], 'x'],
    ['rd2', 'Big lifts', 3, 'Double bodyweight pull', 'Deadlift twice your bodyweight', c => [c.rel.deadlift || 0, 2], 'x'],
    // Records
    ['pr1', 'Records', 0, 'New best', 'Set your first personal record', c => [c.prs, 1]],
    ['pr10', 'Records', 1, 'On a roll', 'Set 10 personal records', c => [c.prs, 10]],
    ['pr50', 'Records', 2, 'Record breaker', 'Set 50 personal records', c => [c.prs, 50]],
    ['pr100', 'Records', 3, 'Unstoppable', 'Set 100 personal records', c => [c.prs, 100]],
    // Variety
    ['ex10', 'Variety', 0, 'Explorer', 'Do 10 different exercises', c => [c.exs.size, 10]],
    ['ex25', 'Variety', 1, 'Well rounded', 'Do 25 different exercises', c => [c.exs.size, 25]],
    ['ex50', 'Variety', 2, 'Jack of all lifts', 'Do 50 different exercises', c => [c.exs.size, 50]],
    ['ex100', 'Variety', 3, 'Seen it all', 'Do 100 different exercises', c => [c.exs.size, 100]],
    ['allm', 'Variety', 1, 'Full coverage', 'Train chest, back, shoulders, legs, arms and core in one week', c => [c.bestMuscles, 6]],
    // Endurance and cardio
    ['long', 'Endurance', 1, 'Marathon session', 'Train for 90 minutes or more in one workout', c => [c.longest, 90], 'min'],
    ['km10', 'Endurance', 0, '10 km', 'Cover 10 km of cardio in total', c => [c.km, 10], 'km'],
    ['km50', 'Endurance', 1, '50 km', 'Cover 50 km of cardio in total', c => [c.km, 50], 'km'],
    ['km100', 'Endurance', 2, '100 km', 'Cover 100 km of cardio in total', c => [c.km, 100], 'km'],
    ['km250', 'Endurance', 3, '250 km', 'Cover 250 km of cardio in total', c => [c.km, 250], 'km'],
    // Fire service
    ['fire', 'Fire service', 2, 'Fireground fit', 'Log a rescue dummy drag, a hose drag and a sled drag', c => [['dummy_drag', 'hose_drag', 'sled_pull'].filter(x => c.exs.has(x)).length, 3]],
    ['fire10', 'Fire service', 3, 'On the run', 'Do 10 workouts that include fireground work', c => [c.fireWorkouts, 10]],
    // Habits (not tied to a workout)
    ['bw10', 'Habits', 0, 'Weigh-in habit', 'Log your bodyweight 10 times', c => [c.bwCount, 10], '', true],
    ['own', 'Habits', 0, 'Architect', 'Make a routine of your own', c => [c.ownRoutines, 1], '', true],
  ].map(a => ({ id: a[0], group: a[1], tier: tiers[a[2]], title: a[3], desc: a[4], prog: a[5], unit: a[6] || '', habit: !!a[7] }));

  const FIRE = new Set(['dummy_drag', 'hose_drag', 'sled_pull', 'sled_push', 'tire_flip', 'sledgehammer', 'rucking']);
  const MUS = ['Chest', 'Back', 'Shoulders', 'Legs', 'Arms', 'Core'];
  const weekKey = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };

  /* Replays every workout oldest first; returns {id: date earned} for everything earned, and the final stats. */
  function evaluate(S, ex, hasVal, bodyAt, extra) {
    const c = { n: 0, vol: 0, max: {}, rel: {}, prs: 0, exs: new Set(), km: 0, longest: 0, bigSession: 0, early: 0, late: 0,
      weekN: new Map(), weekM: new Map(), bestWeek: 0, bestMuscles: 0, streak: 0, fireWorkouts: 0, bwCount: 0, ownRoutines: 0 };
    const got = {};
    const check = when => { for (const a of A) if (!got[a.id]) { const [cur, goal] = a.prog(c); if (cur >= goal) got[a.id] = when; } };
    const ws = [...S.workouts].sort((a, b) => a.start - b.start);
    for (const w of ws) {
      c.n++;
      let v = 0, fire = false;
      const wk = weekKey(w.start);
      c.weekN.set(wk, (c.weekN.get(wk) || 0) + 1); c.bestWeek = Math.max(c.bestWeek, c.weekN.get(wk));
      const ms = c.weekM.get(wk) || new Set();
      for (const it of w.items) {
        const e = ex(it.ex), sets = it.sets.filter(s => !s.wu && hasVal(e.kind, s));
        if (!sets.length) continue;
        c.exs.add(it.ex); if (FIRE.has(it.ex)) fire = true; if (MUS.includes(e.muscle)) ms.add(e.muscle);
        for (const s of sets) {
          if (e.kind === 'wr') { v += (s.w || 0) * (s.r || 0); if (s.r >= 1 && s.w > (c.max[it.ex] || 0)) c.max[it.ex] = s.w; }
          if (s.d) c.km += +s.d || 0;
        }
      }
      c.weekM.set(wk, ms); c.bestMuscles = Math.max(c.bestMuscles, ms.size);
      c.vol += v; c.bigSession = Math.max(c.bigSession, v);
      c.prs += w.prs || 0;
      c.longest = Math.max(c.longest, (w.end - w.start) / 60000);
      const h = new Date(w.start); const hm = h.getHours() + h.getMinutes() / 60;
      if (hm < 6.5) c.early = 1; if (hm >= 21) c.late = 1;
      if (fire) c.fireWorkouts++;
      const bw = bodyAt(w.start);
      if (bw) for (const k of ['bench', 'squat', 'deadlift']) if (c.max[k]) c.rel[k] = Math.max(c.rel[k] || 0, c.max[k] / bw);
      // longest run of consecutive training weeks so far
      let run = 0, best = 0, prev = null;
      for (const k of [...c.weekN.keys()].sort((a, b) => a - b)) { run = prev !== null && Math.round((k - prev) / 6048e5) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = k; }
      c.streak = best;
      check(w.end);
    }
    c.bwCount = (S.meta.bw || []).filter(x => x.w).length;
    c.ownRoutines = extra.ownRoutines;
    check(Date.now());
    return { got, ctx: c };
  }

  /* ---------- emblems: hexagonal medal, tier rim, dark face, specific drawing, value banner ---------- */
  const G = { // drawings on a 24-unit grid, stroked
    cal: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4M9 15l2 2 4-4"/>',
    week: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M7 11v4M10.5 11v4M14 11v4M17.5 11v4"/>',
    sun: '<circle cx="12" cy="15" r="4"/><path d="M12 6v2M5.5 9l1.5 1.4M18.5 9 17 10.4M3 15h2M19 15h2M3 20h18"/>',
    moon: '<path d="M16.5 15.5A7 7 0 0 1 9 5a7 7 0 1 0 7.5 10.5z"/><path d="M17 5v3M15.5 6.5h3"/>',
    flame: '<path d="M12 2.5c.9 3.4 5.3 5 5.3 10.2a5.3 5.3 0 0 1-10.6 0c0-2.7 1.5-4 2.2-6.2 1.1 1 1.8 2.2 2.1 3.6 1.3-1.8 1.7-4.3 1-7.6z"/><path d="M12 20.5a2.3 2.3 0 0 1-2.3-2.3c0-1.6 1.6-2.2 2.3-4 .7 1.8 2.3 2.4 2.3 4a2.3 2.3 0 0 1-2.3 2.3z"/>',
    stack: '<rect x="3.5" y="15.5" width="17" height="4.5" rx="1.2"/><rect x="5.5" y="10.5" width="13" height="4.5" rx="1.2"/><rect x="8" y="5.5" width="8" height="4.5" rx="1.2"/>',
    bolt: '<path d="M13 2.5 5.5 13.5h5.5L10 21.5l8.5-11.5H13z"/>',
    bench: '<path d="M2.5 8h19"/><rect x="4" y="4.5" width="2.6" height="7" rx=".8"/><rect x="17.4" y="4.5" width="2.6" height="7" rx=".8"/><path d="M5 15h14M8 15v5M16 15v5"/>',
    squat: '<circle cx="12" cy="4.5" r="2"/><path d="M2.5 8.5h19"/><rect x="3" y="5.5" width="2.4" height="6" rx=".8"/><rect x="18.6" y="5.5" width="2.4" height="6" rx=".8"/><path d="M9 8.5l1 4-2.5 4 2 4M15 8.5l-1 4 2.5 4-2 4"/>',
    deadlift: '<path d="M2.5 18.5h19"/><circle cx="5.2" cy="18.5" r="3.2"/><circle cx="18.8" cy="18.5" r="3.2"/><circle cx="12" cy="4" r="2"/><path d="M12 6v6l-2.5 6.5M12 12l2.5 6.5M9 9.5l3 1 3-1"/>',
    press: '<path d="M2.5 3.5h19"/><rect x="3" y="1.2" width="2.4" height="4.6" rx=".8"/><rect x="18.6" y="1.2" width="2.4" height="4.6" rx=".8"/><path d="M8 3.5l2.5 6M16 3.5l-2.5 6"/><circle cx="12" cy="11" r="1.9"/><path d="M12 13v4.5l-2.5 4M12 17.5l2.5 4"/>',
    plates: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.6"/>',
    scale: '<path d="M12 4v16M7 20h10M5 8h14"/><path d="M5 8 2.5 14h5zM19 8l-2.5 6h5z"/><circle cx="12" cy="4" r="1.3"/>',
    star: '<path d="M12 2.8l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17l-5.6 3 1.1-6.2L3 9.4l6.2-.9z"/>',
    trophy: '<path d="M7 3.5h10v5a5 5 0 0 1-10 0z"/><path d="M7 5.5H4a3 3 0 0 0 3 4.5M17 5.5h3a3 3 0 0 1-3 4.5M12 13.5v3.5M8 21h8M9 17h6v4H9z"/>',
    grid: '<rect x="3.5" y="3.5" width="7.5" height="7.5" rx="1.6"/><rect x="13" y="3.5" width="7.5" height="7.5" rx="1.6"/><rect x="3.5" y="13" width="7.5" height="7.5" rx="1.6"/><path d="M16.75 13v7.5M13 16.75h7.5"/>',
    body: '<circle cx="12" cy="4" r="2"/><path d="M12 6.5v7M7 8.5l5 1.5 5-1.5M9.5 21l2.5-7.5 2.5 7.5"/><path d="M3 9.5h2M19 9.5h2M5 7v5M19 7v5"/>',
    watch: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 9v4.5l3 2M9.5 2.5h5M12 2.5V6M18.5 6.5l1.5-1.5"/>',
    road: '<path d="M8 21 10.5 3M16 21 13.5 3M12 18v2M12 13v2M12 8v2M12 3.5v1.5"/>',
    helmet: '<path d="M3 17.5h18M4.5 17.5c0-5 3.4-9.5 7.5-9.5s7.5 4.5 7.5 9.5"/><path d="M12 8V4.5M9.5 5h5M8 17.5V13M16 17.5V13M2 20.5h20"/>',
    hose: '<path d="M4 19c3 0 3-4 6-4s3 4 6 4 3-4 4-4"/><path d="M17 4.5h4v4M21 4.5l-6 6"/><circle cx="7" cy="9" r="3.2"/><path d="M7 7.6V9h1.4"/>',
    weigh: '<rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8.5 10a4.5 4.5 0 0 1 7 0M12 10.5l1.5-2"/>',
    plan: '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M9 3.5V2M15 3.5V2M8.5 9h7M8.5 13h7M8.5 17h4"/>',
  };
  const PICK = { first: 'bolt', early: 'sun', late: 'moon', wk3: 'week', wk5: 'week', s5: 'bolt', s10: 'bolt', s20: 'bolt',
    t300: 'plates', t400: 'plates', t500: 'plates', rb1: 'scale', rq15: 'scale', rd2: 'scale', pr100: 'trophy', pr50: 'trophy',
    allm: 'body', fire: 'helmet', fire10: 'hose', bw10: 'weigh', own: 'plan' };
  const GROUP = { Consistency: 'cal', Streaks: 'flame', Volume: 'stack', Records: 'star', Variety: 'grid', Endurance: 'road', 'Fire service': 'helmet', Habits: 'weigh' };
  const glyph = a => {
    if (PICK[a.id]) return PICK[a.id];
    if (a.id === 'long') return 'watch';
    if (a.group === 'Big lifts') return { b: 'bench', q: 'squat', d: 'deadlift', o: 'press' }[a.id[0]] || 'plates';
    return GROUP[a.group] || 'star';
  };
  const LABEL = { first: '1ST', early: 'AM', late: 'PM', wk3: '3 / WK', wk5: '5 / WK', rb1: '1× BW', rq15: '1.5× BW', rd2: '2× BW',
    pr1: 'PR', allm: 'ALL 6', long: "90'", fire: 'FIRE', fire10: '10', bw10: '10', own: 'NEW', st52: '1 YR' };
  const label = a => {
    if (LABEL[a.id]) return LABEL[a.id];
    const num = (a.id.match(/\d+/) || [''])[0];
    if (a.unit === 't') return num + ' T';
    if (a.unit === 'kg') return num + ' KG';
    if (a.unit === 'km') return num + ' KM';
    if (a.unit === 'weeks') return num + ' WK';
    return num;
  };
  const RIM = { bronze: ['#f0b47c', '#b8743d', '#7a451c'], silver: ['#f1f4f7', '#b9c1ca', '#77808b'], gold: ['#ffe28a', '#e0ab2a', '#9a6a0c'], plat: ['#ffab84', '#e0582f', '#9c3115'] };
  const INK = { bronze: '#f0b47c', silver: '#e6ebf0', gold: '#ffd766', plat: '#ff9a6e' };
  // gradients defined once for the whole page
  (function defs() {
    if (document.getElementById('achdefs')) return;
    const lin = (id, c) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".55" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient>`;
    const d = document.createElement('div');
    d.innerHTML = `<svg id="achdefs" width="0" height="0" style="position:absolute" aria-hidden="true">${DEFS()}</svg>`;
    (document.body || document.documentElement).appendChild(d.firstChild);
  })();
  function DEFS() {
    const lin = (id, c) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".55" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient>`;
    return `<defs>
      ${Object.entries(RIM).map(([k, c]) => lin('rim-' + k, c)).join('')}${lin('rim-lock', ['#5d636d', '#3d424a', '#2a2e34'])}
      <radialGradient id="face" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#2d3139"/><stop offset="1" stop-color="#121418"/></radialGradient>
      <radialGradient id="face-lock" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#2a2d33"/><stop offset="1" stop-color="#1a1c20"/></radialGradient>
      <linearGradient id="shine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>
    </defs>`;
  }
  const hex = r => [-90, -30, 30, 90, 150, 210].map(t => { const a = t * Math.PI / 180; return (32 + r * Math.cos(a)).toFixed(2) + ',' + (31 + r * Math.sin(a)).toFixed(2); }).join(' ');
  const H28 = hex(28), H23 = hex(22.5), H20 = hex(20);
  const PIPS = { bronze: 1, silver: 2, gold: 3, plat: 4 };
  const badge = (a, on, size) => {
    const t = on ? a.tier : 'lock', ink = on ? INK[a.tier] : '#6c727c', lab = label(a), pips = PIPS[a.tier];
    const fs = lab.length > 6 ? 7.4 : lab.length > 4 ? 8.6 : 9.6;
    return `<span class="emb${on ? ' on' : ''} ${a.tier}" style="--s:${size || 54}px" title="${a.title}"><svg viewBox="0 0 64 66" aria-hidden="true">
      <polygon points="${H28}" fill="url(#rim-${t})" stroke="${on ? RIM[a.tier][2] : '#25282d'}" stroke-width="1" stroke-linejoin="round"/>
      <polygon points="${H23}" fill="url(#face${on ? '' : '-lock'})" stroke="#0b0c0f" stroke-width="1" stroke-linejoin="round"/>
      <polygon points="${H20}" fill="none" stroke="${ink}" stroke-opacity=".28" stroke-width=".8" stroke-linejoin="round"/>
      <g transform="translate(22.4 14.6) scale(.8)" fill="none" stroke="${ink}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${G[glyph(a)]}</g>
      <g fill="${ink}" opacity="${on ? 1 : .6}">${Array.from({ length: pips }, (_, i) => `<circle cx="${32 + (i - (pips - 1) / 2) * 4}" cy="11" r="1.1"/>`).join('')}</g>
      <path d="M9 42.5h46l-3 5.2 3 5.3H9l3-5.3z" fill="url(#rim-${t})" stroke="${on ? RIM[a.tier][2] : '#25282d'}" stroke-width=".8" stroke-linejoin="round"/>
      <text x="32" y="${50.6 - (9.6 - fs) / 2}" text-anchor="middle" font-family="Barlow Condensed,Inter,sans-serif" font-weight="700" font-size="${fs}" letter-spacing=".4" fill="${on ? '#16181d' : '#9aa0a8'}">${lab}</text>
      <polygon points="${H28}" fill="url(#shine)" pointer-events="none"/>
    </svg></span>`;
  };

  /* The medal as a PNG data URL (for phone notifications). The banner text is drawn on the canvas
     so it uses the app's font, which an SVG drawn as an image can't load. */
  function png(a, px) {
    px = px || 192;
    const svg = badge(a, true, px).replace(/^<span[^>]*>/, '').replace(/<\/span>$/, '')
      .replace('<svg viewBox', `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${Math.round(px * 66 / 64)}" viewBox`)
      .replace(' aria-hidden="true">', ' aria-hidden="true">' + DEFS())
      .replace(/<text[\s\S]*?<\/text>/, '');
    return new Promise(res => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas'); c.width = px; c.height = px;
        const g = c.getContext('2d'), k = px / 64, lab = label(a), fs = lab.length > 6 ? 7.4 : lab.length > 4 ? 8.6 : 9.6;
        g.drawImage(img, 0, 0, px, px * 66 / 64 * (64 / 66));
        g.fillStyle = '#16181d'; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        g.font = `700 ${fs * k}px "Barlow Condensed", Inter, sans-serif`;
        g.fillText(lab, 32 * k, (50.6 - (9.6 - fs) / 2) * k * (64 / 66));
        try { res(c.toDataURL('image/png')); } catch (e) { res(''); }
      };
      img.onerror = () => res('');
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  }

  window.ACH = { png, list: A, evaluate, badge, groups: ['Consistency', 'Streaks', 'Volume', 'Big lifts', 'Records', 'Variety', 'Endurance', 'Fire service', 'Habits'] };
})();
