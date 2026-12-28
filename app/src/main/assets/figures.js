/* Exercise figures: a side-view figure for each built-in exercise, drawn from two key poses
   (start A, finish B) with simple inverse kinematics for arms and legs, plus the equipment. */
(function () {
  const G = 97, T = 26, NK = 8.5, HR = 6, UA = 13, FA = 13, TH = 18, SH = 18, FT = 7;
  const RAD = Math.PI / 180, dir = a => [Math.cos(a * RAD), Math.sin(a * RAD)];
  const add = (p, q, k = 1) => [p[0] + q[0] * k, p[1] + q[1] * k];

  function ik(root, tgt, l1, l2, pref) {
    const dx = tgt[0] - root[0], dy = tgt[1] - root[1];
    let d = Math.hypot(dx, dy) || 0.001;
    const base = Math.atan2(dy, dx);
    if (d >= l1 + l2 - 0.01) {
      const j = [root[0] + Math.cos(base) * l1, root[1] + Math.sin(base) * l1];
      return [j, [root[0] + Math.cos(base) * (l1 + l2), root[1] + Math.sin(base) * (l1 + l2)]];
    }
    d = Math.max(d, Math.abs(l1 - l2) + 0.01);
    const a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
    const c = [base + a, base - a].map(b => [root[0] + Math.cos(b) * l1, root[1] + Math.sin(b) * l1]);
    const mx = (root[0] + tgt[0]) / 2, my = (root[1] + tgt[1]) / 2;
    const sc = j => (j[0] - mx) * pref[0] + (j[1] - my) * pref[1];
    const j = sc(c[0]) >= sc(c[1]) ? c[0] : c[1];
    const ed = Math.atan2(tgt[1] - j[1], tgt[0] - j[0]);
    return [j, [j[0] + Math.cos(ed) * l2, j[1] + Math.sin(ed) * l2]];
  }

  /* ---- base postures ---- */
  const B = {
    S: { hip: [60, 61], t: -90, hand: [61, 60], ank: [60, 97] },                       // standing
    SEAT: { hip: [56, 79], t: -90, hand: [62, 80], ank: [74, 97] },                    // seated on a bench
    LY: { hip: [72, 68], t: 180, ank: [84, 97] },                                      // lying on a bench
    IN: { hip: [72, 69], t: -150, ank: [86, 97] },                                     // incline bench
    BO: { hip: [48, 64], t: -20, ank: [60, 97] },                                      // bent over
    HANG: { hip: [60, 60], t: -90, hand: [60, 8], ank: [52, 92] },                     // hanging from bar
  };

  /* ---- exercises: base, A (start), B (finish), hold, props, eb (elbow pref), kb (knee pref) ---- */
  const D = {
    bench: { b: 'LY', A: { hand: [44, 40] }, B: { hand: [48, 63] }, hold: 'bb', props: ['pad'], eb: [1, 1], kb: [1, -1] },
    incline_bench: { b: 'IN', A: { hand: [47, 31] }, B: { hand: [52, 55] }, hold: 'bb', props: ['pad', 'seat'], eb: [1, 1], kb: [1, -1] },
    cable_fly: { b: 'S', A: { t: -82, hand: [50, 40] }, B: { t: -82, hand: [82, 48] }, hold: 'grip', cable: [100, 12], props: [['post', 104, 8]], eb: [0, 1] },
    pec_deck: { b: 'SEAT', A: { hand: [44, 46] }, B: { hand: [74, 46] }, hold: 'grip', props: ['pad', 'seat'], eb: [0, 1] },
    pushup: { b: 'S', A: { hip: [48, 78], t: -12, hand: [74, 97], ank: [16, 92], ft: 75 }, B: { hip: [48, 87], t: -6, hand: [74, 97], ank: [16, 93], ft: 75 }, eb: [-1, 0] },
    dips: { b: 'S', A: { hip: [58, 64], t: -84, hand: [62, 64], ank: [44, 90] }, B: { hip: [56, 76], t: -72, hand: [62, 64], ank: [42, 100] }, props: [['bar', 52, 82, 65]], eb: [-1, 0], kb: [1, 1] },

    deadlift: { b: 'S', A: { hip: [44, 72], t: -35, hand: [66, 86], ank: [58, 97] }, B: {}, hold: 'bb', th: 'A' },
    rdl: { b: 'S', A: {}, B: { hip: [50, 62], t: -16, hand: [75, 82], ank: [57, 97] }, hold: 'bb', kb: [1, 0] },
    row: { b: 'BO', A: { hand: [72, 84] }, B: { hand: [64, 67] }, hold: 'bb', eb: [-1, -1] },
    pullup: { b: 'HANG', A: {}, B: { hip: [60, 41], ank: [50, 74] }, props: [['bar', 38, 84, 7]], eb: [-1, 0], kb: [-1, 1] },
    lat_pd: { b: 'SEAT', A: { hand: [57, 14] }, B: { hand: [60, 48] }, hold: 'grip', cable: [58, 2], props: ['seat'], eb: [-1, 1] },
    cable_row: { b: 'S', A: { hip: [40, 85], t: -88, ank: [74, 86], ft: -80, hand: [66, 63] }, B: { hip: [40, 85], t: -98, ank: [74, 86], ft: -80, hand: [44, 67] }, hold: 'grip', cable: [104, 70], props: [['box', 20, 89, 40, 8], ['line', 80, 74, 80, 92, 3], ['post', 106, 64]], eb: [-1, 0], kb: [0, -1] },
    facepull: { b: 'S', A: { t: -88, hand: [84, 36] }, B: { t: -88, hand: [62, 29] }, hold: 'grip', cable: [104, 33], props: [['post', 106, 26]], eb: [-1, 0] },
    back_ext: { b: 'S', A: { hip: [62, 56], t: 112, hr: [3, 5], ank: [94, 80], ft: 90 }, B: { hip: [62, 56], t: -172, hr: [3, 5], ank: [94, 80], ft: 90 }, props: [['line', 56, 62, 72, 62, 5], ['line', 64, 62, 64, 97, 3], ['line', 90, 86, 100, 86, 4], ['line', 95, 86, 95, 97, 3]], eb: [1, 1], kb: [0, 1] },

    ohp: { b: 'S', A: { hand: [64, 34] }, B: { hand: [61, 9] }, hold: 'bb', eb: [1, 1] },
    db_shoulder: { b: 'SEAT', A: { hand: [60, 47] }, B: { hand: [57, 27] }, hold: 'db', props: ['pad', 'seat'], eb: [1, 1] },
    lat_raise: { b: 'S', A: { hand: [62, 60] }, B: { hand: [85, 37] }, hold: 'db', eb: [0, 1] },
    rear_delt: { b: 'BO', A: { hand: [72, 82] }, B: { hand: [70, 60] }, hold: 'db', eb: [1, 1] },
    shrug: { b: 'S', A: { hand: [61, 61] }, B: { hand: [61, 56], lift: 5 }, hold: 'bb' },
    upright: { b: 'S', A: { hand: [62, 60] }, B: { hand: [63, 38] }, hold: 'bb', eb: [1, -1] },

    squat: { b: 'S', A: { hr: [-5, -1] }, B: { hip: [44, 78], t: -56, hr: [-5, -1] }, hold: 'bbBack', eb: [-1, 1] },
    front_squat: { b: 'S', A: { hr: [8, -1] }, B: { hip: [46, 80], t: -72, hr: [8, -1] }, hold: 'bbFront', eb: [1, 1] },
    goblet: { b: 'S', A: { hr: [8, 8] }, B: { hip: [46, 81], t: -68, hr: [8, 8] }, hold: 'kb', eb: [1, 1] },
    hack: { b: 'S', A: { t: -78, hr: [4, 6] }, B: { hip: [46, 76], t: -62, hr: [4, 6] }, props: ['pad'], eb: [1, 1] },
    leg_press: { b: 'S', A: { hip: [40, 82], t: -155, ank: [72, 56], ft: -50, hand: [50, 86] }, B: { hip: [40, 82], t: -155, ank: [58, 64], ft: -50, hand: [50, 86] }, hold: 'sled', props: ['pad', ['box', 30, 86, 24, 11]], kb: [0, -1] },
    lunge: { b: 'S', A: {}, B: { hip: [56, 72], ank: [72, 97], ank2: [36, 96], ft2: 10 }, hold: 'db', kb: [1, 0], kb2: [0, 1] },
    bss: { b: 'S', A: { hip: [56, 62], ank: [64, 97], ank2: [36, 79], ft2: 30 }, B: { hip: [54, 74], ank: [70, 97], ank2: [36, 79], ft2: 30 }, hold: 'db', props: [['box', 16, 81, 24, 16]], kb: [1, 0], kb2: [0, 1] },
    step_up: { b: 'S', A: { hip: [52, 63], ank: [72, 79], ank2: [50, 97] }, B: { hip: [74, 43], ank: [74, 79], ank2: [64, 74] }, hold: 'db', props: [['box', 64, 80, 30, 17]], kb: [1, 0] },
    leg_ext: { b: 'SEAT', A: { t: -96, ank: [68, 97], hand: [52, 82] }, B: { t: -96, ank: [88, 80], hand: [52, 82] }, hold: 'roller', props: ['pad', 'seat'], kb: [1, -1] },
    leg_curl: { b: 'S', A: { hip: [58, 70], t: 180, ank: [94, 70], ft: 90, hr: [-4, 8] }, B: { hip: [58, 70], t: 180, ank: [72, 50], ft: 0, hr: [-4, 8] }, hold: 'roller', props: ['pad'], kb: [0, 1], eb: [0, 1] },
    hip_thrust: { b: 'S', A: { hip: [48, 87], t: -150, ank: [66, 97], hand: [50, 79] }, B: { hip: [46, 72], t: -178, ank: [64, 97], hand: [48, 64] }, hold: 'bbHip', props: [['box', 6, 77, 24, 20]], kb: [1, -1], eb: [1, -1] },
    calf: { b: 'S', A: {}, B: { hip: [60, 56], ank: [60, 92], ft: 42 }, hold: 'db' },

    curl: { b: 'S', A: { hand: [62, 61] }, B: { hand: [66, 36] }, hold: 'bb', eb: [-0.3, 1] },
    preacher: { b: 'S', A: { t: -82, hand: [84, 52] }, B: { t: -82, hand: [72, 30] }, hold: 'bb', props: [['line', 62, 41, 80, 54, 6], ['line', 72, 50, 72, 97, 3]], eb: [1, 1] },
    tri_pd: { b: 'S', A: { t: -86, hand: [72, 46] }, B: { t: -86, hand: [65, 63] }, hold: 'grip', cable: [74, 3], props: [['post', 78, 2]], eb: [-0.4, 1] },
    skull: { b: 'LY', A: { hand: [45, 40] }, B: { hand: [36, 52] }, hold: 'bb', props: ['pad'], eb: [1, -1], kb: [1, -1] },
    oh_ext: { b: 'S', A: { hand: [52, 32] }, B: { hand: [60, 9] }, hold: 'db', eb: [0.3, -1] },

    plank: { b: 'S', A: { hip: [48, 84], t: -8, hand: [86, 96], ank: [14, 91], ft: 75 }, B: { hip: [48, 83], t: -8, hand: [86, 96], ank: [14, 91], ft: 75 }, eb: [0, 1] },
    hlr: { b: 'HANG', A: { ank: [60, 96] }, B: { ank: [94, 62] }, props: [['bar', 38, 84, 7]], eb: [0, 1], kb: [1, 0] },
    crunch: { b: 'S', A: { hip: [60, 91], t: 180, hr: [-2, -7], ank: [80, 97] }, B: { hip: [60, 91], t: -150, hr: [-2, -7], ank: [80, 97] }, kb: [0, -1], eb: [1, -1] },
    cable_crunch: { b: 'S', A: { hip: [58, 74], t: -80, hr: [5, -5], ank: [38, 96] }, B: { hip: [58, 74], t: -22, hr: [5, -5], ank: [38, 96] }, hold: 'grip', cable: [64, 2], kb: [1, 1], eb: [1, 1] },
    russian: { b: 'S', A: { hip: [50, 92], t: -125, hand: [68, 76], ank: [84, 84] }, B: { hip: [50, 92], t: -125, hand: [52, 82], ank: [84, 84] }, kb: [0, -1], eb: [1, 1] },
    ab_wheel: { b: 'S', A: { hip: [56, 74], t: -42, hand: [76, 91], ank: [36, 95], ft: 0 }, B: { hip: [52, 83], t: -8, hand: [97, 91], ank: [36, 95], ft: 0 }, hold: 'wheel', kb: [1, 1], eb: [0, 1] },

    run: { b: 'S', A: { t: -78, hand: [70, 52], hand2: [50, 66], ank: [76, 90], ank2: [40, 84] }, B: { t: -78, hand: [50, 66], hand2: [70, 52], ank: [40, 84], ank2: [76, 90] }, eb: [-1, 1], kb: [1, 0], kb2: [1, 0] },
    cycle: { b: 'S', A: { hip: [46, 56], t: -48, hand: [80, 50], ank: [69, 86], ank2: [51, 82] }, B: { hip: [46, 56], t: -48, hand: [80, 50], ank: [51, 82], ank2: [69, 86] }, props: ['bike'], kb: [1, -1], kb2: [1, -1], eb: [0, 1] },
    row_erg: { b: 'S', A: { hip: [44, 86], t: -60, hand: [76, 72], ank: [76, 82] }, B: { hip: [22, 86], t: -112, hand: [36, 74], ank: [76, 82] }, hold: 'grip', cable: [98, 80], props: [['line', 8, 90, 104, 90, 3], ['line', 80, 74, 80, 90, 3]], kb: [0, -1], eb: [-1, 1] },
    elliptical: { b: 'S', A: { hip: [56, 58], t: -86, hand: [74, 42], hand2: [62, 50], ank: [66, 90], ank2: [46, 86] }, B: { hip: [56, 58], t: -86, hand: [62, 50], hand2: [74, 42], ank: [46, 86], ank2: [66, 90] }, props: [['line', 36, 94, 96, 94, 3], ['line', 88, 94, 84, 30, 3]], eb: [-1, 1] },

    kb_swing: { b: 'S', A: { hip: [44, 72], t: -40, hand: [58, 90], ank: [60, 97] }, B: { t: -92, hand: [86, 38] }, hold: 'kb', th: 'B' },
    clean: { b: 'S', A: { hip: [44, 72], t: -35, hand: [66, 86], ank: [58, 97] }, B: { hand: [67, 35] }, hold: 'bb', eb: [1, 1] },
    thruster: { b: 'S', A: { hip: [46, 80], t: -72, hand: [62, 55] }, B: { hand: [61, 9] }, hold: 'bb', eb: [1, 1] },
    burpee: { b: 'S', A: { hip: [50, 82], t: -40, hand: [74, 96], ank: [60, 97] }, B: { hip: [60, 57], hand: [61, 5], ank: [60, 90] }, eb: [0, 1] },
    farmers: { b: 'S', A: { t: -88, ank: [70, 96], ank2: [50, 95], hand: [61, 61] }, B: { t: -88, ank: [50, 95], ank2: [70, 96], hand: [61, 61] }, hold: 'kb2', kb: [1, 0], kb2: [1, 0] },
  };
  // Variants that share a movement
  const V = (src, o) => Object.assign({}, D[src], o);
  D.db_bench = V('bench', { hold: 'db' });
  D.cgbp = V('bench', {});
  D.incline_db = V('incline_bench', { hold: 'db' });
  D.tbar = V('row', {});
  D.db_row = V('row', { hold: 'db', props: [['box', 76, 74, 26, 23]] });
  D.chinup = V('pullup', {});
  D.arnold = V('db_shoulder', {});
  D.db_curl = V('curl', { hold: 'db' });
  D.hammer = V('curl', { hold: 'db' });
  D.side_plank = V('plank', {});
  D.walk = V('run', { A: { t: -86, hand: [64, 60], hand2: [56, 60], ank: [70, 96], ank2: [50, 95] }, B: { t: -86, hand: [56, 60], hand2: [64, 60], ank: [50, 95], ank2: [70, 96] }, eb: [0, 1] });
  D.skip = { b: 'S', A: { hand: [70, 64], ank: [60, 95], ft: 20 }, B: { hip: [60, 55], hand: [70, 60], ank: [60, 90], ft: 20 }, hold: 'rope', eb: [-1, 1] };


  /* ---- added Dec 2026 ---- */
  Object.assign(D, {
    decline_bench: { b: 'S', A: { hip: [72, 64], t: 168, ank: [88, 80], ft: 60, hand: [42, 40] }, B: { hip: [72, 64], t: 168, ank: [88, 80], ft: 60, hand: [48, 66] }, hold: 'bb', props: ['pad'], eb: [1, 1], kb: [1, -1] },
    smith_bench: V('bench', { props: ['pad', ['bar', 30, 30, 4], ['line', 30, 4, 30, 97, 2], ['line', 60, 4, 60, 97, 2]] }),
    machine_press: { b: 'SEAT', A: { hand: [66, 50] }, B: { hand: [86, 48] }, hold: 'grip', props: ['pad', 'seat'], eb: [0, 1] },
    machine_incline: { b: 'SEAT', A: { hand: [64, 44] }, B: { hand: [82, 30] }, hold: 'grip', props: ['pad', 'seat'], eb: [0, 1] },
    machine_fly: { b: 'SEAT', A: { hand: [44, 46] }, B: { hand: [74, 46] }, hold: 'grip', props: ['pad', 'seat'], eb: [0, 1] },
    db_fly: { b: 'LY', A: { hand: [45, 40] }, B: { hand: [32, 62] }, hold: 'db', props: ['pad'], eb: [1, -1], kb: [1, -1] },
    sumo_deadlift: { b: 'S', A: { hip: [46, 74], t: -52, hand: [62, 86], ank: [60, 97] }, B: {}, hold: 'bb', th: 'A' },
    trap_bar: V('deadlift', {}),
    rack_pull: { b: 'S', A: { hip: [48, 64], t: -48, hand: [66, 72] }, B: {}, hold: 'bb', th: 'A', props: [['box', 56, 80, 30, 17]] },
    stiff_leg: { b: 'S', A: {}, B: { hip: [52, 61], t: -10, hand: [78, 88], ank: [58, 97] }, hold: 'bb', kb: [1, 0] },
    straight_arm_pd: { b: 'S', A: { t: -72, hand: [84, 24] }, B: { t: -72, hand: [70, 62] }, hold: 'grip', cable: [86, 3], props: [['post', 92, 2]], eb: [1, -1] },
    inverted_row: { b: 'S', A: { hip: [46, 87], t: -20, hand: [76, 58], ank: [14, 95], ft: 90 }, B: { hip: [46, 78], t: -34, hand: [76, 58], ank: [14, 95], ft: 90 }, props: [['bar', 62, 94, 57], ['line', 92, 57, 92, 97, 3]], eb: [-1, 1] },
    good_morning: { b: 'S', A: { hr: [-5, -1] }, B: { hip: [50, 62], t: -12, hr: [-5, -1], ank: [57, 97] }, hold: 'bbBack', eb: [-1, 1] },
    machine_row: V('cable_row', {}),
    machine_shoulder: V('db_shoulder', { hold: 'grip' }),
    front_raise: V('lat_raise', {}),
    cable_lat_raise: V('lat_raise', { hold: 'grip', cable: [56, 95] }),
    reverse_pec_deck: { b: 'SEAT', A: { hand: [74, 46] }, B: { hand: [46, 46] }, hold: 'grip', props: ['pad', 'seat'], eb: [0, 1] },
    db_shrug: V('shrug', { hold: 'db' }),
    push_press: { b: 'S', A: { hip: [58, 65], hand: [64, 37] }, B: { hand: [61, 9] }, hold: 'bb', eb: [1, 1] },
    landmine_press: { b: 'S', A: { t: -84, hand: [68, 36] }, B: { t: -80, hand: [88, 16] }, hold: 'grip', cable: [20, 96], eb: [1, 1] },
    smith_squat: V('squat', { props: [['line', 34, 4, 34, 97, 2], ['line', 82, 4, 82, 97, 2]] }),
    box_squat: V('squat', { props: [['box', 26, 80, 18, 17]] }),
    seated_leg_curl: { b: 'SEAT', A: { t: -96, ank: [88, 80], hand: [52, 82] }, B: { t: -96, ank: [64, 99], hand: [52, 82] }, hold: 'roller', props: ['pad', 'seat'], kb: [1, -1] },
    hip_abduction: { b: 'SEAT', A: { t: -100, hand: [54, 82] }, B: { t: -100, hand: [54, 82], ank: [76, 96] }, props: ['pad', 'seat'] },
    glute_bridge: { b: 'S', A: { hip: [50, 92], t: 178, ank: [70, 97], hand: [30, 95] }, B: { hip: [50, 80], t: 154, ank: [70, 97], hand: [30, 95] }, kb: [1, -1], eb: [0, 1] },
    wall_sit: { b: 'SEAT', A: { hand: [66, 78] }, B: { hand: [66, 78] }, props: [['line', 48, 12, 48, 97, 3]] },
    reverse_lunge: V('lunge', {}),
    seated_calf: { b: 'SEAT', A: { ank: [74, 97], ft: 0, hand: [72, 76] }, B: { ank: [74, 93], ft: 40, hand: [72, 72] }, props: ['seat', ['box', 70, 75, 14, 4]] },
    nordic: { b: 'S', A: { hip: [58, 74], t: -84, hr: [6, 8], ank: [38, 96] }, B: { hip: [66, 79], t: -24, hr: [6, 8], ank: [38, 96] }, props: [['box', 26, 88, 14, 9]], kb: [1, 1], eb: [1, 1] },
    ez_curl: V('curl', {}),
    cable_curl: V('curl', { hold: 'grip', cable: [64, 96] }),
    machine_curl: V('preacher', { hold: 'grip' }),
    concentration: { b: 'SEAT', A: { t: -62, hand: [78, 88] }, B: { t: -62, hand: [74, 62] }, hold: 'db', props: ['seat'], eb: [-1, 1] },
    rope_pushdown: V('tri_pd', {}),
    db_kickback: { b: 'BO', A: { hand: [68, 74] }, B: { hand: [46, 58] }, hold: 'db', eb: [-1, -1] },
    reverse_curl: V('curl', {}),
    wrist_curl: { b: 'SEAT', A: { t: -66, hand: [86, 76] }, B: { t: -66, hand: [87, 70] }, hold: 'db', props: ['seat'], eb: [-1, 1] },
    dead_bug: { b: 'S', A: { hip: [60, 91], t: 180, hand: [36, 66], ank: [78, 72] }, B: { hip: [60, 91], t: 180, hand: [22, 80], ank: [90, 88] }, kb: [0, -1], eb: [0, -1] },
    pallof: { b: 'S', A: { t: -88, hand: [66, 46] }, B: { t: -88, hand: [86, 45] }, hold: 'grip', cable: [104, 44], props: [['post', 106, 36]], eb: [0, 1] },
    mountain_climber: { b: 'S', A: { hip: [48, 80], t: -14, hand: [74, 97], ank: [16, 92], ank2: [56, 90], ft: 75 }, B: { hip: [48, 80], t: -14, hand: [74, 97], ank: [56, 90], ank2: [16, 92], ft: 75 }, eb: [-1, 0], kb: [1, 1], kb2: [1, 1] },
    leg_raise: { b: 'S', A: { hip: [58, 91], t: 180, hand: [44, 95], ank: [94, 92] }, B: { hip: [58, 91], t: 180, hand: [44, 95], ank: [66, 56] }, kb: [1, -1], eb: [0, 1] },
    hollow: { b: 'S', A: { hip: [60, 90], t: -168, hr: [-24, -2], ank: [96, 84] }, B: { hip: [60, 90], t: -170, hr: [-24, -2], ank: [96, 85] }, eb: [-1, -1] },
    stair: V('step_up', { hold: null, props: [['box', 64, 80, 30, 17], ['box', 92, 63, 26, 34]] }),
    air_bike: V('cycle', {}),
    ski_erg: { b: 'S', A: { t: -88, hand: [66, 16] }, B: { hip: [50, 68], t: -40, hand: [72, 76], ank: [60, 97] }, hold: 'grip', cable: [70, 3], props: [['post', 84, 2]], eb: [0, 1] },
    sled_push: { b: 'S', A: { hip: [48, 66], t: -24, hand: [80, 60], ank: [66, 97], ank2: [30, 92] }, B: { hip: [50, 66], t: -24, hand: [82, 60], ank: [36, 92], ank2: [64, 97] }, props: [['box', 82, 76, 24, 21], ['line', 82, 60, 88, 76, 4]], eb: [0, 1], kb: [1, 0], kb2: [1, 0] },
    sled_pull: { b: 'S', A: { hip: [58, 66], t: -104, hand: [74, 64], ank: [72, 97], ank2: [46, 96] }, B: { hip: [56, 66], t: -104, hand: [74, 64], ank: [48, 96], ank2: [70, 97] }, cable: [114, 94], props: [['box', 106, 88, 12, 9]], eb: [0, 1], kb: [1, 0], kb2: [1, 0] },
    sandbag_carry: { b: 'S', A: { t: -88, hr: [-4, -6], ank: [70, 96], ank2: [50, 95] }, B: { t: -88, hr: [-4, -6], ank: [50, 95], ank2: [70, 96] }, hold: 'bag', eb: [1, 1], kb: [1, 0], kb2: [1, 0] },
    tire_flip: { b: 'S', A: { hip: [44, 76], t: -32, hand: [70, 88], ank: [56, 97] }, B: { hip: [58, 60], t: -70, hand: [84, 54], ank: [60, 97] }, props: [['box', 68, 86, 46, 11]], eb: [0, 1] },
    battle_ropes: { b: 'S', A: { hip: [54, 68], t: -78, hand: [80, 48], ank: [62, 97] }, B: { hip: [54, 68], t: -78, hand: [80, 66], ank: [62, 97] }, cable: [118, 94], eb: [0, 1] },
    wall_ball: { b: 'S', A: { hip: [46, 80], t: -72, hand: [64, 54] }, B: { hand: [62, 8] }, hold: 'ball', props: [['line', 90, 2, 90, 97, 3]], eb: [1, 1] },
    ball_slam: { b: 'S', A: { hand: [61, 8] }, B: { hip: [46, 76], t: -40, hand: [74, 92] }, hold: 'ball', eb: [0, 1] },
    box_jump: { b: 'S', A: { hip: [48, 80], t: -46, hand: [40, 72], ank: [58, 97] }, B: { hip: [74, 44], t: -88, hand: [80, 60], ank: [74, 79] }, props: [['box', 62, 80, 28, 17]], eb: [0, 1], kb: [1, 0] },
    power_snatch: { b: 'S', A: { hip: [44, 72], t: -35, hand: [66, 86], ank: [58, 97] }, B: { hand: [58, 7] }, hold: 'bb', eb: [-1, 0] },
  });
  D.hip_adduction = V('hip_abduction', {});
  D.dummy_drag = V('sled_pull', {});
  D.hose_drag = V('sled_pull', {});


  /* ---- batch 2 ---- */
  Object.assign(D, {
    cable_fly_low: V('cable_fly', { A: { t: -82, hand: [52, 64] }, B: { t: -82, hand: [82, 40] }, cable: [100, 92], props: [['post', 104, 8]] }),
    db_pullover: { b: 'LY', A: { hand: [22, 66] }, B: { hand: [44, 40] }, hold: 'db', props: ['pad'], eb: [0, -1], kb: [1, -1] },
    diamond_pushup: V('pushup', {}),
    decline_pushup: V('pushup', { A: { hip: [46, 74], t: -18, hand: [74, 97], ank: [18, 78], ft: 75 }, B: { hip: [46, 82], t: -10, hand: [74, 97], ank: [18, 78], ft: 75 }, props: [['box', 4, 80, 22, 17]] }),
    weighted_dip: V('dips', {}),
    pendlay_row: { b: 'BO', A: { t: -4, hand: [74, 88] }, B: { t: -4, hand: [66, 70] }, hold: 'bb', eb: [-1, -1] },
    chest_supported_row: { b: 'S', A: { hip: [50, 76], t: -38, hand: [72, 88], ank: [40, 97] }, B: { hip: [50, 76], t: -38, hand: [62, 72], ank: [40, 97] }, hold: 'db', props: [['line', 50, 84, 78, 62, 6], ['line', 62, 76, 62, 97, 3]], eb: [-1, 0], kb: [1, 1] },
    single_cable_row: V('cable_row', {}),
    weighted_pullup: V('pullup', {}),
    close_pulldown: V('lat_pd', {}),
    superman: { b: 'S', A: { hip: [60, 92], t: 180, hand: [30, 95], ank: [96, 95] }, B: { hip: [60, 92], t: 186, hand: [28, 84], ank: [94, 86] }, eb: [0, 1] },
    kb_press: V('ohp', { hold: 'kb' }),
    pike_pushup: { b: 'S', A: { hip: [56, 56], t: 128, hand: [34, 97], ank: [80, 97] }, B: { hip: [56, 62], t: 115, hand: [34, 97], ank: [80, 97] }, eb: [1, 0] },
    hspu: { b: 'S', A: { hip: [60, 47], t: 90, hand: [62, 97], ank: [60, 6] }, B: { hip: [60, 41], t: 90, hand: [62, 97], ank: [60, 2] }, props: [['line', 52, 2, 52, 97, 3]], eb: [1, 0] },
    band_pull_apart: { b: 'S', A: { t: -88, hand: [84, 38] }, B: { t: -88, hand: [64, 37] }, eb: [-1, 0] },
    db_rdl: V('rdl', { hold: 'db' }),
    single_leg_rdl: { b: 'S', A: {}, B: { hip: [56, 62], t: -6, hand: [80, 84], ank: [58, 97], ank2: [20, 64], ft2: 90 }, hold: 'db', kb: [1, 0], kb2: [0, 1] },
    pistol: { b: 'S', A: { hand: [66, 56] }, B: { hip: [48, 84], t: -60, hand: [84, 62], ank: [58, 97], ank2: [92, 86] }, kb: [1, 0], kb2: [0, -1], eb: [0, 1] },
    split_squat: V('lunge', {}),
    leg_press_calf: V('leg_press', { A: { hip: [40, 82], t: -155, ank: [72, 56], ft: -50, hand: [50, 86] }, B: { hip: [40, 82], t: -155, ank: [74, 55], ft: -80, hand: [50, 86] } }),
    jump_squat: { b: 'S', A: { hip: [46, 80], t: -58, hand: [40, 74] }, B: { hip: [60, 52], hand: [54, 62], ank: [60, 88] }, eb: [-1, 1] },
    broad_jump: { b: 'S', A: { hip: [48, 78], t: -40, hand: [30, 72], ank: [60, 97] }, B: { hip: [82, 62], t: -70, hand: [104, 44], ank: [92, 94] }, eb: [0, 1] },
    zercher: V('front_squat', { A: { hr: [12, 8] }, B: { hip: [46, 80], t: -72, hr: [12, 8] } }),
    overhead_squat: { b: 'S', A: { hr: [0, -26] }, B: { hip: [46, 80], t: -74, hr: [-3, -26] }, hold: 'bb', eb: [0, -1] },
    bb_lunge: { b: 'S', A: { hr: [-5, -1] }, B: { hip: [56, 72], ank: [72, 97], ank2: [36, 96], ft2: 10, hr: [-5, -1] }, hold: 'bbBack', kb: [1, 0], kb2: [0, 1], eb: [-1, 1] },
    incline_db_curl: { b: 'IN', A: { hand: [50, 82] }, B: { hand: [58, 58] }, hold: 'db', props: ['pad', 'seat'], eb: [0, 1], kb: [1, -1] },
    cable_oh_ext: V('oh_ext', { hold: 'grip', cable: [40, 96] }),
    cable_kickback: { b: 'BO', A: { hand: [68, 76] }, B: { hand: [46, 58] }, hold: 'grip', cable: [100, 96], eb: [-1, -1] },
    plate_pinch: V('farmers', { hold: 'db' }),
    dead_hang: { b: 'HANG', A: {}, B: {}, props: [['bar', 38, 84, 7]] },
    v_up: { b: 'S', A: { hip: [60, 91], t: 180, hand: [20, 91], ank: [96, 92] }, B: { hip: [60, 91], t: -128, hand: [76, 58], ank: [80, 58] }, kb: [1, -1], eb: [1, -1] },
    bicycle: V('crunch', {}),
    toes_to_bar: V('hlr', { B: { ank: [72, 12] } }),
    side_bend: { b: 'S', A: { hand: [61, 61] }, B: { t: -78, hand: [62, 64] }, hold: 'db' },
    woodchop: { b: 'S', A: { t: -84, hand: [80, 22] }, B: { t: -72, hand: [58, 80] }, hold: 'grip', cable: [100, 6], props: [['post', 104, 2]], eb: [0, 1] },
    l_sit: { b: 'S', A: { hip: [58, 82], t: -90, hand: [60, 84], ank: [94, 82] }, B: { hip: [58, 81], t: -90, hand: [60, 84], ank: [94, 81] }, props: [['bar', 52, 70, 85], ['line', 54, 85, 54, 97, 2], ['line', 68, 85, 68, 97, 2]], eb: [-1, 0] },
    bird_dog: { b: 'S', A: { hip: [50, 74], t: 0, hand: [76, 97], ank: [32, 96], ft: 180 }, B: { hip: [50, 74], t: 0, hand: [100, 70], hand2: [76, 97], ank: [14, 72], ank2: [32, 96], ft: 180 }, kb: [0, 1], kb2: [0, 1], eb: [0, 1] },
    turkish_getup: { b: 'S', A: { hip: [60, 91], t: 180, hand: [34, 64], ank: [80, 97] }, B: { hand: [60, 8] }, hold: 'kb', kb: [1, -1], eb: [0, -1] },
    kb_snatch: { b: 'S', A: { hip: [44, 72], t: -40, hand: [58, 90], ank: [60, 97] }, B: { hand: [60, 6] }, hold: 'kb', eb: [0, 1] },
    kb_clean: { b: 'S', A: { hip: [44, 72], t: -40, hand: [58, 90], ank: [60, 97] }, B: { hand: [68, 40] }, hold: 'kb', eb: [1, 1] },
    hang_clean: { b: 'S', A: { hip: [52, 64], t: -58, hand: [68, 78] }, B: { hand: [67, 35] }, hold: 'bb', eb: [1, 1] },
    clean_jerk: { b: 'S', A: { hand: [67, 35] }, B: { hip: [58, 66], hand: [58, 8], ank: [76, 97], ank2: [36, 96] }, hold: 'bb', eb: [1, 1], kb: [1, 0], kb2: [0, 1] },
    db_snatch: V('power_snatch', { hold: 'db' }),
    muscle_up: { b: 'S', A: { hip: [60, 94], t: -90, hand: [60, 42], ank: [46, 97], ft: 60 }, B: { hip: [60, 64], t: -90, hand: [64, 44], ank: [52, 94] }, props: [['bar', 38, 84, 42]], eb: [-1, 0], kb: [-1, 1] },
    rope_climb: { b: 'S', A: { hip: [58, 72], t: -88, hand: [66, 34], ank: [66, 92] }, B: { hip: [58, 52], t: -88, hand: [66, 14], ank: [66, 76] }, props: [['line', 66, 0, 66, 97, 2.5]], kb: [1, 0], eb: [0, 1] },
    sprint: V('run', { A: { t: -70, hand: [74, 50], hand2: [48, 68], ank: [80, 86], ank2: [36, 80] }, B: { t: -70, hand: [48, 68], hand2: [74, 50], ank: [36, 80], ank2: [80, 86] } }),
    swim: { b: 'S', A: { hip: [48, 58], t: -2, hand: [98, 56], hand2: [60, 66], ank: [12, 58], ank2: [12, 62], ft: 180 }, B: { hip: [48, 58], t: -2, hand: [60, 66], hand2: [98, 56], ank: [12, 62], ank2: [12, 58], ft: 180 }, props: [['line', 2, 52, 118, 52, 1.5]], eb: [0, 1] },
    rucking: V('walk', { hold: 'bag' }),
    jumping_jacks: { b: 'S', A: { hand: [62, 60] }, B: { hip: [60, 58], hand: [60, 8], ank: [60, 94] }, eb: [0, 1] },
    suitcase_carry: V('farmers', { hold: 'kb' }),
    overhead_carry: { b: 'S', A: { t: -88, hand: [60, 8], ank: [70, 96], ank2: [50, 95] }, B: { t: -88, hand: [60, 8], ank: [50, 95], ank2: [70, 96] }, hold: 'kb', eb: [0, -1], kb: [1, 0], kb2: [1, 0] },
    sledgehammer: { b: 'S', A: { hip: [58, 62], t: -86, hand: [44, 18] }, B: { hip: [54, 66], t: -58, hand: [88, 84] }, hold: 'kb', props: [['box', 80, 86, 36, 11]], eb: [0, 1] },
  });

  /* ---- what each needs and a cue ---- */
  const I = {
    bench: ['Barbell, flat bench', 'Lower the bar to mid-chest, press back up.'],
    incline_bench: ['Barbell, incline bench', 'Bench at 30–45°, lower to upper chest.'],
    db_bench: ['Dumbbells, flat bench', 'Lower the dumbbells beside your chest, press up.'],
    incline_db: ['Dumbbells, incline bench', 'Bench at 30–45°, press up over your upper chest.'],
    cable_fly: ['Cable machine', 'Arms slightly bent, bring the handles together in front.'],
    pec_deck: ['Pec deck machine', 'Squeeze the pads together in front of your chest.'],
    pushup: ['Bodyweight', 'Body straight, chest to the floor, push up.'],
    dips: ['Parallel bars', 'Lower until elbows are about 90°, push back up.'],
    deadlift: ['Barbell', 'Flat back, push the floor away, stand tall.'],
    rdl: ['Barbell', 'Soft knees, push your hips back, bar down your thighs.'],
    row: ['Barbell', 'Hinge forward, pull the bar to your belly.'],
    pullup: ['Pull-up bar', 'Overhand grip, pull your chin over the bar.'],
    chinup: ['Pull-up bar', 'Palms facing you, pull your chin over the bar.'],
    lat_pd: ['Cable pulldown machine', 'Pull the bar down to your upper chest.'],
    cable_row: ['Seated cable row', 'Sit tall, pull the handle to your stomach.'],
    db_row: ['Dumbbell, bench', 'One hand on the bench, row the dumbbell to your hip.'],
    tbar: ['T-bar or landmine', 'Hinge forward, pull the handle to your chest.'],
    facepull: ['Cable machine, rope', 'Pull the rope towards your face, elbows high.'],
    back_ext: ['Back extension bench', 'Hinge down at the hips, raise to a straight line.'],
    ohp: ['Barbell', 'Press from your shoulders to straight overhead.'],
    db_shoulder: ['Dumbbells, upright bench', 'Press the dumbbells from ear height to overhead.'],
    arnold: ['Dumbbells, upright bench', 'Start palms facing you, rotate as you press up.'],
    lat_raise: ['Dumbbells', 'Raise your arms out to the sides to shoulder height.'],
    rear_delt: ['Dumbbells', 'Bent over, raise your arms out to the sides.'],
    shrug: ['Barbell or dumbbells', 'Lift your shoulders straight up to your ears.'],
    upright: ['Barbell', 'Pull the bar up your body to chest height, elbows high.'],
    squat: ['Barbell, squat rack', 'Bar on your upper back, sit down and back, stand up.'],
    front_squat: ['Barbell, squat rack', 'Bar on the front of your shoulders, squat upright.'],
    goblet: ['Kettlebell or dumbbell', 'Hold the weight at your chest, squat between your knees.'],
    hack: ['Hack squat machine', 'Back on the pad, squat down and drive up.'],
    leg_press: ['Leg press machine', 'Lower the sled with control, press it away.'],
    lunge: ['Dumbbells', 'Long step forward, drop your back knee, step through.'],
    bss: ['Dumbbells, bench', 'Back foot on the bench, squat on your front leg.'],
    step_up: ['Box or bench, dumbbells', 'Step up onto the box, stand tall, step down.'],
    leg_ext: ['Leg extension machine', 'Straighten your legs against the pad.'],
    leg_curl: ['Leg curl machine', 'Curl your heels towards your backside.'],
    hip_thrust: ['Barbell, bench', 'Shoulders on the bench, drive your hips up.'],
    calf: ['Dumbbells or machine', 'Rise up onto your toes, lower slowly.'],
    curl: ['Barbell', 'Elbows at your sides, curl the bar to your shoulders.'],
    db_curl: ['Dumbbells', 'Elbows at your sides, curl up, palms facing up.'],
    hammer: ['Dumbbells', 'Palms facing each other, curl up.'],
    preacher: ['EZ bar, preacher bench', 'Arms on the pad, curl up, lower all the way.'],
    tri_pd: ['Cable machine', 'Elbows fixed at your sides, push down to straight.'],
    skull: ['EZ bar or barbell, bench', 'Lower the bar to your forehead, extend back up.'],
    cgbp: ['Barbell, flat bench', 'Hands shoulder-width, elbows tucked, press up.'],
    oh_ext: ['Dumbbell', 'Lower the weight behind your head, extend up.'],
    plank: ['Bodyweight', 'On your forearms, body in a straight line. Hold.'],
    side_plank: ['Bodyweight', 'On one forearm, hips up, body straight. Hold.'],
    hlr: ['Pull-up bar', 'Hang, raise your legs to hip height or higher.'],
    crunch: ['Bodyweight, mat', 'Knees bent, curl your shoulders off the floor.'],
    cable_crunch: ['Cable machine, rope', 'Kneel, crunch down by curling your spine.'],
    russian: ['Bodyweight or plate', 'Lean back, rotate side to side.'],
    ab_wheel: ['Ab wheel', 'From your knees, roll out with a flat back, roll in.'],
    run: ['Treadmill or outdoors', 'Log distance and time.'],
    cycle: ['Bike', 'Log distance and time.'],
    row_erg: ['Rowing machine', 'Legs, then body, then arms; reverse on the way back.'],
    walk: ['Treadmill or outdoors', 'Log distance and time.'],
    elliptical: ['Cross trainer', 'Log distance and time.'],
    skip: ['Skipping rope', 'Small hops on your toes, turn the rope from the wrists.'],
    kb_swing: ['Kettlebell', 'Hinge back, snap the hips forward to swing to chest height.'],
    clean: ['Barbell', 'Pull from the floor, catch the bar on the front of your shoulders.'],
    thruster: ['Barbell', 'Front squat, then drive straight into an overhead press.'],
    burpee: ['Bodyweight', 'Squat, kick back to a push-up, jump up.'],
    farmers: ["Kettlebells or dumbbells", 'Heavy weight in each hand, walk tall.'],
  };


  Object.assign(I, {
    decline_bench: ['Barbell, decline bench', 'Feet locked in, lower the bar to your lower chest, press up.'],
    smith_bench: ['Smith machine, flat bench', 'Unrack by twisting the bar, lower to mid-chest, press up.'],
    machine_press: ['Chest press machine', 'Handles at chest height, press forward until your arms are straight.'],
    machine_incline: ['Incline chest press machine', 'Seat set so the handles start at upper-chest height. Press up and forward, control it back.'],
    machine_fly: ['Chest fly machine (pec fly)', 'Elbows soft and level with your shoulders. Bring the handles together in a wide arc, squeeze, open slowly.'],
    machine_curl: ['Bicep curl machine', 'Upper arms flat on the pad, elbows lined up with the pivot. Curl up, lower all the way under control.'],
    wide_bench: ["Barbell", "A wider grip reduces triceps involvement."],
    paused_bench: ["Barbell", "Stay tight during the pause instead of letting the bar sink."],
    floor_press: ["Barbell", "Elbows touching the floor provides a natural stopping point."],
    spoto_press: ["Barbell", "Keep your shoulder blades retracted and pinned to the bench."],
    cable_press: ["Cable", "Press both handles evenly to avoid twisting your torso."],
    incline_db_fly: ["Dumbbell", "Keep a fixed slight bend in your elbows throughout."],
    decline_db_fly: ["Dumbbell", "Do not fully lock out the elbows."],
    svend: ["Weight plate", "The harder you squeeze the plates, the more chest activation you get."],
    smith_decline: ["Smith machine", "Line the bench up before you load it. The bar only moves in one plane, so if the bench is a few centimetres out the bar will meet your throat or your stomach instead of your lower chest."],
    sa_db_bench: ["Dumbbell", "Squeeze the glutes and keep the shoulder blades pinned to the bench to resist rotation."],
    db_floor_press: ["Dumbbell", "The floor limits shoulder strain at the bottom."],
    paused_incline: ["Barbell", "Keep your wrists stacked over your elbows during the pause."],
    wide_pushup: ["Bodyweight", "Keep your elbows at roughly 45 degrees from your torso."],
    deficit_pushup: ["Bodyweight", "Avoid letting your hips sag during the deep stretch."],
    straight_bar_dip: ["Pull-up bar", "Lean the chest forward over the bar as you lower; the bar is in front of you, so staying upright tips you backwards."],
    smith_incline: ["Smith machine", "Position the bench so the bar lands on the upper chest, not the throat."],
    wide_pullup: ["Pull-up bar", "Initiate each rep by depressing your shoulder blades before bending the arms."],
    neutral_pullup: ["Pull-up bar", "Initiate each rep by pulling your shoulder blades down and back."],
    assisted_pullup: ["Assisted pullup machine", "Pull your shoulder blades down before bending your arms."],
    vbar_pulldown: ["Lat pulldown machine", "The neutral grip is easier on the shoulders than pronated or supinated grips."],
    rev_pulldown: ["Cable", "Keep your chest up and avoid leaning back excessively."],
    one_arm_pulldown: ["Cable", "Lean slightly away from the cable to increase lat stretch at the top."],
    wide_cable_row: ["Cable", "Keep your torso upright and avoid rocking back and forth."],
    cable_bent_row: ["Cable", "Hold the hinge position steady instead of standing up as you pull."],
    db_bent_row: ["Dumbbell", "The torso angle stays fixed throughout — no rocking up to help the dumbbells."],
    rev_grip_row: ["Barbell", "Keep your back flat and your core braced throughout."],
    smith_row: ["Smith machine", "Hold your hip hinge steady rather than rising as you fatigue."],
    cs_smith_row: ["Smith machine", "Keep your chest on the pad for every repetition. The moment you push off it to move the weight you have turned this back into a bent-over row and given up the reason for the setup."],
    seal_row: ["Barbell", "Keep your chest glued to the bench to prevent cheating."],
    renegade_row: ["Dumbbell", "Use hexagonal dumbbells so they do not roll, and start light."],
    bb_pullover: ["Barbell", "Keep a slight bend in the elbows."],
    deficit_dl: ["Barbell", "Keep your back flat; the extra depth makes rounding more likely."],
    pause_dl: ["Barbell", "The pause removes momentum and builds strength and control from the knees to lockout."],
    db_deadlift: ["Dumbbell", "Brace your core before each rep to keep your spine stable."],
    back_ext_machine: ["Back extension machine", "Set the pad across your upper back just below the shoulder blades — too high and it presses on your neck, too low and you lose range of motion."],
    smith_shrug: ["Smith machine", "Keep your arms straight so the traps, not the biceps, do the work."],
    shrug_machine: ["Shrug machine", "Shrug straight up. Rolling the shoulders adds travel but no extra trap work, and it takes the shoulder joint through a loaded circle for nothing."],
    kneeling_cable_row: ["Cable", "Stay tall — no leaning back to finish the rep."],
    seated_bb_press: ["Barbell", "Keep the ribs down and glutes tight; do not lean back into a bench press."],
    btn_press: ["Barbell", "Lower the bar only as far as your shoulders allow comfortably."],
    smith_ohp: ["Smith machine", "Stand directly under the bar path before unracking."],
    sa_landmine_press: ["Barbell", "Engage your core to prevent the torso from rotating toward the working arm."],
    db_push_press: ["Dumbbell", "Use a shallow dip — this is not a full squat."],
    bb_front_raise: ["Barbell", "Use a light weight to avoid swinging the bar up."],
    cable_front_raise: ["Cable", "Avoid swinging or using momentum to lift the handle."],
    db_upright: ["Dumbbell", "Keep the dumbbells close to your body throughout."],
    cable_upright: ["Cable", "Keep elbows higher than your wrists."],
    seated_lat_raise: ["Dumbbell", "Use a light weight to keep the raise strict."],
    lying_lat_raise: ["Dumbbell", "Keep your torso still — only the working arm should move."],
    lat_raise_machine: ["Plate loaded lateral raise machine", "Set the seat first. If the pivot sits below your shoulder the pads drive your arm across your body instead of out to the side, and the side deltoid stops being the muscle doing the work."],
    db_rev_fly: ["Dumbbell", "Use a light weight so the rear delts do the work, not momentum."],
    cable_rev_fly: ["Cable", "Keep the elbows soft and fixed; bending and straightening them turns the fly into a row."],
    ext_rotation: ["Cable", "Use a light weight to keep the rotation strict and controlled."],
    bb_rear_row: ["Barbell", "Pull with the elbows, not the hands — think of driving them up and out."],
    sa_machine_shoulder: ["Shoulder press machine", "Start with the weaker arm and let it set the weight and repetitions for both sides."],
    curl_press: ["Dumbbell", "Brace the abdominals and keep the ribs down so the press does not turn into a back bend."],
    db_preacher: ["Dumbbell", "Stop just short of full extension at the bottom to keep tension on the biceps and protect the elbows."],
    bb_preacher: ["Barbell", "Maintain constant tension on the biceps throughout the entire range of motion."],
    machine_preacher: ["Preacher curl machine", "Do not let the elbows lift off the pad at the top."],
    spider_curl: ["Dumbbell", "Keep your chest glued to the pad for the whole set."],
    drag_curl: ["Barbell", "Use significantly less weight than a standard curl — the altered mechanics make it much harder."],
    zottman: ["Dumbbell", "Use less weight than for a standard dumbbell curl; the palms-down lowering phase is usually the limiting part."],
    cross_hammer: ["Dumbbell", "Keep your elbow pinned at your side throughout the curl."],
    cable_hammer: ["Cable", "Keep your elbows stationary throughout the movement."],
    incline_hammer: ["Dumbbell", "The incline provides a greater stretch."],
    seated_db_curl: ["Dumbbell", "Keep your elbows pinned at your sides throughout."],
    close_bb_curl: ["Barbell", "Keep the elbows pinned to the sides — do not let them drift forward."],
    preacher_hammer: ["Dumbbell", "Keep your upper arms flat against the pad."],
    db_skull: ["Dumbbell", "Keep elbows pointing toward the ceiling."],
    bb_oh_ext: ["Barbell", "Keep your elbows tucked in and pointing forward to maximize triceps engagement and protect your shoulders."],
    sa_oh_ext: ["Dumbbell", "Only the forearm moves — the upper arm stays glued in place."],
    vbar_pushdown: ["Cable", "Keep the elbows pinned to the sides the entire set."],
    sa_pushdown: ["Cable", "Keep your elbow pinned to your side throughout."],
    close_db_bench: ["Dumbbell", "Press the dumbbells together throughout the movement."],
    tri_machine: ["Tricep extension machine", "Set the seat height so your upper arms lie flat on the pad and your elbows line up with the machine's pivot — that alignment is what keeps the work on the triceps."],
    dip_machine: ["Dip machine", "Keep the elbows close to your sides so the work stays on the triceps."],
    assisted_dip: ["Dip machine", "Keep your elbows tracking back rather than flaring out wide."],
    bench_dip: ["Bodyweight", "Keep your hips close to the bench as you lower."],
    bb_wrist_curl: ["Barbell", "Move only at the wrist — keep the forearms still."],
    db_split_squat: ["Dumbbell", "Keep most of your weight on your front leg."],
    smith_split_squat: ["Smith machine", "Set the stride length first, unloaded. Once the bar is on your back the fixed path will not let you shuffle forward to fix a stance that is too short."],
    smith_bss: ["Smith machine", "The Smith machine guides the bar path."],
    bb_bss: ["Barbell", "Keep most of the weight on the front leg; the back foot is only there for balance."],
    db_lunge: ["Dumbbell", "Keep your torso upright."],
    pause_squat: ["Barbell", "Stay braced and tight during the pause rather than relaxing."],
    heel_elev_squat: ["Barbell", "The elevated heels allow a more upright torso and greater knee travel."],
    smith_front_squat: ["Smith machine", "High elbows are the whole exercise. As soon as they drop, the bar rolls off your shoulders onto your hands and the rack position collapses."],
    smith_rdl: ["Smith machine", "The bar is locked to a straight path — use that to groove the hinge pattern."],
    smith_hip_thrust: ["Smith machine", "Line the bench up before you load the bar. The bar can only move straight up and down, so if the bench is out of place the bar lands on your stomach or your thighs and there is no adjusting mid-set."],
    db_hip_thrust: ["Dumbbell", "Keep your chin tucked towards your chest to maintain a neutral spine throughout the movement."],
    glute_drive: ["Hip thrust machine", "Get the pad on the hip crease. Sitting it up on the stomach is the only genuinely uncomfortable thing this machine does, and it is fixed by moving the pad, not by adding padding."],
    bb_glute_bridge: ["Barbell", "Drive through your heels rather than your toes."],
    cable_pull_through: ["Cable", "Think hips back and hips through; the arms only hold the rope."],
    sl_leg_press: ["Leg press", "Keep your foot flat and centered on the platform."],
    close_leg_press: ["Leg press", "Use only as narrow a stance as lets the knees track comfortably over the toes."],
    wide_leg_press: ["Leg press", "Use a width and toe angle that your hips can control; wider is not automatically better."],
    high_leg_press: ["Leg press", "Keep the pelvis heavy against the pad; a high foot position does not justify rounding the lower back at the bottom."],
    horiz_leg_press: ["Leg press", "Do not let your lower back lift off the seat."],
    sl_leg_ext: ["Leg extension", "Squeeze the quadriceps hard at the top of the movement."],
    sl_leg_curl: ["Leg curl", "Keep your hips pressed into the bench throughout the curl."],
    calf_machine: ["Standing calf raise machine", "Keep your knees straight but not locked throughout the movement."],
    smith_calf: ["Smith machine", "Avoid bouncing out of the bottom stretch position."],
    donkey_calf: ["Donkey calf raise machine", "The forward hinge is the exercise. Standing up straight turns this into an ordinary standing calf raise and gives away the extra stretch you came for."],
    db_calf: ["Dumbbell", "Avoid bouncing out of the bottom stretch position."],
    hack_calf: ["Hack squat", "Rise as high onto the balls of your feet as possible."],
    sissy_squat: ["Bodyweight", "Hold on to a wall or a sturdy post with one hand at first to keep your balance."],
    reverse_nordic: ["Bodyweight", "Keep your hips extended throughout — don't let them fold."],
    cossack: ["Bodyweight", "Keep the working heel planted -- do not roll onto the toes."],
    db_goblet_alt: ["Dumbbell", "Track the knees over the toes — do not let them cave in."],
    captains_knee: ["Bodyweight", "Avoid swinging the legs for momentum."],
    hanging_knee: ["Pull-up bar", "Avoid swinging — initiate the movement from your core."],
    machine_crunch: ["Ab crunch machine", "Initiate the movement with your abs, not your arms."],
    decline_crunch: ["Bodyweight", "Curl your spine up rather than pulling on your neck."],
    reverse_crunch: ["Bodyweight", "Curl your pelvis rather than swinging your legs for momentum."],
    dragon_flag: ["Bodyweight", "Keep your body rigid from shoulders to toes and move only at the shoulders."],
    bb_rollout: ["Barbell", "Start with small plates for a limited range; graduate to 45s for full rollouts."],
    sit_up: ["Bodyweight", "Avoid pulling on your neck when your hands are behind your head."],
    flutter_kicks: ["Bodyweight", "Press your lower back into the floor for the whole set."],
    copenhagen: ["Flat bench", "Start with the top knee on the bench and a short lever; move the foot of the top leg onto the bench only when the hold feels easy."],
    treadmill_run: ["Treadmill", "Clip the safety key to your waistband — it is the only thing that stops the belt if you lose your footing."],
    incline_walk: ["Treadmill", "Pick a speed you can still walk at. As soon as you need a flight phase to keep up, drop the speed or the incline — it is a walk, not a run."],
    exercise_bike: ["Stationary bike", "Set the saddle before you start: too low grinds the knees, too high rocks your hips side to side at the bottom of every stroke."],
    db_fly: ['Dumbbells, flat bench', 'Slight bend in the elbows, open your arms wide, hug them back together.'],
    sumo_deadlift: ['Barbell', 'Wide stance, hands inside your knees, push the floor apart and stand up.'],
    trap_bar: ['Trap (hex) bar', 'Stand inside the bar, flat back, drive through the floor to stand tall.'],
    rack_pull: ['Barbell, rack or blocks', 'Bar starts at knee height. Lock out with hips and back, lower with control.'],
    stiff_leg: ['Barbell', 'Legs nearly straight, hinge at the hips and lower the bar down your legs.'],
    straight_arm_pd: ['Cable machine', 'Arms straight, sweep the bar from overhead down to your thighs.'],
    inverted_row: ['Smith machine bar or rings', 'Hang under the bar, body straight, pull your chest to it.'],
    good_morning: ['Barbell', 'Bar on your back, soft knees, push your hips back until your torso is near flat.'],
    machine_row: ['Row machine', 'Chest on the pad, pull the handles back, squeeze your shoulder blades.'],
    machine_shoulder: ['Shoulder press machine', 'Press the handles from shoulder height to overhead.'],
    front_raise: ['Dumbbells or plate', 'Raise the weight in front of you to shoulder height, lower slowly.'],
    cable_lat_raise: ['Cable machine', 'Cable from low, raise your arm out to the side to shoulder height.'],
    reverse_pec_deck: ['Pec deck machine', 'Face the pad, sweep your arms back to work the rear shoulders.'],
    db_shrug: ['Dumbbells', 'Lift your shoulders straight up to your ears and pause.'],
    push_press: ['Barbell', 'Small dip at the knees, drive up and press the bar overhead.'],
    landmine_press: ['Barbell in a landmine', 'Press the end of the bar up and forward from your shoulder.'],
    smith_squat: ['Smith machine', 'Feet a little forward, squat down and drive up.'],
    box_squat: ['Barbell, box', 'Sit back onto the box, pause, then drive up.'],
    seated_leg_curl: ['Seated leg curl machine', 'Curl the pad down and back under the seat.'],
    hip_abduction: ['Hip abduction machine', 'Push your knees out against the pads, return slowly.'],
    hip_adduction: ['Hip adduction machine', 'Squeeze your knees together against the pads.'],
    glute_bridge: ['Bodyweight or barbell', 'Lying on your back, knees bent, drive your hips up.'],
    wall_sit: ['Wall', 'Back flat on the wall, thighs level with the floor. Hold.'],
    reverse_lunge: ['Dumbbells', 'Step back, drop your back knee, push back up through the front foot.'],
    seated_calf: ['Seated calf raise machine', 'Pad on your knees, raise your heels as high as you can.'],
    nordic: ['Partner or anchored ankles', 'Kneel, ankles held, lower your body forward as slowly as you can.'],
    ez_curl: ['EZ bar', 'Elbows at your sides, curl the bar up on the angled grips.'],
    cable_curl: ['Cable machine', 'Cable from low, curl the bar to your shoulders.'],
    concentration: ['Dumbbell, bench', 'Elbow against your inner thigh, curl up slowly.'],
    rope_pushdown: ['Cable machine, rope', 'Elbows fixed, push down and spread the rope at the bottom.'],
    db_kickback: ['Dumbbell', 'Bent over, upper arm still, straighten your arm back.'],
    reverse_curl: ['Barbell or EZ bar', 'Palms down, curl up. Works the forearms and grip.'],
    wrist_curl: ['Dumbbell, bench', 'Forearm on your thigh, curl the weight up with your wrist only.'],
    dead_bug: ['Bodyweight, mat', 'On your back, lower opposite arm and leg, keep your back flat.'],
    pallof: ['Cable machine', 'Stand side-on to the cable, press the handle out and resist the twist.'],
    mountain_climber: ['Bodyweight', 'Plank position, drive your knees to your chest one at a time.'],
    leg_raise: ['Bodyweight, mat', 'Lying flat, raise straight legs to vertical, lower slowly.'],
    hollow: ['Bodyweight, mat', 'Lower back pressed down, arms and legs off the floor. Hold.'],
    stair: ['Stair climber or stairs', 'Steady pace, upright posture. Log the time.'],
    air_bike: ['Air bike (Assault bike)', 'Push and pull the handles as you pedal. Log distance and time.'],
    ski_erg: ['Ski erg', 'Pull the handles down by hinging at the hips. Log distance and time.'],
    sled_push: ['Sled', 'Arms locked, body low, drive with short powerful steps. Log weight and lengths as reps.'],
    sled_pull: ['Sled, rope or harness', 'Walk backwards with control, pulling the sled. Log weight and lengths as reps.'],
    sandbag_carry: ['Sandbag', 'Sandbag on your shoulder, walk tall. Swap shoulders each length.'],
    dummy_drag: ['Rescue dummy or heavy bag', 'Grip under the arms, walk backwards keeping your back straight.'],
    hose_drag: ['Hose or rope with weight', 'Hose over your shoulder, drive forward or pull it hand over hand.'],
    tire_flip: ['Large tyre', 'Squat low, chest to the tyre, drive up and push it over.'],
    battle_ropes: ['Battle ropes', 'Half squat, make fast alternating waves with the ropes.'],
    wall_ball: ['Medicine ball, wall target', 'Squat with the ball at your chest, drive up and throw it to the target.'],
    ball_slam: ['Slam ball', 'Ball overhead, slam it into the floor as hard as you can.'],
    box_jump: ['Plyo box', 'Swing your arms, jump onto the box and land softly. Step down.'],
    power_snatch: ['Barbell', 'Wide grip, pull from the floor and punch the bar overhead in one move.'],
  });
  I.leg_curl = ['Lying leg curl machine', 'Curl your heels towards your backside.'];


  Object.assign(I, {
    cable_fly_low: ['Cable machine', 'Cables from low, sweep your hands up and together at chest height.'],
    db_pullover: ['Dumbbell, flat bench', 'Arms nearly straight, lower the dumbbell back behind your head, pull it over.'],
    diamond_pushup: ['Bodyweight', 'Hands together under your chest, elbows tucked, push up.'],
    decline_pushup: ['Bodyweight, bench or box', 'Feet up on the box, body straight, chest to the floor.'],
    weighted_dip: ['Dip bars, belt or vest', 'Add weight with a belt, lower to 90° at the elbows, push up.'],
    pendlay_row: ['Barbell', 'Back flat to the floor, row the bar to your stomach from a dead stop each rep.'],
    chest_supported_row: ['Dumbbells, incline bench', 'Chest on the bench, row the dumbbells to your hips.'],
    single_cable_row: ['Cable machine, single handle', 'One arm at a time, pull to your hip without twisting.'],
    weighted_pullup: ['Pull-up bar, belt or vest', 'Add weight with a belt, pull your chin over the bar.'],
    close_pulldown: ['Cable pulldown, V-handle', 'Close grip, pull the handle to your upper chest.'],
    superman: ['Bodyweight, mat', 'Face down, lift your arms and legs off the floor and squeeze.'],
    kb_press: ['Kettlebell', 'Kettlebell resting on your forearm, press it overhead.'],
    pike_pushup: ['Bodyweight', 'Hips high, lower the top of your head towards the floor, push back up.'],
    hspu: ['Wall', 'Kick up into a handstand against the wall, lower your head down, press up.'],
    band_pull_apart: ['Resistance band', 'Arms straight in front, pull the band apart to your chest.'],
    db_rdl: ['Dumbbells', 'Soft knees, push your hips back, dumbbells down your thighs.'],
    single_leg_rdl: ['Dumbbell or kettlebell', 'Balance on one leg, hinge forward as the other leg goes back.'],
    pistol: ['Bodyweight', 'Squat down on one leg with the other straight out in front.'],
    split_squat: ['Dumbbells', 'Feet split, front and back stay planted, drop your back knee.'],
    leg_press_calf: ['Leg press machine', 'Balls of your feet on the sled edge, push through your toes.'],
    jump_squat: ['Bodyweight', 'Squat down, then jump as high as you can. Land softly.'],
    broad_jump: ['Bodyweight', 'Swing your arms back, jump forward as far as you can, stick the landing.'],
    zercher: ['Barbell', 'Bar held in the crook of your elbows, squat upright.'],
    overhead_squat: ['Barbell', 'Wide grip, bar locked out overhead, squat down keeping it over your feet.'],
    bb_lunge: ['Barbell', 'Bar on your back, step forward, drop your back knee, step back.'],
    incline_db_curl: ['Dumbbells, incline bench', 'Lean back, arms hanging behind you, curl up.'],
    cable_oh_ext: ['Cable machine, rope', 'Facing away, rope behind your head, extend your arms forward and up.'],
    cable_kickback: ['Cable machine', 'Bent over, upper arm still, straighten your arm back.'],
    plate_pinch: ['Weight plates', 'Pinch two smooth plates together with your fingers and hold.'],
    dead_hang: ['Pull-up bar', 'Hang with straight arms for as long as you can. Great for grip.'],
    v_up: ['Bodyweight, mat', 'Lying flat, lift your arms and legs to meet in the middle.'],
    bicycle: ['Bodyweight, mat', 'Elbow to the opposite knee, alternate in a pedalling motion.'],
    toes_to_bar: ['Pull-up bar', 'Hang, swing your toes up to touch the bar.'],
    side_bend: ['Dumbbell', 'Weight in one hand, bend sideways and come back up.'],
    woodchop: ['Cable machine', 'Rotate and pull the cable diagonally from high to low across your body.'],
    l_sit: ['Parallettes or dip bars', 'Arms straight, lift your legs out in front to an L. Hold.'],
    bird_dog: ['Bodyweight, mat', 'On all fours, reach one arm forward and the opposite leg back.'],
    turkish_getup: ['Kettlebell', 'Bell overhead, get from lying to standing and back down, arm locked.'],
    kb_snatch: ['Kettlebell', 'Swing and punch the bell straight up to overhead in one move.'],
    kb_clean: ['Kettlebell', 'Swing and catch the bell softly at your shoulder.'],
    hang_clean: ['Barbell', 'Start with the bar at your thighs, jump and catch it on your shoulders.'],
    clean_jerk: ['Barbell', 'Clean to your shoulders, then drive it overhead with a split of your feet.'],
    db_snatch: ['Dumbbell', 'One arm, pull from the floor straight to overhead.'],
    muscle_up: ['Pull-up bar or rings', 'Explosive pull, turn over the bar and press to straight arms.'],
    rope_climb: ['Climbing rope', 'Pull with your arms, lock the rope between your feet, stand up.'],
    sprint: ['Track, field or treadmill', 'All-out effort over a short distance. Log distance and time.'],
    swim: ['Pool', 'Log distance and time.'],
    rucking: ['Weighted backpack or vest', 'Brisk walk carrying weight. Log distance and time.'],
    jumping_jacks: ['Bodyweight', 'Jump your feet out as your arms go overhead, then back.'],
    suitcase_carry: ['Kettlebell or dumbbell', 'Heavy weight in one hand only, walk tall without leaning.'],
    overhead_carry: ['Kettlebell or dumbbell', 'Weight locked out overhead, walk with your ribs down.'],
    sledgehammer: ['Sledgehammer, tyre', 'Feet wide, swing overhead and strike the tyre. Swap hands each set.'],
  });

  /* ---- pose maths ---- */
  function lerp(a, b, k) {
    const o = {};
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const x = a[key] ?? b[key], y = b[key] ?? a[key];
      o[key] = Array.isArray(x) ? [x[0] + (y[0] - x[0]) * k, x[1] + (y[1] - x[1]) * k] : typeof x === 'number' ? x + (y - x) * k : x;
    }
    return o;
  }
  function solve(p, e) {
    const td = dir(p.t), lift = p.lift || 0;
    const sh = [p.hip[0] + td[0] * T, p.hip[1] + td[1] * T - lift];
    const head = add(sh, td, NK);
    const hand = p.hr ? [sh[0] + p.hr[0], sh[1] + p.hr[1]] : p.hand;
    const hand2 = p.hand2 || (p.hr2 ? [sh[0] + p.hr2[0], sh[1] + p.hr2[1]] : hand);
    const arm = ik(sh, hand, UA, FA, e.eb || [0, 1]), arm2 = ik(sh, hand2, UA, FA, e.eb2 || e.eb || [0, 1]);
    const leg = ik(p.hip, p.ank, TH, SH, e.kb || [1, 0]), leg2 = ik(p.hip, p.ank2 || p.ank, TH, SH, e.kb2 || e.kb || [1, 0]);
    const foot = add(leg[1], dir(p.ft ?? 0), FT), foot2 = add(leg2[1], dir(p.ft2 ?? p.ft ?? 0), FT);
    return { td, sh, head, hip: p.hip, arm, arm2, leg, leg2, foot, foot2 };
  }
  const f1 = n => Math.round(n * 10) / 10;
  let BB = null; // bounding box of what's drawn, for cropping thumbnails
  const track = (x, y, r = 0) => { if (!BB) return; BB[0] = Math.min(BB[0], x - r); BB[1] = Math.min(BB[1], y - r); BB[2] = Math.max(BB[2], x + r); BB[3] = Math.max(BB[3], y + r); };
  const L = (a, b, c, extra = '') => (track(a[0], a[1], 3), track(b[0], b[1], 3), `<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" class="${c}"${extra}/>`);
  const C = (p, r, c) => (track(p[0], p[1], r + 1), `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${r}" class="${c}"/>`);
  /* tapered limb: a capsule from a (radius ra) to b (radius rb) */
  const CAP = (a, b, ra, rb, c) => {
    track(a[0], a[1], ra + 1); track(b[0], b[1], rb + 1);
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1e-3, nx = -dy / l, ny = dx / l;
    const P = (q, r, k) => `${f1(q[0] + nx * r * k)} ${f1(q[1] + ny * r * k)}`;
    return `<path d="M${P(a, ra, 1)}L${P(b, rb, 1)}A${rb} ${rb} 0 0 0 ${P(b, rb, -1)}L${P(a, ra, -1)}A${ra} ${ra} 0 0 0 ${P(a, ra, 1)}Z" class="${c}"/>`;
  };
  const plate = p => C(p, 9.4, 'fg-plate') + C(p, 6, 'fg-ring') + C(p, 2.1, 'fg-hub');
  const hex = (p, r, c) => (track(p[0], p[1], r + 1), `<path d="${[0, 1, 2, 3, 4, 5].map(i => { const a = Math.PI / 3 * i + Math.PI / 6; return (i ? 'L' : 'M') + f1(p[0] + Math.cos(a) * r) + ' ' + f1(p[1] + Math.sin(a) * r); }).join('')}Z" class="${c}"/>`);
  const kbell = h => `<path d="M${f1(h[0] - 3.4)} ${f1(h[1] + 3)}c0-4.6 6.8-4.6 6.8 0" class="fg-kbh"/>` + C([h[0], h[1] + 7.6], 5.4, 'fg-eq') + `<rect x="${f1(h[0] - 3.6)}" y="${f1(h[1] + 11.8)}" width="7.2" height="1.6" rx=".8" class="fg-eqd"/>`;

  function props(e, s) {
    let g = '';
    for (const pr of e.props || []) {
      if (pr === 'pad') {
        const n = [s.td[1], -s.td[0]], a = add(add(s.hip, n, 5), s.td, -6), b = add(add(s.sh, n, 5), s.td, 5);
        const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        g += (m[1] < G - 3 ? L(m, [m[0], G], 'fg-post') + L([m[0] - 6, G], [m[0] + 6, G], 'fg-post') : '') + L(a, b, 'fg-pad');
      } else if (pr === 'seat') {
        const k = s.leg[0], dk = [(k[0] - s.hip[0]) / TH, (k[1] - s.hip[1]) / TH], n = [-dk[1], dk[0]];
        const a = add(add(s.hip, n, 5), dk, -6), b = add(add(k, n, 5), dk, -3), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        g += (m[1] < G - 3 ? L(m, [m[0], G], 'fg-post') + L([m[0] - 6, G], [m[0] + 6, G], 'fg-post') : '') + L(a, b, 'fg-pad');
      } else if (pr === 'bike') {
        g += C([30, 84], 12, 'fg-wheel') + C([94, 84], 12, 'fg-wheel') + C([60, 84], 9, 'fg-cable') +
          L([30, 84], [60, 84], 'fg-post') + L([60, 84], [46, 60], 'fg-post') + L([46, 60], [82, 54], 'fg-post') + L([82, 54], [94, 84], 'fg-post') + L([42, 60], [52, 60], 'fg-pad');
      } else if (pr[0] === 'bar') g += L([pr[1], pr[3]], [pr[2], pr[3]], 'fg-bar');
      else if (pr[0] === 'box') track(pr[1], pr[2]), track(pr[1] + pr[3], pr[2] + pr[4]), g += `<rect x="${pr[1]}" y="${pr[2]}" width="${pr[3]}" height="${pr[4]}" rx="2" class="fg-box"/>`;
      else if (pr[0] === 'line') g += L([pr[1], pr[2]], [pr[3], pr[4]], 'fg-post', ` style="stroke-width:${pr[5]}"`);
      else if (pr[0] === 'post') g += L([pr[1], pr[2]], [pr[1], G], 'fg-post') + L([pr[1] - 5, G], [pr[1] + 5, G], 'fg-post');
    }
    return g;
  }
  function hold(e, s) {
    const h = s.arm[1], h2 = s.arm2[1];
    switch (e.hold) {
      case 'bb': return plate(h);
      case 'bbBack': return '';
      case 'bbFront': return plate(add(s.sh, [7, -3]));
      case 'bbHip': return plate(add(s.hip, [2, -9]));
      case 'db': return hex(h, 4.8, 'fg-eq') + C(h, 1.5, 'fg-hub');
      case 'kb': return kbell(h);
      case 'kb2': return `<g opacity=".45">${kbell([h2[0], h2[1] - 1])}</g>` + kbell([h[0], h[1] - 1]);
      case 'grip': return C(h, 2.6, 'fg-eqd') + C(h, 1, 'fg-hub');
      case 'roller': return C(add(s.leg[1], [1, -1]), 4, 'fg-roller');
      case 'sled': { const a = s.foot, d = dir(-50 + 90); return L(add(a, d, -9), add(a, d, 9), 'fg-sled'); }
      case 'ball': return C([h[0], h[1] - 2], 6.8, 'fg-eq') + `<path d="M${f1(h[0] - 6.8)} ${f1(h[1] - 2)}h13.6" class="fg-seam"/>`;
      case 'bag': return `<rect x="${f1(s.sh[0] - 15)}" y="${f1(s.sh[1] - 6)}" width="20" height="10" rx="4" class="fg-bag"/>`;
      case 'wheel': return C([h[0], G - 6], 6, 'fg-wheel') + C([h[0], G - 6], 1.8, 'fg-hub');
      case 'rope': {
        const yTop = Math.min(s.head[1] - 14, 10), down = s.foot[1] > 0 && s.hip[1] < 58;
        const cy = down ? G + 26 : yTop - 8;
        return `<path d="M${f1(h[0])} ${f1(h[1])}Q${f1(s.sh[0])} ${f1(cy)} ${f1(s.sh[0] - (h[0] - s.sh[0]))} ${f1(h[1])}" class="fg-cable" fill="none"/>`;
      }
    }
    return '';
  }
  function draw(id, k) {
    const e = D[id]; if (!e) return '';
    const base = B[e.b] || B.S, A = Object.assign({}, base, e.A), Bp = Object.assign({}, base, e.B);
    const s = solve(lerp(A, Bp, k), e);
    let g = `<line x1="0" y1="${G + 1}" x2="120" y2="${G + 1}" class="fg-ground"/>` + props(e, s);
    if (e.hold === 'bbBack') g += plate(add(s.sh, [-5, -3])); // bar sits behind the head
    if (e.cable) g += L(s.arm[1], e.cable, 'fg-cable') + C(e.cable, 2.6, 'fg-grip');
    const fr = [-s.td[1], s.td[0]], bk = [s.td[1], -s.td[0]];           // front / back of the torso
    const toe = (ank, ft) => add(ank, [ft[0] - ank[0], ft[1] - ank[1]], 1.08);
    const limbs = (leg, foot, arm, cls) =>
      CAP(s.hip, leg[0], 5.4, 3.9, cls) + CAP(leg[0], leg[1], 3.7, 2.3, cls) + CAP(add(leg[0], bk, 1.2), add(leg[1], bk, 0.4), 2.6, 1.6, cls) +
      CAP(add(leg[1], [0, 0.4]), toe(leg[1], foot), 2.4, 1.6, cls);
    const arms = (arm, cls) => CAP(s.sh, arm[0], 3.3, 2.5, cls) + CAP(arm[0], arm[1], 2.5, 1.8, cls) + C(arm[1], 2.4, cls);
    // soft floor shadow under whatever touches the ground
    const lowY = Math.max(s.foot[1], s.foot2[1], s.leg[1][1], s.hip[1] + 6);
    if (lowY > G - 8) {
      const xs = [s.foot[0], s.foot2[0], s.leg[1][0], s.leg2[1][0]].concat(s.hip[1] > G - 12 ? [s.hip[0], s.sh[0]] : []);
      const x0 = Math.min(...xs), x1 = Math.max(...xs);
      g += `<ellipse cx="${f1((x0 + x1) / 2)}" cy="${G + 0.6}" rx="${f1(Math.max(9, (x1 - x0) / 2 + 6))}" ry="2.2" class="fg-shadow"/>`;
    }
    g += `<g class="fg-far">${limbs(s.leg2, s.foot2, s.arm2, 'fg-bf')}${arms(s.arm2, 'fg-bf')}</g>`;
    // torso: hips, waist, chest, shoulder
    g += CAP(s.hip, s.sh, 5.6, 6.6, 'fg-b') + C(add(add(s.hip, s.td, T * 0.7), fr, 1.9), 5.9, 'fg-b') + C(add(s.hip, bk, 1.4), 5.6, 'fg-b');
    const nl = limbs(s.leg, s.foot, s.arm, 'fg-b');
    g += `<g class="fg-halo">${nl}</g>` + nl;
    g += CAP(s.sh, add(s.sh, s.td, NK - 3), 2.9, 2.7, 'fg-b') + C(s.head, HR, 'fg-b') + C(add(s.head, fr, 1.2), HR * 0.55, 'fg-b');
    const na = arms(s.arm, 'fg-b');
    g += `<g class="fg-halo">${na}</g>` + na;
    g += hold(e, s);
    return g;
  }

  window.FIG = {
    has: id => !!D[id],
    info: id => I[id] || null,
    /* static picture: the pose that best shows the exercise */
    svg(id, cls) {
      const e = D[id]; if (!e) return '';
      BB = [1e9, 1e9, -1e9, -1e9];
      const g = draw(id, e.th === 'A' ? 0 : 1);
      let [x0, y0, x1, y1] = BB; BB = null;
      x0 -= 3; y0 -= 3; x1 += 3; y1 = Math.max(y1, G + 2);
      let w = x1 - x0, h = y1 - y0;
      if (w / h < 1.2) { const nw = h * 1.2; x0 -= (nw - w) / 2; w = nw; } else { const nh = w / 1.2; y0 -= nh - h; h = nh; }
      return `<svg class="${cls || ''}" viewBox="${f1(x0)} ${f1(y0)} ${f1(w)} ${f1(h)}" aria-hidden="true">${g}</svg>`;
    },
    /* animate between start and finish inside an <svg> element */
    animate(el, id) {
      if (!D[id] || !el) return;
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const t0 = performance.now(), period = 2600;
      const step = now => {
        if (!el.isConnected) return;
        const k = still ? 1 : (1 - Math.cos(((now - t0) % period) / period * 2 * Math.PI)) / 2;
        el.innerHTML = draw(id, k);
        if (!still) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    },
    draw,
  };
})();
