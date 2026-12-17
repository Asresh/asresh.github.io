/* Kinetic illustrations of systems, accelerators and AI hardware. */
(function () {
  'use strict';
  const scenes = window.ProjectScenes;
  const { sin, cos, PI } = Math;
  const tau = PI * 2;
  const sides = [-1, 1];
  const step = s => Math.floor(s.beat || 0);
  const ease = x => .5 - .5 * cos(PI * Math.max(0, Math.min(1, x)));

  // Keep callouts attached to moving components, even while the camera turns.
  function pin(s, beat, x, y, z) {
    if (!s.focus || step(s) !== beat) return;
    s.focus[0] = x;
    s.focus[1] = y;
    s.focus[2] = z;
  }

  // Follow a data path with a bright leading pulse and a short wake.
  function signal(s, points, phase, color, size = .125) {
    s.path(points, size * .31, color, .22);
    s.packet(points, phase, size, s.c.white);
    s.packet(points, phase - .054, size * .72, color);
  }

  function hub(s, x, y, z, r, color) {
    s.cylinder(x, y, z, r, .32, s.c.dark);
    s.ring(x, y + .135, z, r * .94, .04, color, .55);
    s.cylinder(x, y + .19, z, r * .76, .09, s.c.light);
    s.cylinder(x, y + .24, z, r * .52, .04, color, .4);
  }

  // AI systems and networking
  scenes['aisystems:Flow Health Observatory'] = s => {
    const { c, t, wave, box, ring, ball, chip } = s;
    const beat = s.beat || 0;
    const sweep = -1.9 + 3.8 * ease(beat / 2.55) - 3.8 * ease((beat - 2.55) / .45);
    const retry = ease((beat - .84) * 4) - ease((beat - 2.72) * 4);
    for (let i = 0; i < 3; i++) {
      const z = (i - 1) * .84;
      const color = [c.ice, retry > .1 ? c.hot : c.ice, c.a][i];
      const height = 1.4 + (i === 1 ? retry * .64 : 0);
      const points = [[-2.1, .6, z], [-1.3, .6, z], [-.85, .95, z], [-.54, .65, z],
        [-.1, height, z], [.46, .37, z], [.93, .95, z], [1.4, .6, z], [2.1, .6, z]];
      signal(s, points, t * .47 - i * .18, color, .15);
      if (i === 1 && retry > .1) {
        pin(s, 1, -.1, height, z);
        s.packet(points, t * .47 - .31, .163, c.hot);
        ring(-.1, height, z, .18 + .16 * wave(t * 1.2), .034, c.hot, .69);
      }
      sides.forEach(d => chip(d * 2.11, .36, z, .72, .55, .7, color));
    }
    box(sweep, .13, 0, .48, .22, 2.92, c.mid);
    sides.forEach(d => {
      box(sweep, 1.21, d * 1.33, .17, 2.23, .17, c.light);
      ball(sweep, 2.36, d * 1.33, .16, c.gold, .44);
    });
    box(sweep, 2.37, 0, .21, .16, 2.66, c.dark);
    box(sweep, 2.29, 0, .12, .06, 2.6, c.a, .85);
    ring(sweep, 2.51, 0, .2, .05, c.a, .56);
    if (step(s) === 2) {
      const h = 1.12 + .15 * wave(.88 * t);
      s.rod([2.11, .65, 0], [2.11, h, 0], .042, c.hot, .55);
      ball(2.11, h, 0, .19, c.hot, .66);
      pin(s, 2, 2.11, h, 0);
    }
  };

  scenes['aisystems:Collective Transport Lab'] = s => {
    const { c, t, wave, box, ring, ball, cylinder } = s;
    // Ranks exchange chunks around an elliptical loop in two passes.
    const nodes = [];
    const pass = step(s);
    for (let i = 0; i < 6; i++) {
      const a = i * tau / 6;
      const x = 2.05 * cos(a), z = 1.33 * sin(a);
      const color = pass === 2 ? c.a : i % 2 ? c.a : c.b;
      hub(s, x, .29, z, .45, color);
      const y = .74 + .58 * wave(t * .43 - i / 6);
      const angle = a - t * .78;
      // Separate input slices collapse into one sum, then circulate to all ranks.
      const gap = pass === 0 ? .15 * wave(t * .56) : .01;
      for (let j = 0; j < 3; j++) {
        box(x, y + (j - 1) * (.1 + gap), z, .52, .087, .52,
          pass === 2 ? [c.a, c.white, c.b][j] : color, .33, angle);
      }
      if (i === 3) pin(s, 0, x, y, z);
      if (i === 5) pin(s, 1, x, y, z);
      if (i === 1) pin(s, 2, x, y, z);
      nodes.push([x, y, z]);
    }
    nodes.push(nodes[0]);
    s.path(nodes, .05, c.ice, .3);
    for (let i = 0; i < 6; i++) s.packet(nodes, t * .25 + i / 6, .14, pass === 2 || i % 2 ? c.gold : c.white);
    cylinder(0, .72, 0, .54, 1.25, c.dark);
    for (let i = 0; i < 5; i++) ring(0, .42 + i * .24, 0, .54, .055, c.a, wave(t * .53 - i / 5));
    ball(0, 1.84 + .18 * sin(t * 3), 0, .39, c.light, .22);
  };

  scenes['aisystems:Inference Gateway'] = s => {
    const { c, t, wave, ring, box, chip, pad } = s;
    const pass = step(s);
    pad(-.55, .22, 0, 1.51, 2.55, c.mid);
    for (let i = 0; i < 3; i++) {
      const x = -.96 + i * .42;
      ring(x, 1.23, 0, .9, .155, c.dark, 0, PI / 2, PI / 2);
      ring(x, 1.23, 0, .757, .06, c.a, .32 + .68 * wave(t * .65 - i / 3), PI / 2, PI / 2);
      const z = (i - 1) * 1.06;
      const failed = pass > 0 && i === 0;
      const active = pass === 2 ? i === 2 : i === 0;
      const color = failed ? c.hot : active ? (pass === 2 ? c.a : c.b) : c.mid;
      for (let k = 0; k < 3; k++) {
        chip(1.84, .34 + k * .45, z, 1.03, .39, .91, color, active ? .48 : 0);
      }
      const route = [[0, 1.23, 0], [.51, 1.23, 0], [1.38, 1.23, z]];
      s.path(route, .051, color, active ? .75 : 0);
      if (active) s.packet(route, failed ? 1 - t * .98 : t * .98, .18, failed ? c.hot : c.white);
      if (failed) {
        sides.forEach(d => s.rod([1.57, 1.62, z - .28 * d], [2.11, 1.62, z + .28 * d], .065, c.hot, .76));
      } else if (active && pass === 2) {
        s.path([[1.54, 1.62, z], [1.73, 1.62, z + .22], [2.13, 1.62, z - .28]], .066, c.a, .77);
      }
    }
    box(-2.19, 1.23, 0, .46, .81, .81, c.light);
    signal(s, [[-2.19, 1.23, 0], [.06, 1.23, 0]], t * 1.5, c.a, .18);
  };

  scenes['aisystems:Company Analysis Agent'] = s => {
    const { t, c, wave, box, ball, pad } = s;
    pad(0, .24, .26, 4.33, 1.42, c.a);
    const trend = [];
    [1, .61, .82, 1.34, 1.19, 1.67, 1.79].forEach((h, i) => {
      const y = h * (.68 + .32 * wave(.3 * t - i * .1));
      const x = (i - 3) * .56;
      box(x, .24 + y * .5, .25, .46, y, .7, i % 2 ? c.mid : c.light);
      box(x, .24 + y, .25, .47, .085, .71, c.a, .66);
      trend.push([x, y + .62, .66]);
      ball(x, y + .62, .66, .096, c.gold, .47);
    });
    signal(s, trend, t * .33, c.b);
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 1.29;
      const y = .27 + (step(s) === 0 ? .61 * wave(.49 * t - i / 4) : 0);
      s.chip(x, y, -1.12, .91, .48, .7, [c.a, c.b, c.ice, c.hot][i]);
      signal(s, [[x, y + .26, -1.12], [x, .75, -.84], [x * .75, .75, 0]], t * .69 - i / 4, c.ice, .1);
      if (i === 0) pin(s, 0, x, y + .26, -1.12);
    }
    pin(s, 1, ...trend[3]);
    pin(s, 2, ...trend[6]);
  };

  scenes['aisystems:SignalDesk Incident Triage Copilot'] = s => {
    const { c, t, wave, cylinder, ring, box, ball, rod } = s;
    cylinder(-.78, .23, 0, 1.51, .42, c.dark);
    for (let i = 1; i <= 3; i++) ring(-.78, .46, 0, .47 * i, .025, c.a, .38);
    const a = 1.91 * t;
    for (let i = 0; i < 5; i++) {
      const b = a - .107 * i;
      rod([-.78, .51, 0], [-.78 + 1.43 * cos(b), .51, 1.43 * sin(b)], .04, i ? c.a : c.white, .85 - .19 * i);
    }
    for (let i = 0; i < 3; i++) {
      const b = i * 2.34, r = .56 + .3 * i;
      const color = [c.gold, c.hot, c.a][i];
      const y = .81 + Math.pow(wave(.5 + (a - b) / tau), 6);
      const x = -.78 + r * cos(b), z = r * sin(b);
      rod([x, .5, z], [x, y, z], .055, color, .53);
      ball(x, y, z, .17, color, .65);
      const k = i === 1 ? 2 : i / 2;
      const h = .4 + k * .62 + .14 * wave(.56 * t + k / 3) + (i === 1 && step(s) === 2 ? .36 : 0);
      s.chip(1.53, h, 0, 1.4, .45, 1.91, color, .32);
      box(1.52, h, .97, 1.02, .09, .05, color, .71);
      if (step(s) === 1) signal(s, [[x, y, z], [.53, y, z], [.88, h, 0]], .65 * t - i / 3, color, .099);
      if (i === 1) {
        pin(s, 0, x, y, z);
        pin(s, 2, 1.53, h + .24, -.4);
      }
    }
  };

  scenes['aisystems:BoundaryCheck AI Readiness Scanner'] = s => {
    const { t, c, pad, box, wave, rod } = s;
    pad(0, .21, 0, 4.66, 2.92, c.light);
    const beat = s.beat || 0;
    const scan = 3.94 * (ease(beat / 1.91) - ease((beat - 2.75) * 4));
    const x = scan - 1.97 + .06 * sin(3.8 * t);
    for (let i = 0; i < 6; i++) {
      const col = (i - 2.5) * .68;
      for (let j = -1; j <= 1; j++) {
        const h = .53 + .28 * wave(i * .31 + j * .45);
        box(col, .22 + h * .5, j * .68, .6, h, .6, c.dark);
        const fail = i === 2 && !j && col <= x;
        if (i === 5 && j === 1) pin(s, 2, col, .23 + h, .68);
        box(col, .23 + h, j * .68, .5, .065, .5, col > x ? c.mid : fail ? c.hot : c.a, col > x ? 0 : .52);
        if (fail) {
          const y = 1.32 + .21 * wave(.76 * t);
          s.ball(col, y, 0, .146, c.hot, .66);
          pin(s, 1, col, y, 0);
          if (beat >= 2) signal(s, [[col, y, 0], [.68, 1.62, .26], [1.7, 1.02, .68]], t * .77, c.gold);
        }
      }
    }
    sides.forEach(d => {
      rod([-2.2, .32, d * 1.24], [2.2, .32, d * 1.24], .07, c.gold);
      box(x, 1.17, d * 1.24, .33, 1.9, .28, c.light);
      box(x, 1.17, d * 1.4, .12, 1.38, .04, c.a, .69);
    });
    box(x, 2.16, 0, .51, .32, 2.74, c.light);
    box(x, 1.94, 0, .23, .12, 2.36, c.a, .86);
    for (let i = -4; i <= 4; i++) rod([x, 1.94, i * .21], [x, .88, i * .23], .014, c.ice, .78);
    pin(s, 0, x, 2.16, -.68);
  };

  // Hardware/software co-design
  scenes['codesign:INT8 Systolic GEMM Accelerator'] = s => {
    const { c, t, p, wave, box, pad } = s;
    const pass = step(s);
    pad(0, .23, 0, 4.19, 3.36, c.gold);
    box(0, .38, 0, 4.05, .28, 3.25, c.dark);
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * .456;
      const z = (i - 3.5) * .377;
      const pulse = Math.pow(wave(.49 * t - i / 12), 4);
      sides.forEach(d => {
        const y = .36 + .6 * (d < 0 ? pulse : 1 - pulse);
        box(d * 2.31, y, z, .32, .32, .266, d > 0 ? c.b : c.a, pass === d + 1 ? .76 : .25);
        box(d * 2.15, .32, z, .39, .08, .135, c.gold);
        if ((d < 0 && i === 1) || (d > 0 && i === 6)) pin(s, d + 1, d * 2.31, y, z);
      });
      if (pass === 0) {
        s.packet([[-2.31, .87, z], [-1.6, 1.47, z], [.44, 1.59, z]], t * .52 - i / 8, .094, c.a);
        s.packet([[x, 1.36, -1.6], [x, 1.57, .57]], t * .52 - i / 8, .094, c.b);
      }
      if (pass === 2) s.packet([[.4, 1.53, z], [1.6, 1.42, z], [2.31, .76, z]], t * .68 - i / 8, .118, c.ice);
      for (let j = 0; j < 8; j++) {
        const power = Math.pow(wave(.49 * t - (i + j) / 12), 4);
        const h = .38 + power * (.64 + .53 * p);
        const color = power > .4 ? c.a : ((i + j) % 4 ? c.mid : c.light);
        box(x, .52 + h / 2, (j - 3.5) * .377, .41, h, .33, color, power * .55);
        box(x, .52 + h, (j - 3.5) * .377, .29, .06, .234, power > .66 ? c.white : c.b, .18 + .76 * power);
        if (i === 3 && j === 3) pin(s, 1, x, .52 + h, -.19);
      }
    }
  };

  scenes['codesign:HFT Alpha-Signal Engine'] = s => {
    const { t, c, wave, box, rod } = s;
    const line = [];
    s.pad(0, .25, 0, 4.87, 2.19, c.gold);
    let average = 1.09;
    for (let i = 0; i < 11; i++) {
      const x = (i - 5) * .41;
      const jump = i === 10 && step(s) === 2;
      const mid = jump ? 2.02 + .09 * sin(t * 3.4) : 1.16 + .34 * sin(i * .95 - t * 1.94) + i * .026;
      average += .25 * (mid - average);
      const h = .3 + .34 * wave(t * .52 - i * .37);
      const color = cos(i * .95 - t * 1.94) > 0 ? c.b : c.hot;
      box(x, mid, .33, .26, h, .4, color, .3);
      rod([x, mid - .45, .33], [x, mid + .49, .33], .034, color, .56);
      box(x, .32, .33, .25, .13, .54, c.mid);
      line.push([x, average, .68]);
      if (!i) pin(s, 0, x, mid, .33);
      if (jump) {
        rod([x, average, .68], [x, mid, .68], .052, c.white, .74);
        s.ball(x, mid, .68, .14, c.a, .6);
        pin(s, 2, x, mid, .68);
      }
    }
    pin(s, 1, ...line[5]);
    signal(s, line, t * .4, c.a, .115);
  };

  scenes['codesign:CAM Limit Order-Book / BBO'] = s => {
    const { c, t, box, wave, ball } = s;
    sides.forEach(d => {
      const color = d < 0 ? c.b : c.hot;
      s.pad(d * 1.27, .22, 0, 2.27, 2.98, color);
      for (let i = 0; i < 8; i++) {
        const w = .55 + 1.45 * wave(i * .17 + d * t * .27);
        const h = .44 + .15 * (7 - i);
        const z = (i - 3.5) * .344;
        const best = i === 0 && (step(s) === 2 || (d < 0 ? 0 : 1) === step(s));
        box(d * (.28 + w / 2), h * .5 + .22, z, w, h, .275, color, best ? .68 : .13);
        box(d * (.28 + w), h * .5 + .22, z, .06, h, .275, c.light);
        box(d * .27, h + .22, z, .16, .07, .26, c.white, .49);
        if (!i) pin(s, d < 0 ? 0 : 1, d * (.28 + w / 2), h + .22, z);
      }
      const z = step(s) === 2 ? -1.2 : 2.46 * wave(t * .36) - 1.23;
      const y = 1.51 - z * .44;
      ball(d * .24, y, z, .16, c.a, .81);
      s.rod([d * .24, y, z], [d * 2.24, y, z], .039, c.a, .77);
    });
    if (step(s) === 2) {
      s.rod([-.24, 2.04, -1.2], [.24, 2.04, -1.2], .05, c.white, .72);
      s.packet([[-.24, 2.04, -1.2], [.24, 2.04, -1.2]], wave(t * .86), .097, c.a);
      pin(s, 2, 0, 2.04, -1.2);
    }
    s.rod([0, .5, 1.47], [0, 1.8, -1.47], .045, c.gold);
  };

  scenes['codesign:CORDIC Special-Function Unit'] = s => {
    const { c, t, box, ball, ring, rod } = s;
    // The i-th CORDIC turn has angle atan(2^-i), changing sign at overshoot.
    const beat = s.beat || 0;
    const target = PI / 6;
    let a = 0, settled = 0;
    for (let i = 0; i < 22; i++) {
      const delta = Math.sign(target - settled) * Math.atan(2 ** -i);
      settled += delta;
      // Show the large turns individually, then accelerate the tiny corrections.
      a += ease((beat - 1) * 9 - Math.min(i, 8)) * delta;
    }
    const origin = [-1.13, 1.24, .24];
    const endpoint = [-1.13 + cos(target), 1.24 + sin(target), .24];
    rod(origin, endpoint, .029, c.ice, .47);
    ring(...endpoint, .12 + .045 * s.wave(t * .87), .027, c.ice, .62, PI / 2);
    const tip = [-1.13 + cos(a), 1.24 + sin(a), .24];
    ring(-1.13, 1.24, 0, 1.08, .13, c.light, 0, PI / 2);
    ring(-1.13, 1.24, .1, 1, .032, c.a, .53, PI / 2);
    for (let i = 0; i < 16; i++) {
      const b = i * tau / 16;
      ball(-1.13 + 1.11 * cos(b), 1.24 + 1.11 * sin(b), .14, i % 4 ? .04 : .078, c.gold, .51);
    }
    rod([-1.13, 1.24, .24], tip, .073, c.a, .42);
    ball(...tip, .15, c.b, .69);
    ball(-1.13, 1.24, .24, .16, c.mid);
    pin(s, 1, ...tip);
    if (beat >= 2) {
      rod([-1.13, 1.24, .24], [tip[0], 1.24, .24], .033, c.gold);
      rod([tip[0], 1.24, .24], tip, .046, c.a, .63);
    }
    signal(s, [tip, [.2, tip[1], .24], [.5, 1.26, .24]], .8 * t, c.b, .087);
    s.pad(1.32, .26, 0, 2.16, 1.96, c.gold);
    for (let i = 0; i < 4; i++) {
      const x = .63 + i * .46, h = .98 + sin(a + i * PI / 2) * .91;
      box(x, .26 + h / 2, 0, .38, h, 1.34, i % 2 ? c.mid : c.dark);
      box(x, .28 + h, 0, .38, .106, 1.34, i % 2 ? c.b : c.a, .46);
      if (!i) pin(s, 2, x, .28 + h, 0);
    }
  };

  scenes['codesign:Philox Counter-Based RNG'] = s => {
    const { c, t, wave, ring, cylinder, box } = s;
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 1.14;
      const a = t * (i % 2 ? 2 : -2.5) + i;
      const color = i % 2 ? c.b : c.a;
      const y = .66 + .72 * wave(.41 * t + i / 4);
      if (i === 1) pin(s, 1, x, y + .27, 0);
      cylinder(x, .35, 0, .54, .6, c.dark);
      ring(x, .62, 0, .48, .056, color, .66);
      cylinder(x, (y + .62) / 2, 0, .31, y - .53, c.mid);
      box(x, y + .27, 0, .73, .64, .73, c.light, 0, a);
      for (let j = 0; j < 4; j++) {
        const b = a + j * PI / 2 + PI / 4;
        cylinder(x + .25 * cos(b), y + .59, -.25 * sin(b), .085, .04, j === i ? c.dark : color, .39);
      }
      signal(s, [[x, .42, -1.42], [x, .42, 1.42]], t * .61 + i / 4, color);
      for (let k = 0; k < 4; k++) {
        const bit = (17 * Math.floor(t * 2) + 13 * i + k * 3) % 7;
        box(x + (k - 1.5) * .21, .45, 1.33, .156, .23, .24, Math.abs(bit) < 3 ? c.light : color, .37);
      }
    }
  };

  scenes['codesign:Tiled Bitonic Sort'] = s => {
    const { t, c, box } = s;
    // Four keys make the compare distances 1, 2 and 1 visible.
    const stages = [[3, 1, 2, 0], [1, 3, 2, 0], [1, 0, 2, 3], [0, 1, 2, 3]];
    for (let i = 0; i < 4; i++) {
      const color = [c.b, c.ice, c.gold, c.hot][i];
      const line = stages.map((a, k) => {
        const x = (k - 1.5) * 1.41, z = (a.indexOf(i) - 1.5) * .75;
        const h = .32 + .38 * i;
        box(x, h / 2, z, .52, h, .49, k === 3 ? color : c.dark, .1);
        box(x, h, z, .47, .11, .5, color, .47);
        return [x, h + .21, z];
      });
      signal(s, line, t * .31, color, .148);
      if (i === 3) pin(s, 1, ...line[1]);
    }
  };

  // Each level doubles the reach of a carry.
  function prefix(s, levels, lanes, spatial) {
    const { c, box, ball, rod, wave, t } = s;
    const dx = 4.24 / (lanes - 1);
    const depth = spatial ? 2.6 : 1.3;
    const step = spatial ? .5 : .62;
    if (!spatial) s.pad(0, .21, depth / 2, 4.83, .82, c.gold);
    for (let j = 0; j < levels; j++) {
      const color = [c.a, c.ice, c.b, c.light, c.gold][j];
      const z = (.5 - j / (levels - 1)) * depth;
      const y = .41 + j * step;
      const power = wave(.48 * t - j / levels);
      for (let i = 0; i < lanes; i++) {
        const x = (i - (lanes - 1) / 2) * dx;
        if (spatial) box(x, y, z, .37, .24 + .15 * power, .37, color, .46 * power);
        else ball(x, y, z, .15 + .055 * power, color, .49 * power);
        if (j > 0) {
          const prev = [x, y - step, z + depth / (levels - 1)];
          rod(prev, [x, y, z], .031, c.mid);
          if (i >= 2 ** (j - 1)) {
            prev[0] -= dx * 2 ** (j - 1);
            rod(prev, [x, y, z], .045, color, .36);
            s.packet([prev, [x, y, z]], .65 * t - j * .25, .092, c.white);
          }
        }
      }
    }
  }
  scenes['codesign:Parallel Prefix-Sum (Scan)'] = s => prefix(s, 4, 8, false);


  scenes['codesign:Bilinear Texture-Filter Engine'] = s => {
    const { c, t, wave, box, rod, ball } = s;
    const u = wave(.33 * t), v = wave(.25 * t);
    const tip = [1.48 * u - 1.66, 1.95, 1.4 * v - .7];
    const colors = [c.a, c.ice, c.b, c.hot];
    s.pad(-.92, .22, 0, 3.1, 3.04, c.light);
    colors.forEach((color, i) => {
      const x = i % 2, z = i >> 1;
      const weight = (x ? u : 1 - u) * (z ? v : 1 - v);
      const pos = [1.48 * x - 1.66, .5 + .54 * weight, 1.4 * z - .7];
      if (i === 0) pin(s, 0, ...pos);
      box(pos[0], .36 + .27 * weight, pos[2], 1.39, .28 + .54 * weight, 1.31, color, .36 * weight);
      rod(pos, tip, .035 + weight * .052, color, .44);
    });
    ball(...tip, .23, c.white, .45);
    pin(s, 1, ...tip);
    signal(s, [tip, [1.56, 1.94, 0], [1.56, 1.24, 0]], t * .64, c.light);
    const blend = [0, 0, 0];
    colors.forEach((color, i) => {
      const weight = (i % 2 ? u : 1 - u) * (i >> 1 ? v : 1 - v);
      for (let j = 0; j < 3; j++) blend[j] += parseInt(color.slice(1 + j * 2, 3 + j * 2), 16) * weight;
    });
    const tint = '#' + blend.map(n => Math.round(n).toString(16).padStart(2, '0')).join('');
    hub(s, 1.56, .36, 0, .82, c.gold);
    box(1.56, 1.14, 0, .93, .93, .93, tint, .45, t);
  };

  scenes['codesign:Streaming FIR Accelerator'] = s => {
    const { c, t, box, wave } = s;
    const line = [];
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * .56;
      const y = .82 + 1.24 * wave(.58 * t - i * .23);
      const z = .53 * sin(i * .9);
      box(x, y, z - .49, .44, .33, .68, c.light);
      line.push([x, y + .2, z - .49]);
      s.chip(x, .5, .82, .44, .63, .69, i % 2 ? c.b : c.a);
      signal(s, [[x, y, z - .49], [x, .94, .82]], .63 * t - i * .23, c.a, .104);
    }
    signal(s, line, t * .33, c.b);
    pin(s, 0, ...line[0]);
    signal(s, [[-2.1, .5, 1.32], [2.1, .5, 1.32]], .53 * t, c.ice);
  };

  scenes['codesign:GPU Bitpack Decode Engine'] = s => {
    const { c, t, box, wave } = s;
    for (let i = 0; i < 8; i++) {
      const z = (i - 3.5) * .376;
      const color = [c.a, c.gold, c.b, c.ice][i % 4];
      const y = .5 + .46 * (i % 3) + .33 * wave(t * .48 - i / 8);
      box(-2.03, .83 + (i - 3.5) * .143, 0, .89, .126, 1.23, color);
      signal(s, [[-1.59, .83 + (i - 3.5) * .143, 0], [0, 1.02, z * .3], [1.65, y, z]], .57 * t - i / 8, color);
      box(1.93, y, z, .89, .35, .31, color, .36);
      if (i === 6) pin(s, 2, 1.93, y, z);
    }
    s.ring(0, 1.02, 0, .84, .147, c.light, 0, PI / 2, PI / 2);
    s.ring(0, 1.02, 0, .71, .079, c.a, .61, PI / 2, PI / 2);
  };

  scenes['codesign:GPU CRC Feed Integrity Engine'] = s => {
    const { t, c, ring, box, ball } = s;
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 2 + .94 * t;
      const y = 1.18 + .54 * sin(a), z = .55 * cos(a);
      const color = [c.gold, c.a, c.b, c.ice][i];
      box(-2.09, y, z, .74, .44, .44, color, .22);
      if (i === 1) pin(s, 0, -2.09, y, z);
      signal(s, [[-1.74, y, z], [-.36, y, z], [.87, 1.18, 0]], t * .74 - i / 4, color);
      ring(-1.26 + .54 * i, 1.18, 0, .84, .09, color, .22, PI / 2, PI / 2);
    }
    ball(.94, 1.18, 0, .27, c.white, .66);
    signal(s, [[.94, 1.18, 0], [1.91, 1.18, 0]], t * .74, c.a);
    s.chip(1.91, .73, 0, .9, .93, 1.46, c.b, .53);
    s.path([[1.64, 1.27, .02], [1.8, 1.27, .28], [2.15, 1.27, -.36]], .081, c.white, .5);
  };

  scenes['codesign:GPU Pretrade Risk Engine'] = s => {
    const { t, c, wave, box } = s;
    const beat = s.beat || 0;
    const progress = ease(beat / 2.74);
    const cursor = -2.36 + progress * 4.72;
    s.pad(0, .26, 0, 4.96, 2.28, c.mid);
    for (let i = 0; i < 6; i++) {
      const x = (i - 2.5) * .73;
      const open = ease((cursor - x + .91) / .55) * (1 - ease((beat - 2.75) * 4));
      sides.forEach(d => box(x, 1.06, .88 * d, .28, 1.64, .34, c.mid));
      box(x, 1.92, 0, .41, .25, 2.12, c.light);
      box(x, .97 + .85 * open, 0, .22, .78, 1.44, open > .4 ? c.b : c.hot, .43);
      box(x, 2.08, 0, .25, .092, 1.37, open > .4 ? c.b : c.hot, .61);
    }
    s.rod([-2.41, .9, 0], [2.41, .9, 0], .05, c.a, .4);
    s.ball(cursor, .9, 0, .218 + .027 * wave(.88 * t), c.a, .8);
    pin(s, step(s), cursor, .9, 0);
  };

  scenes['codesign:GPU Moe Router Engine'] = s => {
    const { c, t, box, cylinder } = s;
    hub(s, -1.76, .39, 0, .74, c.gold);
    cylinder(-1.76, .97, 0, .34, .73, c.light);
    s.ball(-1.76, 1.45, 0, .34, c.a, .54);
    s.ball(-.72, 1.45, 0, .19, c.light, .25);
    for (let i = 0; i < 6; i++) {
      const z = (i % 3 - 1) * 1.03;
      const x = 1.64 - Math.abs(z) * .47;
      const y = .55 + Math.floor(i / 3) * 1.03;
      const active = i === 2 || i === 4;
      const color = i < 3 ? c.b : c.a;
      box(x + (active ? 0 : .35), y, z, .98, .77, .85, active ? c.light : c.dark);
      box(x + (active ? -.5 : -.15), y, z, .08, .52, .59, color, active ? .76 : .1);
      const wire = [[-1.76, 1.45, 0], [-.72, 1.45, 0], [x - .5, y, z]];
      if (active) signal(s, wire, .94 * t, color, .156);
      else s.rod(wire[1], [x - .15, y, z], .033, c.mid);
    }
  };

  scenes['codesign:GPU Allreduce Collective Engine'] = s => {
    const { t, c, box, wave } = s;
    const y = 1.26 + wave(t * .42) * .56;
    const center = [0, y, 0];
    pin(s, 1, ...center);
    for (let i = 0; i < 4; i++) {
      const x = i % 2 ? 1.72 : -1.72;
      const z = i < 2 ? -.92 : .92;
      s.chip(x, .41, z, 1.36, .63, 1.25, c.b, .3);
      const src = [x, .79, z];
      if (step(s) < 2) signal(s, [src, [x * .6, y, z * .76], center], t * .47, c.b);
      else signal(s, [center, [x * .48, .64, z * .56], src], t * .47 - .5, c.a);
    }
    box(0, y, 0, 1, 1, 1, c.light, .14, t);
    s.ring(0, y, 0, .84, .072, c.a, .63, sin(t) * .46);
  };

  scenes['codesign:GPU Ann Search Engine'] = s => {
    const { t, c, ball, rod, ring } = s;
    const progress = ease((s.beat || 0) / 1.36) - ease(((s.beat || 0) - 2.67) * 3);
    const q = [-1.4 + 2.12 * progress, 1.39 + .087 * sin(t), .51 * sin(progress * PI)];
    const cloud = [];
    for (let i = 0; i < 35; i++) {
      const x = 2.29 * cos(i * 2.11) * cos(i * .43);
      const y = 1.16 + .91 * sin(i * 4.71 + .7);
      const z = 1.36 * sin(i * 1.71);
      cloud.push({ pos: [x, y, z], distance: Math.hypot(x - q[0], y - q[1], z - q[2]) });
    }
    cloud.sort((a, b) => a.distance - b.distance);
    pin(s, 0, ...q);
    pin(s, 1, ...q);
    pin(s, 2, ...cloud[0].pos);
    cloud.forEach(({ pos }, i) => {
      ball(...pos, i < 5 ? .182 : .123, i < 5 ? c.b : c.light, i < 5 ? .52 : 0);
      if (i < 5) rod(q, pos, .04, c.a, .47);
    });
    ball(...q, .254, c.a, .78);
    ring(...q, .47, .041, c.a, .6, PI / 2, t);
  };

  scenes['codesign:GPU Kv Cache Paging Engine'] = s => {
    const { t, c, wave, box } = s;
    for (let i = 0; i < 5; i++) {
      const h = .38 + .4 * i;
      const shift = wave(.35 * t - i * .2) ** 7;
      const color = i % 2 ? c.a : c.b;
      const x = -1.61 + shift * .72;
      box(x, h, 0, 1.47, .31, 2.38, i % 2 ? c.light : c.mid);
      box(x, h, 1.21, 1.26, .12, .07, color, .6);
      const y = .38 + (i * 3 % 5) * .4;
      if (i === 2) pin(s, 1, (x + .74 + 1.14) / 2, (h + y) / 2, 0);
      box(1.72, y, 0, 1.24, .29, 2, color, shift * .44);
      signal(s, [[x + .74, h, 0], [1.14, y, 0]], t * .62 - i * .2, color, .105);
    }
  };

  scenes['codesign:GPU Embedding Gather Engine'] = s => {
    const { t, c, wave, box } = s;
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 1.16;
      const color = [c.b, c.a, c.ice, c.gold][i];
      for (let k = 0; k < 5; k++) {
        const pulse = wave(.48 * t - k * .2 + i * .25) ** 6;
        box(x, .26 + k * .34, -.74 + pulse * .54, .93, .26, 1.26, pulse > .36 ? color : c.mid, pulse * .41);
      }
      signal(s, [[x, 1.7, -.38], [x, 2, .42], [x * .55, .8, 1.07]], t * .48 + i * .25, color);
      box(x * .55, .61, 1.07, .55, .54, .85, color, .33);
    }
    s.pad(0, .3, 1.04, 3.01, 1.19, c.mid);
  };

  // Paths are directed and the moving wavefront respects each graph's levels.
  function graph(s, levels, links, route) {
    const { c, t, wave, box } = s;
    const n = levels.length;
    const nodes = levels.map((count, j) => {
      const x = (j / (n - 1) - .5) * 4.12;
      const row = [];
      for (let i = 0; i < count; i++) {
        const u = count === 1 ? 0 : i / (count - 1) - .5;
        const active = wave(t * .38 - j / n) ** 3;
        const color = route && route[j] !== i ? c.hot : j % 2 ? c.a : c.b;
        const pos = [x, 1.08 - 1.36 * u + active * .36, 2.41 * u];
        box(...pos, .59, .51, .59, color, active * .54, .52);
        box(pos[0], pos[1] + .27, pos[2], .39, .066, .39, c.light, active * .72, .52);
        row.push(pos);
      }
      return row;
    });
    links.forEach((edges, j) => edges.forEach(([a, b]) => {
      const line = [nodes[j][a], nodes[j + 1][b]];
      if (route && route[j + 1] !== b) s.rod(...line, .037, c.hot, .23);
      else signal(s, line, .66 * t - j / n, c.ice, .118);
    }));
    pin(s, 0, ...nodes[0][0]);
    pin(s, 1, ...nodes[2][0]);
    pin(s, 2, ...nodes[n - 1][route ? route[n - 1] : 0]);
  }
  scenes['codesign:GPU Kernel Dag Scheduler'] = s => graph(s, [1, 2, 3, 2, 1], [
    [[0, 0], [0, 1]], [[0, 0], [0, 1], [1, 1], [1, 2]], [[0, 0], [1, 0], [2, 1]], [[0, 0], [1, 0]]
  ]);
  scenes['codesign:GPU Spec Decode Verifier'] = s => graph(s, [1, 2, 4, 3, 2], [
    [[0, 0], [0, 1]], [[0, 0], [0, 1], [1, 2], [1, 3]], [[1, 0], [2, 1], [3, 2]], [[0, 0], [1, 1]]
  ], s.wave(s.t * .18) > .5 ? [0, 0, 1, 0, 0] : [0, 1, 2, 1, 1]);

  scenes['codesign:GPU P2P Transport Engine'] = s => {
    const { t, c, box } = s;
    sides.forEach(d => {
      const x = d * 1.87;
      const color = d > 0 ? c.a : c.b;
      s.pad(x, .23, 0, 1.34, 2.69, color);
      s.chip(x, .72, 0, 1.1, .96, 2.28, color);
      for (let k = 0; k < 5; k++) box(x, 1.43, (k - 2) * .38, .89, .5, .2, c.light);
      for (let i = 0; i < 3; i++) {
        const z = (.28 + .28 * i) * d;
        const y = 1.35 + .61 * s.wave(.4 * t - i / 6);
        if (d < 0 && i === 0) pin(s, 1, 0, y, z);
        signal(s, [[x, 1, z], [d * .67, y, z], [-d * .67, y, z], [-x, 1, z]], .59 * t - i / 3, color);
      }
    });
  };

  scenes['codesign:GPU Mx Cast Riscv Unit'] = s => {
    const { c, t, wave, box } = s;
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 1.69;
      const h = i === 1 ? 1.64 : .87;
      s.chip(x, .14 + h / 2, 0, 1.36, h, 2.36, i === 1 ? c.a : c.b, .26);
      for (let j = 0; j < 5; j++) {
        const z = .39 * (j - 2);
        const k = wave(.47 * t - j / 5 - i / 4);
        if (j === 2) pin(s, i, x, h + .26 + .23 * k, z);
        box(x, h + .26 + .23 * k, z, i === 2 ? .47 : 1.04, .14 + .41 * k, .29, i === 1 ? c.ice : c.light, k * .36);
        if (i) signal(s, [[x - 1.01, .6, z], [x - .67, .6, z]], t * .69 + j / 5, c.gold, .077);
      }
    }
  };


  scenes['codesign:Hid Touch Fusion Engine'] = s => {
    const { t, c, wave, box, ball, ring } = s;
    sides.forEach(d => {
      const color = d < 0 ? c.a : c.b;
      const x = 1.25 * d;
      s.pad(x, .25, 0, 2.29, 2.54, color);
      const u = .61 * sin(t * 1.94), v = d * .65 * cos(t * 1.94);
      sides.forEach(a => sides.forEach(b => {
        const pressure = (1 + a * u) * (1 + b * v) / 3;
        box(x + a * .53, .54 - .12 * pressure, b * .58, .98, .5 - .24 * pressure, 1.08, color, pressure * .52);
      }));
      const y = 1.02 + wave(.43 * t + d / 4) * .78;
      ball(x + u, y, v, .31, c.light);
      pin(s, d < 0 ? 0 : 1, x + u, y, v);
      ring(x + u, .79, v, .31 + (y - 1.02) * .32, .043, color, .72);
      signal(s, [[x + u, y, v], [0, 2.02, 0]], t * .77, color);
    });
    ball(0, 2.02, 0, .26, c.white, .6);
  };

  scenes['codesign:Ddr Ras Scrub Engine'] = s => {
    const { c, t, box, wave } = s;
    const beat = s.beat || 0;
    const x = 3.84 * (ease(beat / 2.76) - ease((beat - 2.76) / .24)) - 1.92;
    pin(s, 0, x, 1.54, -.69);
    sides.forEach(d => {
      const z = .69 * d;
      s.pad(0, .21, z, 4.76, 1.26, c.gold);
      for (let i = 0; i < 7; i++) {
        const col = .62 * (i - 3);
        const double = i === 4 && d > 0;
        const single = col > x && (i + d) % 3 === 0;
        const color = double ? c.hot : single ? c.gold : c.b;
        box(col, .7, z, .54, .97, .81, c.dark);
        box(col, 1.22, z, .45, .11, .72, color, .4);
        if (double) {
          sides.forEach(sign => s.ball(col + .124 * sign, 1.56 + .048 * wave(t * .8), z, .098, c.hot, .74));
        } else if (single) s.ball(col, 1.49, z, .098, c.gold, .56);
      }
      s.ring(x, 1.54, z, .36, .075, c.a, .66);
      s.rod([x, 1.56, z], [x, 2.03, z], .09, c.light);
    });
    box(x, 2.08, 0, .62, .32, 2.21, c.light);
    box(x, 2.26, 0, .24, .05, 1.86, c.a, .78);
  };

  scenes['codesign:Usb Audio Rate Matcher'] = s => {
    const { c, t, box } = s;
    sides.forEach(d => {
      const line = [];
      const color = d < 0 ? c.b : c.a;
      for (let i = 0; i < 13; i++) {
        const x = .347 * (i - 6);
        const h = .99 + .73 * sin(i * .88 - t * 2.86 + d * .57 * sin(t * 1.8));
        box(x, .14 + h / 2, d * .79, .25, h, .48, d < 0 ? c.mid : c.dark);
        line.push([x, .14 + h, d * .79]);
        s.ball(x, .14 + h, d * .79, .112, color, .52);
      }
      signal(s, line, .46 * t, color);
      if (d < 0) pin(s, 0, ...line[0]);
      else pin(s, 2, ...line[12]);
    });
    const x = 3.82 * s.wave(.3 * t) - 1.91;
    pin(s, 1, x, 2.22, 0);
    s.path([[x, .22, -.79], [x, 2.22, -.79], [x, 2.22, .79], [x, .22, .79]], .068, c.light);
  };

  scenes['codesign:Motor Current Loop'] = s => {
    const { c, t, cylinder, ring, rod, box, wave } = s;
    cylinder(-.78, .26, 0, 1.46, .44, c.mid);
    ring(-.78, .53, 0, 1.37, .12, c.light);
    for (let i = 0; i < 12; i++) {
      const a = i * tau / 12, x = -.78 + 1.11 * cos(a), z = 1.11 * sin(a);
      const color = [c.a, c.b, c.hot][i % 3];
      cylinder(x, .88, z, .217, .78, c.dark);
      for (let j = 0; j < 3; j++) ring(x, .74 + .16 * j, z, .218, .056, color, wave(.55 * t - i / 6) * .74);
    }
    cylinder(-.78, 1.12, 0, .57, 1.26, c.light);
    box(-.78, 1.89, 0, 1.6, .28, .36, c.a, .24, 2.82 * t);
    cylinder(-.78, 2.06, 0, .21, .29, c.mid);
    s.pad(1.62, .25, 0, 1.49, 2.12, c.gold);
    for (let i = 0; i < 3; i++) {
      const z = (i - 1) * .62, h = .44 + wave(.55 * t - i / 3);
      if (i === 0) pin(s, 1, 1.62, .25 + h, z);
      if (i === 2) pin(s, 2, 1.62, .25 + h, z);
      const color = [c.a, c.b, c.hot][i];
      box(1.62, .25 + h / 2, z, .96, h, .52, color, .27);
      rod([1.23, .43, z], [.44, .43, z], .066, color, .4);
    }
  };

  scenes['codesign:Sobel Line Buffer'] = s => {
    const { c, t, box, wave, rod } = s;
    const x0 = 1.55 * wave(.26 * t) - 1.51;
    pin(s, 1, x0, 1.14, -.79);
    s.pad(-.73, .24, 0, 3.35, 2.94, c.mid);
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 5; j++) {
        const x = (i - 2.5) * .527 - .73, z = (j - 2) * .54;
        const edge = i === j || i === j + 1;
        const height = i < j ? .21 : .71;
        const active = Math.abs(x - x0) < .78 && Math.abs(z) < .78;
        box(x, .24 + height / 2, z, .48, height, .488, edge && active ? c.a : i < j ? c.mid : c.light, active ? .33 : 0);
      }
    }
    sides.forEach(d => {
      rod([x0 - .79, 1.14, d * .79], [x0 + .79, 1.14, d * .79], .056, c.b, .76);
      rod([x0 + d * .79, 1.14, -.79], [x0 + d * .79, 1.14, .79], .056, c.b, .76);
    });
    signal(s, [[x0, 1.18, 0], [.69, 1.84, 0], [1.74, 1.84, 0]], t * .79, c.a);
    for (let j = 0; j < 5; j++) {
      const h = .37 + 1.23 * wave(t * .26 - j * .125) ** 4;
      if (j === 2) pin(s, 2, 1.74, h, 0);
      box(1.74, h / 2, (j - 2) * .54, .94, h, .47, c.b, .26);
    }
  };

  scenes['codesign:Sdr Preamble Correlator'] = s => {
    const { t, c, wave, rod, box } = s;
    const delta = 2.49 * wave(t * .31);
    const line = [];
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * .58;
      const h = 1.27 + .66 * cos(i * 1.61 + delta);
      const target = 1.27 + .66 * cos(i * 1.61);
      if (i === 0) pin(s, 0, x, h, -.91);
      if (i === 3) pin(s, 1, x, target, .92);
      box(x, target, .92, .42, .41, .44, c.light);
      line.push([x, h, -.91]);
      rod([x, h, -.91], [x, target, .92], .054, delta < .52 ? c.a : c.mid, .36);
      s.ball(x, h, -.91, .17, c.b, .58);
      s.ball(x, target, .92, .15, c.a, .58);
    }
    signal(s, line, .43 * t, c.b);
    box(0, .32, 0, 4.6, .27, .4, c.dark);
    box(0, .49, 0, .46 + 3.91 * (1 - delta / 2.49), .08, .27, c.a, .71);
  };

  scenes['codesign:Spdm Nonce Replay Guard'] = s => {
    const { c, t, box, wave, ring } = s;
    s.pad(0, .23, 0, 4.61, 2.17, c.gold);
    box(0, 1, 0, 1.66, 1.37, 1.25, c.dark);
    const lift = .48 * wave(.34 * t) ** 4;
    pin(s, 1, 0, 2.17 + lift, 0);
    ring(0, 1.58 + lift, 0, .59, .14, c.light, 0, PI / 2);
    box(0, 1.48 + lift, 0, 1.46, .19, .4, c.light);
    s.ball(0, 1.19, .66, .183, c.a, .73);
    box(0, .92, .65, .13, .32, .09, c.a, .74);
    for (let i = 0; i < 4; i++) {
      const z = (i - 1.5) * .47;
      const color = i === 1 ? c.hot : c.b;
      const line = [[-2.23, .73, z], [-.88, .73, z]];
      if (i === 1) line.push([-1.42, 1.48, z], [-2.22, 1.48, z]);
      else line.push([2.22, .73, z]);
      signal(s, line, t * .48 + i / 4, color);
      box(2.08, .46, z, .56, .39, .35, i === 1 ? c.mid : c.b);
    }
  };

  scenes['codesign:Ras Fault Graph Engine'] = s => {
    const { c, t, ball, rod, wave } = s;
    const nodes = [];
    const beat = s.beat || 0;
    for (let j = 0; j < 4; j++) {
      for (let i = 0; i < 4; i++) {
        const reached = beat >= (i + j) * .34;
        const active = reached ? .61 + .39 * wave(t * .59 - (i + j) / 8) : .05;
        const p = [(i - 1.5) * 1.33, .56 + .33 * ((i + j) % 3) + active * .85, (j - 1.5) * .91];
        const color = active > .48 ? c.hot : c.b;
        ball(...p, .19 + active * .1, color, .29 + .31 * active);
        if (i) rod(nodes[nodes.length - 1], p, .064, color, .24);
        if (j) rod(nodes[nodes.length - 4], p, .064, color, .24);
        if (i && j && i === j) signal(s, [nodes[nodes.length - 5], p], t * .51 - j / 4, c.hot);
        nodes.push(p);
      }
    }
    pin(s, 0, ...nodes[0]);
    pin(s, 1, ...nodes[5]);
    pin(s, 2, ...nodes[15]);
  };

  scenes['codesign:Serdes Eye Margin Engine'] = s => {
    const { c, t, wave, ring } = s;
    const beat = s.beat || 0;
    const x0 = (2.02 * wave(.29 * t) - 1.01) * (1 - ease((beat - 1.78) * 3));
    pin(s, 1, x0, 2.13, 0);
    pin(s, 2, x0, 1.23, 0);
    sides.forEach(d => {
      for (let j = 0; j < 2; j++) {
        const points = [];
        for (let i = 0; i <= 14; i++) {
          const x = (i - 7) * .32;
          points.push([x, 1.23 + d * .86 * cos(x * 1.42 + j * .28 * sin(t)), (j - .5) * .85]);
        }
        signal(s, points, t * .47 + d * .19, j ? c.a : c.b, .14);
        if (j === 1 && d < 0) pin(s, 0, ...points[0]);
      }
    });
    ring(x0, 1.23, 0, .23 + .59 * cos(x0 * 1.42), .059, c.white, .79, PI / 2);
    s.rod([x0, .19, 0], [x0, 2.29, 0], .044, beat >= 2 ? c.ice : c.hot, .57);
    s.pad(0, .21, 0, 4.74, 1.98, c.mid);
  };

  scenes['codesign:Robot Arm Kinematics'] = s => {
    const { c, t, wave, loop, rod, ball, box, cylinder } = s;
    // A two-link elbow follows the gripper between pickup stations.
    // Stop at each endpoint before releasing or closing the jaws.
    const cycle = loop(t * .18) * 2;
    const phase = Math.abs(cycle - 1);
    const progress = wave(Math.min(1, Math.max(0, (phase - .14) / .72)) / 2);
    const open = Math.max(0, 1 - Math.min(phase, 1 - phase) / .14);
    const shoulder = [-1.59, .76, 0];
    const wrist = [.72 + .49 * progress, 1.28 + .86 * sin(PI * progress), .59 - 1.18 * progress];
    const [x, y, z] = wrist;
    const dx = x - shoulder[0], dy = y - shoulder[1];
    const turn = Math.atan2(z, dx), distance = Math.hypot(dx, dy, z);
    const a = 1.51, b = 1.71;
    const angle = Math.asin(dy / distance) + Math.acos((a * a + distance * distance - b * b) / (2 * a * distance));
    const elbow = [shoulder[0] + a * cos(angle) * cos(turn), shoulder[1] + a * sin(angle), a * cos(angle) * sin(turn)];
    pin(s, 1, ...elbow);
    pin(s, 2, x, y - .68, z);
    cylinder(-1.59, .19, 0, .86, .34, c.dark);
    cylinder(-1.59, .43, 0, .62, .22, c.a, .31);
    for (const [a, b] of [[shoulder, elbow], [elbow, wrist]]) {
      rod(a, b, .245, c.light);
      sides.forEach(d => rod([a[0], a[1], a[2] + d * .25], [b[0], b[1], b[2] + d * .25], .063, c.a, .47));
    }
    for (const p of [shoulder, elbow, wrist]) {
      ball(...p, .346, c.dark);
      rod([p[0], p[1], p[2] - .33], [p[0], p[1], p[2] + .33], .234, c.mid);
      rod([p[0], p[1], p[2] + .32], [p[0], p[1], p[2] + .37], .136, c.b, .55);
    }
    box(x, y - .38, z, 1.03, .15, .34, c.mid);
    sides.forEach(d => box(x + d * (.33 + .13 * open), y - .68, z, .12, .54, .28, c.a, .27));
    s.pad(1.03, .21, 0, 2.41, 2.39, c.b);
    sides.forEach(d => s.ring(.965 - .245 * d, .23, .59 * d, .45, .038, c.gold, .42));
    box(x, y - .8, z, .54, .54, .54, c.b, .37);
  };

  scenes['codesign:Firmware Trace Compressor'] = s => {
    const { c, t, box, wave } = s;
    sides.forEach(d => {
      const z = d * .76;
      const k = wave(.41 * t + d / 4);
      if (d < 0) pin(s, 0, -1.88, .47 + k, z);
      else pin(s, 2, 1.1, 1.47 - k, z);
      s.chip(0, .77, z, 1.08, 1.31, 1.22, d > 0 ? c.b : c.a, k * .72);
      for (let i = 0; i < 7; i++) {
        const color = i === 4 ? c.hot : i < 4 ? c.a : c.b;
        box(-2.21 + .224 * i, .47 + k, z, .17, .67, .86, color, k * .19);
      }
      for (let i = 0; i < 3; i++) {
        const color = [c.a, c.hot, c.b][i];
        box(1.1 + .51 * i, 1.47 - k, z, .42, .67, .86, color, .28);
      }
      signal(s, [[-2.24, .88 + k, z], [0, 1.84, z], [2.22, 1.88 - k, z]], t * .45 + d / 4, c.ice);
    });
  };

  scenes['codesign:Power Telemetry Fusion'] = s => {
    const { c, t, box, wave } = s;
    s.pad(0, .24, 0, 4.67, 2.72, c.mid);
    for (let i = 0; i < 3; i++) {
      const z = (i - 1) * .84, color = [c.b, c.gold, c.hot][i];
      const points = [];
      for (let j = 0; j < 7; j++) {
        const dip = step(s) === 1 && i === 2 && j === 3;
        const h = dip ? .18 : .56 + .66 * wave(t * .48 - i / 3 - j * .23);
        const x = -2.02 + j * .36;
        box(x, .24 + h / 2, z, .24, h, .48, color, .28);
        points.push([x, .36 + h, z]);
        if (dip) pin(s, 1, x, .36 + h, z);
        if (i === 0 && j === 0) pin(s, 0, x, .36 + h, z);
      }
      points.push([1.44, 1.11, 0]);
      signal(s, points, t * .51 - i / 3, color);
    }
    hub(s, 1.51, .58, 0, .76, c.gold);
    const y = 1.46 + .23 * sin(t * 2.13);
    pin(s, 2, 1.51, y, 0);
    s.cylinder(1.51, y - .31, 0, .47, .83, c.light);
    s.ring(1.51, y, 0, .5, .064, c.a, .7);
    s.ball(1.51, y + .37, 0, .22, c.b, .59);
  };

  scenes['codesign:Ml Topk Command Engine'] = s => {
    const { c, t, box, wave } = s;
    const values = Array.from({ length: 9 }, (_, i) => wave(t * .314 - i * .37));
    const ranks = [...values].sort((a, b) => b - a);
    s.pad(0, .21, -.55, 4.72, 1.35, c.mid);
    values.forEach((v, i) => {
      const rank = ranks.indexOf(v);
      const x = (i - 4) * .482;
      const h = .27 + v * 1.46;
      if (i === 0) pin(s, 0, x, .21 + h, -.55);
      if (i === 5) pin(s, 1, x, .21 + h, -.55);
      const color = [c.gold, c.b, c.ice][rank] || c.dark;
      box(x, .21 + h / 2, -.55, .38, h, .91, color, .23);
      if (rank < 3) {
        const dst = (rank - 1) * 1.18;
        signal(s, [[x, .28 + h, -.55], [dst, 1.15 - rank * .24, 1.04]], .81 * t, color);
        s.chip(dst, .74 - rank * .24, 1.04, 1.02, .52, .82, color, .33);
      }
    });
  };

  scenes['codesign:Genomics Minimizer Stream Engine'] = s => {
    const { c, t, box, rod, ball } = s;
    const helix = [[], []];
    for (let i = 0; i < 15; i++) {
      const x = (i - 7) * .316;
      const a = i * .65 + 1.95 * t;
      sides.forEach((d, j) => {
        const pos = [x, 1.22 + .74 * d * cos(a), .74 * d * sin(a)];
        const color = j ? c.a : c.b;
        ball(...pos, .125, color, .43);
        rod(pos, [x, 1.22, 0], .057, [c.light, c.gold, c.ice, c.hot][(i + j) % 4]);
        helix[j].push(pos);
      });
    }
    helix.forEach(line => s.path(line, .068, c.mid));
    const x = 3.7 * s.wave(.28 * t) - 1.85;
    pin(s, 0, x, 2.22, 0);
    s.ring(x, 1.22, 0, 1, .081, c.white, .65, PI / 2, PI / 2);
    box(x, .16, 0, .63, .22, 1.23, c.a, .2);
  };

  scenes['codesign:Vibration Goertzel Monitor'] = s => {
    const { c, t, wave, box, ring, cylinder } = s;
    const y = 1.14 + .092 * sin(14 * t);
    s.rod([-1.44, y, -.72], [-1.44, y, .69], .91, c.mid);
    ring(-1.44, y, .71, .81, .089, c.light, 0, PI / 2);
    for (let i = 0; i < 5; i++) {
      const a = i * tau / 5 + 3.1 * t;
      s.rod([-1.44, y, .77], [-1.44 + .66 * cos(a), y + .66 * sin(a), .77], .104, c.dark);
    }
    s.ball(-1.44, y, .79, .21, c.hot, .55);
    for (let i = 0; i < 4; i++) {
      const x = .12 + i * .64;
      const h = .53 + (i === 2 ? 1.68 : .87) * wave(.74 * t - i * .41);
      if (i === 0) pin(s, 1, x, h, 0);
      if (i === 2) pin(s, 2, x, h, 0);
      cylinder(x, h / 2, 0, .266, h, c.dark);
      ring(x, h, 0, .24, .053, i === 2 ? c.hot : c.b, .64);
      box(x, .23, 0, .54, .19, 1.35, c.light);
    }
  };

  scenes['codesign:Coherent Snoop Filter'] = s => {
    const { c, t, box, wave } = s;
    hub(s, 0, .39, 0, .81, c.gold);
    for (let i = 0; i < 4; i++) {
      const x = i % 2 ? 1.78 : -1.78, z = i < 2 ? -.91 : .91;
      const h = .55 + .4 * wave(t * .38 - i / 4);
      const match = step(s) === 2 ? i === 3 : h > .82;
      if (i === 0) pin(s, 0, x, h + .35, z);
      if (i === 3) pin(s, 2, x, h + .35, z);
      const color = match ? c.a : c.mid;
      s.chip(x, h, z, 1.25, .71, 1.11, color, match ? .46 : 0);
      box(0, .86 + .32 * i, 0, 1.17, .25, .93, match ? c.b : c.light, match ? .32 : 0, t * .47 + i * .2);
      if (match) signal(s, [[0, .86 + .32 * i, 0], [x, h + .36, z]], t * .83, c.a);
    }
  };

  scenes['codesign:GPU Tile Mask Compactor'] = s => {
    const { c, t, box, wave } = s;
    s.pad(-1.27, .24, 0, 2.33, 2.96, c.mid);
    s.pad(1.65, .24, 0, 1.27, 2.96, c.gold);
    for (let j = 0; j < 5; j++) {
      const z = (j - 2) * .55;
      const color = j % 2 ? c.b : c.a;
      const h = .48 + wave(t * .39 - j / 5);
      if (j === 2) pin(s, 1, 0, h + .43, z);
      for (let i = 0; i < 4; i++) {
        const active = i % 2 === j % 2;
        const x = -2.06 + .52 * i;
        box(x, .44, z, .46, .36, .45, active ? color : c.dark, active ? .32 : 0);
        if (active) {
          const dst = 1.39 + .52 * Math.floor(i / 2);
          signal(s, [[x, .64, z], [0, h + .43, z], [dst, .64, z]], t * .49 - i / 4, color, .097);
          box(dst, .44, z, .46, .36, .45, color, .48);
        }
      }
    }
  };

  scenes['codesign:Pcie Completion Reorder Engine'] = s => {
    const { t, c, box, wave } = s;
    [2, 4, 1, 3, 0].forEach((k, i) => {
      const z = (i - 2) * .64, dst = (k - 2) * .64;
      const color = [c.hot, c.a, c.ice, c.gold, c.b][k];
      const y = .94 + k * .29;
      if (k === 2) pin(s, 1, 0, y, (z + dst) / 2);
      box(-1.98, .49, z, .92, .64, .47, color, .31);
      box(1.98, .49, dst, .92, .64, .47, color, .31);
      const line = [[-1.98, .89, z], [-.88, y, z], [.88, y, dst], [1.98, .89, dst]];
      signal(s, line, .38 * t - k / 5, color, .151);
      box(0, y, (z + dst) / 2, .48, .23, .38, color, wave(.38 * t - k / 5));
    });
  };


  // AI acceleration
  scenes['ai:Quantized Matmul, End to End'] = s => {
    const { t, c, box, wave, rod } = s;
    const beat = s.beat || 0;
    const sum = ease((beat - 1.66) * 1.74) - ease((beat - 2.76) * 4);
    // Weight and activation tiles meet in the middle. Quantized results
    // propagate diagonally across a second, wider matrix below them.
    s.pad(0, .24, 0, 3.47, 3.26, c.light);
    for (let j = 0; j < 5; j++) {
      const z = (j - 2) * .59;
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * .61;
        const pulse = wave(.41 * t - (j + i) / 9) ** 4;
        const h = .27 + .42 * pulse + sum * (.21 + .13 * ((i + j) % 3));
        const y = 1.68 + pulse * .43 + .27 * sum;
        const color = (i + j) % 2 ? c.a : c.b;
        box(x, .24 + h / 2, z, .54, h, .51, pulse + sum > .84 ? c.gold : c.mid, pulse * .42);
        box(x, y, z, .44, .24, .41, color, .18 + pulse * .48);
        rod([x, .24 + h, z], [x, y, z], .032, color, .38);
        if (pulse > .46) s.packet([[x, y, z], [x, .24 + h, z]], t * .77 - (j + i) / 9, .098, c.white);
        if (i === 2 && j === 2) pin(s, 1, x, y, z);
        if (i === 4 && j === 4) pin(s, 2, x, .24 + h, z);
      }
      sides.forEach(d => {
        const color = d < 0 ? c.a : c.b;
        const y = .66 + .73 * wave(t * .41 - j / 9);
        if (d < 0 && j === 1) pin(s, 0, d * 2.14, y + .4, z);
        box(d * 2.14, y, z, .62, .71, .47, c.dark);
        box(d * 2.14, y + .4, z, .58, .1, .44, color, .56);
        signal(s, [[d * 2.14, y + .41, z], [d * 1.2, 1.68, z]], t * .51 - j / 5, color, .093);
      });
    }
  };

  scenes['ai:2:4 Structured Sparsity'] = s => {
    const { c, t, box, wave } = s;
    const pairs = [[0, 3], [1, 2], [0, 2], [1, 3]];
    const beat = s.beat || 0;
    for (let j = 0; j < 4; j++) {
      const z = .75 * (j - 1.5);
      const pulse = ease((beat - .91 - j * .09) / .77) - ease((beat - 2.68) / .32);
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * 1.16;
        const lane = pairs[j].indexOf(i);
        const color = lane === 0 ? c.a : c.b;
        box(x, .29, z, 1.06, .33, .66, lane < 0 ? c.dark : color, .26);
        if (lane < 0) {
          s.ring(x, .467, z, .16, .03, c.mid, step(s) === 1 ? .62 : 0);
          continue;
        }
        const y = .86 + pulse + .17 * wave(t * .53 - j / 4);
        const dst = x + ((lane - .5) * 1.14 - x) * pulse;
        if (j === 3 && lane === 1) pin(s, 2, dst, y, z);
        box(dst, y, z, .92, .43, .6, color, .32);
        s.rod([x, .46, z], [dst, y, z], .055, c.ice, .43);
        box(dst, y + .24, z, .22 + i * .17, .06, .13, c.white, .59);
      }
    }
  };

  scenes['ai:LLM Top-K Sampler'] = s => {
    const { c, t, box, wave, ball } = s;
    const beat = s.beat || 0;
    const selected = 1;
    const picked = beat >= 2;
    for (let i = 0; i < 9; i++) {
      const fade = 1 - .62 * (ease((beat - .88) * 3) - ease((beat - 2.65) * 3));
      const h = (.32 + (8 - i) * .183 + .13 * wave(.53 * t - i / 9)) * (i < 3 ? 1 : fade);
      const x = (i - 4) * .52;
      const color = i < 3 ? [c.gold, c.b, c.a][i] : c.mid;
      box(x, h / 2, -.42, .43, h, 1.15, color, i < 3 && beat >= 1 ? .42 : .12);
      if (i === 8) pin(s, 0, x, h, -.42);
      if (i < 3) {
        if (i === 1) pin(s, 1, x, h + .25, -.42);
        ball(x, h + .25, -.42, picked && selected === i ? .175 : .108, color, .61);
        const line = [[x, h + .25, -.42], [x, h + .25, .86], [.69, .89, .86]];
        if (picked && selected === i) signal(s, line, (beat - 2) * 2.2, color, .165);
        else s.path(line, .032, c.mid);
      }
    }
    hub(s, .69, .37, .86, .7, c.gold);
    if (picked) ball(.69, .98, .86, .29, c.b, .53);
  };

  scenes['ai:Kogge-Stone Scan'] = s => prefix(s, 4, 8, true);

  scenes['ai:Activation SFU (CORDIC)'] = s => {
    const { c, t, box, wave, ring, ball } = s;
    const phase = .46 * t;
    const curve = [];
    for (let i = 0; i < 14; i++) {
      const x = (i - 6.5) * .228 - .81;
      const y = 1.26 + .85 * Math.tanh((x + .81) * (1.09 + wave(t * .29)));
      box(x, y / 2, -.44, .18, y, .74, i < 7 ? c.mid : c.a, .21);
      curve.push([x, y, .23]);
    }
    signal(s, curve, phase, c.b);
    pin(s, 0, ...curve[0]);
    pin(s, 2, ...curve[13]);
    ring(1.62, 1.23, .23, .79, .097, c.light, 0, PI / 2);
    ring(1.62, 1.23, .23, .65, .037, c.a, .68, PI / 2);
    const tip = [1.62 + .68 * cos(phase * tau), 1.23 + .68 * sin(phase * tau), .33];
    pin(s, 1, ...tip);
    s.rod([1.62, 1.23, .33], tip, .072, c.gold, .4);
    ball(...tip, .137, c.b, .62);
    s.pad(0, .2, 0, 4.89, 1.94, c.mid);
  };

  scenes['ai:Sampling Entropy (Philox)'] = s => {
    const { c, t, wave, box, ball, ring } = s;
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 1.15;
      const color = i % 2 ? c.a : c.b;
      hub(s, x, .28, 0, .53, color);
      for (let j = 0; j < 6; j++) {
        const a = 1.28 * t + j * tau / 6 + i;
        const y = .75 + 1.27 * wave(.38 * t + i * .53 + j * .618);
        const pos = [x + .37 * cos(a), y, 1.09 * sin(a)];
        if (i === 1 && j === 1) pin(s, 1, ...pos);
        if (i === 3 && j === 3) pin(s, 2, ...pos);
        if (j % 2) ball(...pos, .16, color, .42);
        else box(...pos, .29, .29, .29, c.light, .16, a);
      }
      ring(x, 1.31, 0, .99, .039, color, .38, PI / 2, PI / 2);
    }
  };

  scenes['ai:The GPU/SIMT substrate'] = s => {
    const { c, t, box, wave } = s;
    s.pad(0, .23, 0, 4.88, 3.11, c.a);
    for (let j = 0; j < 6; j++) {
      const z = (j - 2.5) * .46;
      const h = .61 + .52 * wave(.44 * t - j / 6);
      if (j === 1) pin(s, 0, -1.86, .25 + h, z);
      const dest = (j * 5 % 6 - 2.5) * .46;
      const color = j % 2 ? c.a : c.b;
      box(-1.86, .23 + h / 2, z, .81, h, .39, c.mid);
      box(-1.86, .25 + h, z, .8, .1, .39, color, .45);
      box(1.86, .75, dest, .81, 1.07, .39, c.dark);
      box(1.86, 1.33, dest, .8, .1, .39, color, .6);
      signal(s, [[-1.86, .34 + h, z], [-.68, 1.53, z], [.68, 1.53, dest], [1.86, 1.43, dest]], .46 * t - j / 6, color);
    }
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * .56;
      s.chip(x, .75, 0, .47, .83, 2.34, c.a, .43 * wave(.46 * t - i / 4));
    }
  };
})();
