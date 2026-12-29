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

  const ICON = {
    Consistency: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4M9 15l2 2 4-4"/>',
    Streaks: '<path d="M12 3c.8 3.2 4.8 4.6 4.8 9.3a4.8 4.8 0 0 1-9.6 0c0-2.4 1.4-3.6 2-5.6 1 .9 1.6 2 1.9 3.3 1.2-1.6 1.5-3.9.9-7z"/>',
    Volume: '<rect x="4" y="15" width="16" height="4" rx="1"/><rect x="6" y="10" width="12" height="4" rx="1"/><rect x="8" y="5" width="8" height="4" rx="1"/>',
    'Big lifts': '<path d="M3 12h18"/><rect x="5" y="7" width="3" height="10" rx="1"/><rect x="16" y="7" width="3" height="10" rx="1"/>',
    Records: '<path d="M12 3.5l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.8l-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
    Variety: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    Endurance: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M10 3h4"/>',
    'Fire service': '<path d="M4 17h16M5.5 17a6.5 6.5 0 0 1 13 0M12 10.5V7M9 8h6M12 17v-3"/>',
    Habits: '<path d="M5 20h14l-1.5-12h-11z"/><path d="M9 8a3 3 0 0 1 6 0M12 14l2-2.5"/>',
  };
  const badge = (a, on, size) => `<span class="badge ${a.tier}${on ? ' on' : ''}" style="--s:${size || 54}px"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[a.group] || ICON.Records}</svg></span>`;

  window.ACH = { list: A, evaluate, badge, groups: ['Consistency', 'Streaks', 'Volume', 'Big lifts', 'Records', 'Variety', 'Endurance', 'Fire service', 'Habits'] };
})();
