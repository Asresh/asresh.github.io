/* Kinetic diagrams for verification and computer architecture. */
(function () {
  'use strict';
  const scenes = window.ProjectScenes;
  const tau = Math.PI * 2;
  const { cos, sin } = Math;
  const verify = (title, draw, ...args) => { scenes['verification:' + title] = s => draw(s, ...args); };
  const arch = (title, draw, ...args) => { scenes['comparch:' + title] = s => draw(s, ...args); };

  // Labels on moving parts follow the same world-space motion as the geometry.
  function track(s, step, x, y, z) {
    if (!s.focus || Math.floor(s.beat) !== step) return;
    s.focus[0] = x;
    s.focus[1] = y;
    s.focus[2] = z;
  }

  function lane(s, points, phase, color, width = .04, size = .124) {
    s.path(points, width, color, .21);
    s.packet(points, phase, size, color);
  }

  // A shadow stack follows the device through each split and reconvergence.
  function stacks(s, shadow) {
    const { box, ball, pad, t, c, wave } = s;
    const n = shadow ? 2 : 1;
    const w = shadow ? 1.62 : 2.48;
    const beat = s.beat ?? 0;
    const split = .19 * wave(t * .38) + .81 * wave(beat / 3);
    if (shadow) {
      track(s, 0, -1.42, 1.487 + .63 * split, 0);
      track(s, 1, 0, 1.18 + split, 1.128 + .292 * split);
      track(s, 2, 1.42, 1.487 + .63 * split, 0);
    } else {
      track(s, 1, 0, 1.487 + .63 * split, 0);
    }
    for (let k = 0; k < n; k++) {
      const x = shadow ? (k - .5) * 2.84 : 0;
      const col = k ? c.gold : c.a;
      pad(x, .23, 0, w + .48, 2.32, col);
      for (const side of [-1, 1]) {
        for (const z of [-.91, .91]) {
          const xx = x + side * (w / 2 + .086);
          s.cylinder(xx, 1.11, z, .054, 1.78, c.mid);
          ball(xx, 2.04, z, .082, col, .65);
        }
      }
      for (let i = 0; i < 4; i++) {
        const y = .45 + i * (.29 + .21 * split);
        const a = wave(t * .52 - i * .17);
        box(x, y, 0, w, .205, 1.72, c.dark);
        box(x, y + .105, 0, w * .94, .057, 1.62, i === 3 ? col : c.mid, .12);
        for (let b = 0; b < 4; b++) {
          // The two halves run separately until the final merge restores all lanes.
          const lit = i < 3 ? (i + b) % 3 !== 0 : beat > 2 || b % 2 === Math.floor(beat);
          box(x + w * (b - 1.5) * .212, y, .875, .158 * w, .082, .044,
            lit ? col : c.mid, lit ? .23 + a * .72 : 0);
        }
      }
      for (let i = 0; i < 6; i++) {
        box(x + w * (i - 2.5) * .14, 1.468 + split * .63, 0, w * .09, .068, 1.15,
          i % 3 === 0 ? c.light : c.ink, .12);
      }
    }
    for (const d of [-1, 1]) {
      const y = shadow ? .68 : .35;
      const z = d * (1.128 + .292 * split);
      const h = shadow ? 1.18 + split : 1.1 + 1.15 * split;
      const turn = shadow ? 2.448 : 1.88;
      lane(s, [[-2.448, y, 0], [-turn, y, z], [-.42, h, z], [.42, h, z], [turn, y, z], [2.448, y, 0]],
        beat / 3, d > 0 ? c.b : c.ice, .042, .152);
    }
  }

  // ROB slots move vertically on completion. The two hands mark allocate and retire.
  function reorder(s) {
    const { t, p, c, box, cylinder, ring, rod, ball, wave, loop } = s;
    // Slots 8 and 9 have one and two stripes. The second completes first.
    const phase = .357 + (s.beat ?? 0) / 3;
    const at = (q, y, r = 1) => [1.97 * r * cos(tau * q), y, 1.186 * r * sin(tau * q)];
    cylinder(0, .28, 0, .93, .5, c.dark);
    ring(0, .52, 0, .79, .065, c.gold, .32);
    cylinder(0, .98, 0, .655, .91, c.mid);
    for (let i = 0; i < 3; i++) ring(0, .78 + i * .24, 0, .67, .043, c.a, .24);
    cylinder(0, 1.56, 0, .78, .23, c.ink);
    cylinder(0, 1.703, 0, .57, .084, c.a, .36);
    ring(0, 1.79, 0, .35, .041, c.light, .34);
    ball(0, 1.792, 0, .218, c.white, .78);
    for (let i = 0; i < 16; i++) {
      const q = i / 16;
      const a = loop(phase - q);
      const completion = i === 8 ? .418 : i === 9 ? .154 : .17 + (i * 7 % 5) * .059;
      const done = a > completion;
      const busy = a < .67;
      const rise = wave(Math.min(.5, a * 9));
      const settle = wave(Math.max(0, Math.min(.5, (a - completion) * 8)));
      const retire = wave(Math.max(0, Math.min(.5, (a - .616) * 9.26)));
      const lift = .35 + rise * (.35 + (1 - settle) * (.47 + wave(a * 2.5) * .36)) * (1 - retire);
      const color = !busy ? c.mid : done ? c.a : c.b;
      // Use the ellipse normal so neighboring keys leave a consistent gap.
      const angle = -Math.atan2(1.97 * sin(tau * q), 1.186 * cos(tau * q));
      const depth = .264 + .278 * Math.abs(sin(tau * q));
      rod(at(q, .13), at(q + 1 / 16, .13), .084, c.mid);
      box(...at(q, lift / 2 + .148), .579, lift, depth, c.dark, 0, angle);
      box(...at(q, lift + .18), .593, .114, depth + .012, color, busy ? .42 : 0, angle);
      if (i === 8 || i === 9) {
        const [x, y, z] = at(q, lift + .248);
        const offset = i === 9 ? .072 : 0;
        for (const d of i === 9 ? [-offset, offset] : [0]) {
          box(x + d * sin(angle), y, z + d * cos(angle), .418, .049, .086, c.ink, 0, angle);
        }
        track(s, i - 8, x, y, z);
        if (i === 8) track(s, 2, x, y, z);
        else if ((s.beat ?? 0) > 2.54) track(s, 2, x, y, z);
        ring(x, y + .099 + .046 * wave(t * .55), z, .281, .019, c.gold, .56);
      } else {
        ball(...at(q, lift + .25), .062, busy ? c.white : c.ink, busy ? .58 : 0);
      }
    }
    for (const offset of [0, -.67]) {
      const tip = at(phase + offset, 2.09 + p * .12, .97);
      const color = offset ? c.a : c.b;
      rod([0, 1.86, 0], tip, .049, color, .57);
      ball(...tip, .141, color, .81);
    }
  }

  // Balanced tournaments, either mirrored bid/ask books or a single index reduction.
  function reduction(s, paired) {
    const { t, c, box, ball, cylinder, pad, wave } = s;
    const beat = s.beat ?? 0;
    for (const sign of paired ? [-1, 1] : [0]) {
      const z = sign * .79;
      const col = sign === 1 ? c.b : c.a;
      const offers = sign === 1;
      const prices = offers ? [108, 103, 109, 106, 105, 101, 102, 107] :
        [95, 99, 92, 96, 99, 91, 93, 98];
      const wins = (a, b) => offers ? prices[a] <= prices[b] : prices[a] >= prices[b];
      pad(0, .22, z, 4.84, paired ? 1.24 : 2.49, col);
      let entrants = [];
      for (let i = 0; i < 8; i++) {
        const x = (i - 3.5) * .564;
        const value = prices[i] - (offers ? 100 : 90);
        const height = .152 + .067 * value;
        const win = wins(i, i ^ 1);
        box(x, .22 + height / 2, z, .439, height, paired ? .715 : 1.4, win ? col : c.mid, win ? .24 : 0);
        box(x, height + .25, z, .37, .063, paired ? .547 : 1.23, win ? c.white : c.dark, win ? .36 : 0);
        entrants.push({ index: i, pos: [x, height + .27, z] });
      }
      // Recompute the winner at every fork, carrying the original lane index.
      for (let level = 0; level < 3; level++) {
        const next = [];
        for (let i = 0; i < entrants.length; i += 2) {
          const a = entrants[i];
          const b = entrants[i + 1];
          const winner = wins(a.index, b.index) ? a : b;
          const top = [(a.pos[0] + b.pos[0]) * .5, 1.16 + level * .54, z];
          const live = Math.floor(beat) === level;
          for (const entry of [a, b]) {
            const active = entry === winner;
            s.rod(entry.pos, top, active ? .057 : .033, active ? col : c.mid, active ? .47 : 0);
            if (active) {
              s.packet([entry.pos, top], live ? beat : t * .41 - level * .14, live ? .151 : .088, c.white);
            }
          }
          if (level < 2) ball(...top, .158, live ? col : c.light, live ? .58 : .15);
          next.push({ index: winner.index, pos: top });
        }
        entrants = next;
      }
      const r = .272 + .061 * wave(t * .76);
      cylinder(0, 2.24, z, r, .229, c.gold, .38);
      s.ring(0, 2.37, z, r * .74, .034, c.white, .93);
      if (!paired) {
        for (const side of [-1, 1]) lane(s, [[0, 2.24, 0], [side * 1.26, 1.92, .92], [side * 2.18, .34, .92]], t * .76, c.b);
      }
    }
  }

  function sorting(s, network) {
    const { box, c, t, pad, wave } = s;
    pad(0, .228, 0, 4.98, 3.05, c.a);
    // Successive compare/exchange stages with a raised crossover for each swap.
    const steps = [[3, 1, 4, 2], [1, 3, 4, 2], [1, 2, 4, 3], [1, 2, 3, 4]];
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        const value = steps[i][j];
        const col = [c.a, c.b, c.ice, c.gold][value - 1];
        const x = network ? (i - 1.5) * 1.34 : (j - 1.5) * 1.27;
        const z = network ? (j - 1.5) * .719 : (i - 1.5) * .77;
        const stage = Math.floor(s.beat ?? 0);
        const h = .21 + value * .257 + wave(t * .5 - i / 4) * .123;
        box(x, .23 + h / 2, z, .77, h, .458, c.dark);
        box(x, .27 + h, z, .79, .116, .482, col, .24 + wave(.5 * t - i / 4) * .21 + (i === stage + 1 ? .286 : 0));
        if (i === 3) continue;
        const k = steps[i + 1].indexOf(value);
        const nextY = .55 + value * .257 + wave(t * .5 - (i + 1) / 4) * .123;
        const end = network ? [x + 1.34, nextY, (k - 1.5) * .719] : [(k - 1.5) * 1.27, nextY, z + .77];
        const mid = [(x + end[0]) / 2, h + (j > k ? .946 : .5), (z + end[2]) / 2];
        const start = [x, h + .34, z];
        const path = [start, mid, end];
        s.path(path, stage === i ? .052 : .027, col, stage === i ? .56 : .11);
        if (stage === i) s.packet(path, s.beat ?? 0, .142, c.white);
        if (i === 0 && value === 3) track(s, 0, ...start);
        if (i === 1 && value === 2) track(s, 1, ...mid);
        if (i === 2 && value === 4) track(s, 2, ...end);
      }
    }
  }

  function scan(s, sequential) {
    const { t, c, pad, box, wave } = s;
    const dx = .603;
    pad(0, .217, 0, 5, 2.86, c.gold);
    for (let j = 0; j < 8; j++) {
      const x = (j - 3.5) * dx;
      const h = .162 * (j + 1);
      const total = (s.beat ?? 0) > 2 ? wave((s.beat - 2) - j / 8) : 0;
      box(x, .22 + h / 2, .945, .487, h, .615, c.a, .19 + .526 * total);
      box(x, .235 + h, .945, .41, .07, .428, c.light, .25);
      for (let i = 0; i < 3; i++) {
        const col = [c.b, c.gold, c.a][i];
        const skip = 1 << i;
        const depth = -.04 - i * .531;
        const y = .427 + i * .792;
        box(x, y, depth, .36, .207, .342, j >= skip ? col : c.mid, .332);
        if (i) s.rod([x, y, depth], [x, y - .792, depth + .531], .029, c.mid);
        if (j >= skip) {
          const from = [x - dx * skip, y - (i ? .792 : 0), depth + (i ? .531 : 0)];
          const live = Math.floor(s.beat ?? 0) === i;
          lane(s, [from, [x, y, depth]], t * .54 - .308 * i, col, live ? .059 : .032, live ? .132 : .072);
        }
      }
      if (sequential && j < 7) lane(s, [[x, h + .35, .945], [x + dx, h + .462, .945]], t * .51 - j / 8, c.ice);
      if (!sequential) s.rod([x, h + .226, .945], [x, 2.01, -1.102], .026, c.light, .16);
    }
  }

  // Lane fan-in. A bank serializes contenders while a cache line combines its requesters.
  function fan(s, banks, checker) {
    const { c, box, t, wave, pad, chip, ring } = s;
    const n = banks ? 4 : 2;
    const map = banks ? [0, 2, 1, 2, 3, 2, 0, 1] : [0, 0, 0, 1, 0, 1, 1, 1];
    const colors = banks ? [c.a, c.ice, c.gold, c.hot] : [c.a, c.b];
    const served = [0, 0, 0, 0];
    const at = j => (j - (n - 1) / 2) * (4.56 / n);
    pad(0, .215, 1.13, 4.86, .72, c.mid);
    for (let i = 0; i < 8; i++) {
      const j = map[i];
      const x = (i - 3.5) * .558;
      const phase = t * .386 - (banks ? i * .125 : 0);
      const col = colors[j];
      const h = .48 + wave(phase + .47) * .37;
      box(x, .13 + h / 2, 1.13, .384, h - .16, .47, c.dark);
      box(x, h, 1.13, .419, .129, .505, col, .45);
      const joint = [at(j), banks ? 1.1 + (i % 3) * .28 : 1.34, -.42];
      const route = [[x, h, 1.13], [x, h + .34, .588], joint];
      if (i === 0) track(s, 0, x, h + .069, 1.13);
      if (i === 3) track(s, 1, ...joint);
      if (banks) {
        route.push([at(j), 1.22, -1.076]);
        // A heavily contested bank has three distinct turns per service window.
        const row = served[j]++;
        s.path(route, .039, col, .241);
        if (Math.floor(s.loop(t * .35) * 3) === row) s.packet(route, t * 1.05, .153, col);
      } else {
        // Four lanes merge at a common node. Only one packet leaves each node.
        s.path(route, .041, col, .25);
        if (s.loop(phase) < .648) s.packet(route, s.loop(phase) / .648, .141, col);
      }
    }
    for (let j = 0; j < n; j++) {
      const x = at(j);
      const v = wave(t * .386 - (banks ? j * .25 : 0));
      const col = colors[j];
      const w = 4.06 / n;
      if (!banks) {
        const route = [[x, 1.34, -.42], [x, 1.22, -1.076]];
        s.rod(...route, .071, col, .354);
        s.ball(...route[0], .146, col, .415);
        const phase = s.loop(t * .386);
        if (phase >= .648) s.packet(route, (phase - .648) / .352, .203, c.white);
      }
      pad(x, .217, -1.076, w + .09, 1.08, col);
      for (let k = 0; k < (banks ? 3 : 1); k++) {
        box(x, .33 + k * .266, -1.076, w * .93, .23, .883, k === 1 ? col : c.mid, .087);
      }
      chip(x, banks ? 1.009 : .793, -1.076, w, banks ? .408 : .753, .961, col, .21 + .41 * v);
      if (checker) {
        const y = 1.694 + v * .462;
        if (j === n - 1) track(s, 2, x, y, -1.076);
        ring(x, y, -1.076, .276, .063, col, .58, Math.PI / 2);
        s.ball(x, y, -1.076, .139, c.white, .93);
      } else {
        for (let k = 0; k < (banks ? 3 : 6); k++) {
          const b = wave(t * .52 + k * .17 + j);
          box(x + (k - (banks ? 1 : 2.5)) * .282, 1.4 + .33 * b, -1.076, .193, .41 + .66 * b, .544, col, .31);
        }
      }
    }
  }

  function mac(s) {
    const { box, c, pad, t, wave, cylinder, ring } = s;
    pad(0, .21, 0, 2.33, 2.33, c.gold);
    cylinder(0, .36, 0, 1.024, .277, c.mid);
    for (let i = 0; i < 5; i++) {
      const v = wave(t * .41 - .075 * i);
      const y = .62 + i * (.209 + .065 * v);
      cylinder(0, y, 0, .86, .181, c.dark);
      ring(0, y, 0, .86, .047, i % 2 ? c.a : c.b, .16 + .72 * v);
    }
    for (const side of [-1, 1]) {
      const col = side > 0 ? c.a : c.b;
      pad(side * 1.94, .218, 0, .99, 2.727, col);
      const inputs = side < 0 ? 3 : 4;
      for (let i = 0; i < inputs; i++) {
        const z = (i - (inputs - 1) / 2) * .638;
        const h = .648 + wave(.41 * t - i * .25) * .75;
        if (side < 0 && i === 1) track(s, 0, side * 1.94, h + .29, z);
        box(side * 1.94, .218 + h / 2, z, .818, h, .514, c.mid);
        box(side * 1.94, .261 + h, z, .857, .099, .521, col, .39);
        lane(s, [[side * 1.94, .261 + h, z], [side * 1.38, 1.96, z * .73], [0, 2.19, 0]], .41 * t - i * .25, col);
      }
    }
    // Two existing values plus twelve products, shown on an accumulation rail.
    const dots = 2 + Math.floor(Math.min(1, Math.max(0, (s.beat ?? 0) - 1)) * 12);
    for (let i = 0; i < 14; i++) {
      const x = (i % 7 - 3) * .281;
      const y = .408 + Math.floor(i / 7) * .296;
      const color = i < 2 ? c.gold : i < dots ? c.a : c.mid;
      s.ball(x, y, 1.078, .111, color, i < dots ? .566 : 0);
    }
    track(s, 2, .277, .704, 1.078);
    s.ball(0, 2.19, 0, .221 + .083 * wave(.82 * t), c.white, .79);
    ring(0, 2.184, 0, .451, .053, c.gold, .54, t * 1.3);
  }

  function systolic(s) {
    const { c, box, pad, t, wave, ball } = s;
    pad(.33, .218, .155, 4.24, 2.976, c.mid);
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) + .33;
      const z = (i - 1.5) * .713 + .155;
      box(x, .745, -1.452, .756, .812, .278, c.b, .52);
      box(-2.116, .745, z, .549, .812, .489, c.a, .52);
      for (let j = 0; j < 4; j++) {
        // A row operand and a column operand both reach tile (i,j) on tick i+j+1.
        const phase = t * .337 - (i + j + 1) / 8;
        const v = wave(phase + .5);
        const zj = (j - 1.5) * .713 + .155;
        const h = .304 + 1.073 * v;
        if (i === 3 && j === 3) track(s, 2, x, .411 + h, zj);
        box(x, .22 + h / 2, zj, .837, h, .571, c.dark);
        box(x, .227 + h, zj, .85, .129, .59, v > .5 ? c.a : c.mid, v * .424);
        box(x, .322 + h, zj, .575, .079, .369, c.gold, v * .64);
        ball(x, .411 + h, zj, .075 + .053 * v, c.white, .6);
      }
      const tick = 8 * s.loop(t * .337 - i / 8);
      if (tick <= 4.36) {
        const y = 1.23 + Math.min(1, tick) * .748;
        ball(-2.17 + tick, y, z, .142, c.a, .896);
        ball(x, y + .069, Math.max(-1.526, -1.6275 + tick * .713), .14, c.b, .881);
      }
    }
  }

  verify('UVM SIMT Reconvergence-Stack Verification', stacks, true);
  verify('BBO Top-of-Book Reduction-Tree', reduction, true);
  verify('Bitonic Sorting-Network Verification', sorting, true);
  verify('Parallel Prefix-Sum (Scan) Verification', scan, true);
  verify('Bank-Conflict Serializer Verification', fan, true, true);
  verify('Memory-Coalescing Unit Verification', fan, false, true);
  verify('Tensor-Core MAC Verification', mac);
  arch('Reorder Buffer — Precise Out-of-Order', reorder);
  arch('Output-Stationary Systolic Array', systolic);
  arch('SIMT Reconvergence (PDOM) Stack', stacks, false);
  arch('GPU Memory-Coalescing Unit', fan, false, false);
  arch('Shared-Memory Bank-Conflict Serializer', fan, true, false);
  arch('Argmax / Argmin Reduction Tree', reduction, false);
  arch('Pipelined Bitonic Sorting Network', sorting, false);
  arch('Kogge-Stone Prefix-Sum (Scan)', scan, false);

  function core(s) {
    const { c, box, chip, t, wave, pad } = s;
    const lift = wave(t * .264);
    pad(0, .21, 0, 4.93, 3.015, c.gold);
    chip(0, .48, 0, 2.932, .538, 2.432, c.mid);
    for (const side of [-1, 1]) {
      for (let i = 0; i < 9; i++) {
        box(side * 1.629, .358, (i - 4) * .238, .325, .133, .105, c.gold);
      }
      for (let i = 0; i < 3; i++) {
        const z = (i - 1) * .857;
        chip(side * 2.099, .576, z, .504, .701, .682, c.b, .22);
        const path = [[side * 2.099, .942, z], [side * 1.794, 1.32 + lift * .5, z], [side * .919, 1.32 + lift, z]];
        lane(s, side < 0 ? path : path.reverse(), t * .69 - i / 3, c.b);
      }
    }
    const y = .916 + lift;
    track(s, 1, -.581, y + .399, -.25);
    pad(0, y, 0, 2.672, 2.221, c.a);
    chip(-.581, y + .196, -.25, 1.171, .397, 1.183, c.a, .334);
    for (let i = 0; i < 4; i++) {
      box(.196 + i * .263, y + .137, -.25, .205, .274, 1.121, i % 2 ? c.mid : c.gold);
    }
    for (let i = 0; i < 8; i++) {
      box((i - 3.5) * .296, y + .163, .626, .232, .324, .491, c.b, wave(t * .5 - i / 8) * .67);
    }
  }

  function stages(s, count, outputs, feedback) {
    const { c, pad, chip, box, t, wave } = s;
    const step = 4.87 / count;
    const route = [];
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * step;
      const col = [c.a, c.ice, c.b, c.gold, c.a][i];
      const h = .551 + .677 * wave(t * .493 - i / count);
      pad(x, .218, 0, step - .09, 2.77, col);
      chip(x, .218 + h / 2, -.167, step * .79, h, 1.816, col, .22);
      for (let j = 0; j < outputs; j++) {
        const dx = step * .79 * ((j + .5) / outputs - .5);
        const v = wave(.49 * t - j / outputs - i / count);
        box(x + dx, .524 + v * .393, 1.007, step * .567 / outputs, .594 + v * .782, .338, col, .31);
      }
      route.push([x, h + .41, -.167]);
    }
    lane(s, route, .493 * t, c.white, .051, .163);
    if (feedback) {
      const arc = [route[count - 1], [1.584, 2, -1.053], [0, 2.365, -1.053], [-1.584, 2, -1.053], route[0]];
      lane(s, arc, t * .428, c.gold, .065, .189);
    }
  }

  function arithmetic(s, count, symbol, flags, steps) {
    const { c, pad, box, t, wave } = s;
    for (const side of [-1, 1]) {
      const col = side === -1 ? c.a : c.b;
      pad(side * 1.77, .227, 0, 1.348, 2.56, col);
      for (let i = 0; i < count; i++) {
        const z = (i - (count - 1) / 2) * 2.265 / count;
        const v = wave(t * .475 + i / count + side * .14);
        const h = .525 + .831 * v;
        box(side * 1.77, .23 + h / 2, z, 1.067, h, 1.841 / count, c.mid);
        box(side * 1.77, .267 + h, z, 1.108, .111, 1.941 / count, col, .486);
        if (!(i % 2)) lane(s, [[side * 1.77, .312 + h, z], [0, 1.132, 0]], t * .475 + i / count, col);
      }
    }
    const a = symbol === 'multiply' ? Math.PI / 4 : 0;
    const y = 1.26 + .489 * wave(t * .468);
    for (let i = 0; i < steps; i++) {
      const h = y / steps;
      box(0, h * (i + .5), 0, 1.446, h * .841, 1.446, i % 2 ? c.ink : c.dark, 0, steps > 3 ? .16 * sin(t + i) : 0);
    }
    box(0, y, 0, 1.55, .157, 1.55, c.gold);
    box(0, y + .103, 0, 1.429, .095, 1.429, c.ink);
    box(0, y + .192, 0, .919, .094, .153, c.white, .73, a);
    if (symbol === 'divide') {
      for (const z of [-.372, .372]) s.ball(0, y + .19, z, .109, c.b, .69);
    } else {
      const len = symbol === 'float' ? .141 + .741 * wave(t * .416) : .913;
      box(0, y + .204, 0, .153, .095, len, c.white, .73, a);
    }
    for (let i = 0; i < flags; i++) {
      const x = ((i + .5) / flags - .5) * 1.539;
      const v = wave(t * .487 - i / flags);
      s.cylinder(x, .335 + .35 * v, 1.136, .523 / flags, .654 + .68 * v, i % 2 ? c.b : c.a, .36);
    }
  }

  arch('Single-Cycle RV32I Core', core);
  arch('Classic 5-Stage Pipelined RV32I Core', stages, 5, 2, true);
  arch('RV32I Decoder + Immediate Gen', stages, 2, 7, false);
  arch('Fully-Pipelined Newton-Raphson Fixed-Point Reciprocal Unit', stages, 3, 3, true);
  arch('Single-Cycle RV32I ALU', arithmetic, 4, 'add', 2, 1);
  arch('Radix-4 Booth Signed Multiplier', arithmetic, 2, 'multiply', 3, 6);
  verify('Sequential Divider Verification', arithmetic, 3, 'divide', 2, 5);
  verify('ALU Functional-Coverage Verification', arithmetic, 8, 'add', 4, 2);
  verify('UVM IEEE-754 binary32 Floating-Point Adder/Subtractor Verification', arithmetic, 3, 'float', 3, 3);

  function compass(s, dual) {
    const { c, t, ring, box, rod, ball } = s;
    const beat = s.beat ?? 0;
    const turn = Math.min(1, Math.max(0, (beat - .62) * .871));
    const angle = dual ? t * 1.628 : (Math.PI / 2) * s.wave(turn * .5);
    if (!dual) {
      track(s, 0, 1.135, 1.318, .159);
      track(s, 1, 1.135 * cos(angle), 1.318 + 1.135 * sin(angle), 0);
    }
    const r = dual ? .882 : 1.135;
    for (const k of dual ? [-1, 1] : [0]) {
      const x = k * 1.276;
      const y = 1.318;
      const col = k === 1 ? c.b : c.a;
      const tip = [x + r * cos(angle), y + r * sin(k === 1 ? -angle : angle), 0];
      s.pad(x, .202, 0, dual ? 2.278 : 2.883, 2.472, col);
      for (const z of [-.16, .16]) ring(x, y, z, r, .081, z < 0 ? c.mid : col, .417, Math.PI / 2);
      ball(x, y, 0, .181, c.gold, .49);
      rod([x, y, 0], tip, .079, c.light, .39);
      s.packet([[x, y, 0], tip], t * .642, .109, c.ice);
      ball(...tip, .158, c.white, .86);
      rod(tip, [tip[0], y, 0], .043, c.gold, .428);
      rod(tip, [x, tip[1], 0], .043, c.b, .428);
      for (let i = 0; i < 10; i++) {
        const xx = x + (i - 4.5) * (dual ? .198 : .486);
        const h = .592 + .418 * sin(angle - i * .648 + k * Math.PI / 2);
        const pulse = s.wave(t * .53 - i / 10);
        if (i === 8 && k <= 0) track(s, 2, xx, .216 + h, 1.19);
        box(xx, .216 + h / 2, 1.19, dual ? .141 : .336, h, .222, col, .19 + .54 * pulse);
      }
    }
  }

  function rotor(s, count, mode) {
    const { t, c, box, rod, ball, ring, cylinder, wave } = s;
    const spin = mode === 'replay' ? .119 * t + .188 * sin(t) : .214 * t;
    const point = (a, y, r = 1) => [2.036 * r * cos(tau * a), y, 1.166 * r * sin(tau * a)];
    const active = Math.round(s.loop(spin) * count) % count;
    const bucket = mode === 'bucket';
    cylinder(0, .58, 0, .719, 1.105, c.dark);
    const n = bucket ? 7 : 3;
    for (let i = 0; i < n; i++) {
      const y = .237 + i * (bucket ? .212 : .339);
      ring(0, y, 0, .718, .077, i < n * wave(spin) ? c.a : c.mid, .285);
    }
    if (bucket) {
      const tokenY = 1.566 + .78 * s.loop(-t * .788);
      cylinder(0, tokenY, 0, .529, .16, c.gold, .453);
      track(s, 0, 0, tokenY, 0);
      cylinder(0, 1.159, 0, .632, .103, c.gold, .32);
    } else {
      cylinder(0, 1.21, 0, .537, .159, c.a, .39);
      rod([0, 1.381, 0], point(spin, 1.795), .091, c.gold, .46);
      ball(...point(spin, 1.795), .162, c.white, .89);
    }
    for (let i = 0; i < count; i++) {
      const q = i / count;
      const col = i === active ? c.gold : i % 2 ? c.a : c.b;
      const h = .478 + .934 * Math.pow(wave(.5 + spin - q), 7);
      if (!bucket && i === count / 2) track(s, 0, ...point(q, h + .196));
      if (i === 0) track(s, 2, ...point(q, h + .196));
      box(...point(q, h / 2 + .09), .639, h, 4.44 / count, c.dark, 0, -tau * q);
      box(...point(q, h + .128), .662, .155, 4.59 / count, col, i === active ? .83 : .218, -tau * q);
      if (mode === 'scan' || mode === 'replay') {
        const nextY = .755 + .934 * Math.pow(wave(.5 + spin - q - 1 / count), 7);
        lane(s, [point(q, h + .277), point(q + 1 / count, nextY)], t * .874 - q, c.ice, .039, .084);
      } else {
        rod(point(q, .262), point(q, .262, .383), .058, c.mid);
        if (mode === 'proof' || bucket) ball(...point(q, h + .419), .138, col, .728);
      }
    }
  }

  arch('Dual-Mode CORDIC Engine', compass, true);
  verify('UVM Rotation-Mode CORDIC (Hardware sin/cos & Vector Rotator) Verification', compass, false);
  arch('Round-Robin Arbiter', rotor, 6, 'grant');
  verify('Round-Robin Arbiter Verification', rotor, 8, 'proof');
  verify('UVM IEEE 1149.1 JTAG TAP Controller Verification', rotor, 16, 'scan');
  verify('UVM PCIe-Style Replay Buffer Verification', rotor, 10, 'replay');
  verify('UVM Token-Bucket Order-Rate Limiter ("Exchange Gateway Throttle") Verification', rotor, 7, 'bucket');

  // Front-door transactions, the side-band predictor, and mirrored register banks.
  function registers(s, rows, ports, mirror) {
    const { t, c, chip, pad, box, wave } = s;
    const n = mirror ? 2 : 1;
    for (let j = 0; j < n; j++) {
      const xc = (j - (n - 1) / 2) * 1.517;
      const w = mirror ? 1.298 : 2.31;
      const col = j === 0 ? c.a : c.gold;
      pad(xc, .217, 0, w + .131, 2.737, col);
      for (let i = 0; i < rows; i++) {
        const z = ((i + .5) / rows - .5) * 2.478;
        const v = Math.pow(wave(t * .34 - i / rows), 4);
        const h = .371 + v * 1.121;
        if (ports > 2 && j === n - 1 && i === Math.floor(rows / 2)) {
          track(s, 1, xc, h + .339, z);
        }
        box(xc, .218 + h / 2, z, w * .927, h, 2.118 / rows, c.dark);
        box(xc, h + .286, z, w * .962, .138, 2.125 / rows, col, .15 + v * .59);
        if (v > .2 && !mirror) {
          for (let bit = 0; bit < 6; bit++) {
            box(xc + (bit - 2.5) * .335, .4 + h, z, .242, .09, 1.427 / rows,
              (i + bit * 2) % 3 ? c.ink : c.light, .16);
          }
        }
      }
    }
    if (mirror && ports === 2) {
      const z = (wave(t * .34) - .5) * 2.114;
      track(s, 1, 0, 2.169, z);
      lane(s, [[-.754, 1.596, z], [-.754, 2.169, z], [.754, 2.169, z], [.754, 1.596, z]],
        t * .61, c.gold, .069, .139);
    }
    for (let i = 0; i < ports; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const z = ports === 2 ? 0 : (Math.floor(i / 2) - Math.floor((ports - 1) / 2) / 2) * .854;
      const x = side * 2.056;
      const col = side < 0 ? c.b : c.ice;
      chip(x, .566, z, .845, 1.042, ports === 2 ? 1.461 : .643, col, .325);
      const pts = [[x, 1.099, z], [x * .81, 1.743 + .408 * wave(.56 * t - i * .22), z],
        [mirror ? side * .742 : 0, 1.56, z]];
      lane(s, side < 0 ? pts : pts.reverse(), t * .536 - i * .33, col, .064, .143);
    }
  }

  // Memory mats. March tests walk both directions; command and translation
  // scenes highlight rows, alias mappings, or independent tag matches.
  function mat(s, cols, rows, operation) {
    const { c, wave, t, box, pad, loop } = s;
    const walk = operation === 'march';
    const heights = operation === 'events';
    const table = operation === 'age';
    const pos = walk ? wave(t * .22) : loop(t * .296);
    const step = Math.min(Math.floor(pos * cols), cols - 1);
    const dx = 4.484 / cols;
    const dz = 2.22 / rows;
    pad(0, .225, .163, 4.868, 2.714, c.mid);
    for (let i = 0; i < cols; i++) {
      const x = (i - (cols - 1) / 2) * dx;
      for (let j = 0; j < rows; j++) {
        const z = (j - (rows - 1) / 2) * dz + .164;
        const selected = table ? (i + cols - j) % cols === step :
          operation === 'command' ? (i + step * 3) % rows === j : i === step;
        const col = table ? (i < j ? c.b : c.mid) : [c.a, c.b, c.ice, c.gold][j % 4];
        const v = wave(t * (heights ? .194 + i * .023 : .296) - i / cols + j * .231);
        const h = heights ? .178 + 1.684 * v : .312 + .443 * v + (selected ? .52 : 0);
        if (j === Math.floor(rows / 2)) {
          if (walk || heights) {
            if (i === 0) track(s, 0, x, h + .332, z);
            if (i === cols - 1) track(s, 2, x, h + .332, z);
          } else if (i === Math.floor(cols / 2)) track(s, 1, x, h + .332, z);
        }
        box(x, .224 + h / 2, z, dx - .098, h, dz - .095, c.dark);
        box(x, .274 + h, z, dx - .087, .137, dz - .091,
          selected ? c.white : col, selected ? .679 : .18);
      }
    }
    if (walk || heights) {
      const x = (pos - .5) * 4.359;
      const xx = heights ? 2.266 : x;
      track(s, 1, (x + xx) * .5, 2.16, .125);
      const route = [[x, .29, -1.178], [x, 2.16, -1.178], [xx, 2.16, 1.429], [xx, .28, 1.429]];
      lane(s, route, t * .634, c.gold, .056, .152);
      if (walk) box(x, 2.132, .122, .426, .184, 1.038, c.light);
    } else {
      for (let i = 0; i < cols; i++) {
        const x = (i - (cols - 1) / 2) * dx;
        const y = 1.448 + .682 * wave(t * .296 - i / cols);
        const j = (i + step) % cols;
        const x2 = (j - (cols - 1) / 2) * dx;
        const col = i % 2 ? c.gold : c.a;
        const trace = operation === 'alias' ? [[x, .813, 1.293], [x2, y, 0], [x2, 1.27, -1.281]] :
          [[x, 1.27, -1.281], [x, y, 0], [x, .813, 1.293]];
        lane(s, trace, .459 * t - i / cols, col, .031, .113);
        s.ball(x, 1.27, -1.281, .147, col, .47);
      }
    }
  }

  // Move physical lines between banks and their victim, refill or miss slots.
  function cache(s, layers, channels, operation) {
    const { c, t, box, pad, wave, loop } = s;
    const n = operation === 'tree' ? 4 : 2;
    const w = 4.706 / n;
    for (let k = 0; k < n; k++) {
      const x = w * (k - (n - 1) / 2);
      const color = k % 2 ? c.b : c.a;
      const count = operation === 'swap' && k ? 2 : layers;
      const y = count < 4 ? .358 : .249;
      pad(x, .216, -.264, w - .192, 2.017, color);
      for (let i = 0; i < count; i++) {
        const v = wave(t * .346 - i / count + k * .5);
        const zz = -.287 + .362 * v;
        const top = .246 + y * (i + 1);
        box(x, top - .44 * y, zz, w - .41, .757 * y, 1.455, c.dark);
        box(x, top - .074 * y, zz, w - .435, .127 * y, 1.398, c.mid);
        box(x, top - .51 * y, zz + .739, w - .56, .271 * y, .062, color, .135 + .714 * v);
      }
    }
    const h = .246 + layers * (layers < 4 ? .358 : .249);
    if (operation === 'miss') {
      for (const side of [-1, 1]) {
        const x = side * 2.103;
        lane(s, [[x, .914, 1.173], [x, 1.874, 1.173], [x, 1.874, -.73], [x, h, -.73]], t * .57, c.ice);
      }
    }
    if (operation === 'tree') {
      for (const side of [-1, 1]) {
        for (const j of [-1, 1]) lane(s,
          [[0, 2.326, -.253], [side * w, 1.827, -.253], [side * w * (1 + j * .5), h, -.254]], t * .514, c.gold);
      }
    } else {
      for (let i = 0; i < channels; i++) {
        const dir = i % 2 ? -1 : 1;
        const f = loop(t * .324 + i / channels);
        const z = -.237 + (i - (channels - 1) / 2) * 1.331 / channels;
        const x = dir * (f - .5) * 2.57;
        const color = dir === 1 ? c.a : c.b;
        box(x, h + .183 + sin(f * Math.PI) * .598, z, .927, .224, 1.265 / channels, color, .478);
        lane(s, [[-1.324 * dir, h, z], [0, h + .609, z], [1.324 * dir, h, z]], f, color, .043, .11);
      }
    }
    const slots = operation === 'miss' ? 8 : (operation === 'swap' ? 3 : 5);
    for (let j = 0; j < slots; j++) {
      const v = wave(t * .57 - j / slots);
      const x = ((j + .5) / slots - .5) * 4.327;
      s.chip(x, .368 + v * .179, 1.221, 3.589 / slots, .643 + v * .358, .552, j % 2 ? c.gold : c.a, v * .471);
    }
  }

  function lookup(s, kind, count) {
    const { c, t, box, wave, pad, chip } = s;
    const side = kind === 'prefetch' ? -1 : 1;
    const from = -1.778 * side;
    const to = 1.778 * side;
    pad(from, .223, 0, 1.283, 2.77, c.a);
    pad(to, .223, 0, 1.283, 2.77, c.b);
    for (let i = 0; i < count; i++) {
      const z = ((i + .5) / count - .5) * 2.548;
      const zi = (((i * 3 + 1) % count + .5) / count - .5) * 2.548;
      const v = wave(.372 * t - i / count);
      const h = .397 + .931 * v;
      if (i === Math.floor(count / 2)) {
        track(s, 0, from, h + .236, z);
        track(s, 2, to, h + .614, zi);
      }
      box(from, .227 + h / 2, z, 1.036, h, 2.129 / count, c.a, .38 * v);
      box(to, .418 + h / 2, zi, 1.033, h + .379, 2.129 / count, c.b, .42 * v);
      const path = [[from, .241 + h, z], [side * -.73, 1.41 + v * .35, z],
        [side * .73, 1.657 + v * .396, zi], [to, .611 + h, zi]];
      const blocked = kind === 'tlb' && (s.beat ?? 0) >= 2;
      if (blocked) {
        path.splice(2, 2, [0, 1.301, 0]);
        track(s, 2, 0, 1.301, 0);
      }
      lane(s, path, t * .444 - i / count, blocked ? c.hot : i % 2 ? c.ice : c.gold);
    }
    if (kind === 'walker') {
      for (let i = 0; i < 2; i++) chip(0, .404 + i * .771, 0, 1.381, .731, 1.499, i ? c.ice : c.a, .265);
    } else if (kind === 'prefetch') {
      for (let i = 0; i < 4; i++) box(0, .202 + i * .372, 1.009 - i * .666, 1.132, .318, .528, c.gold);
    } else {
      const denied = (s.beat ?? 0) >= 2;
      s.ring(0, 1.302, 0, .87, .089, denied ? c.hot : c.white, .442, Math.PI / 2, Math.PI / 2);
      track(s, 1, 0, 2.172, 0);
      if (denied) {
        for (const sign of [-1, 1]) s.rod([0, .731, sign * .57], [0, 1.873, -sign * .57], .077, c.hot, .681);
      }
      s.cylinder(0, .228, 0, .752, .431, c.mid);
    }
  }

  verify('UVM RAL Register Model', registers, 6, 2, true);
  verify('AXI4-Lite Register-Block Verification', registers, 4, 5, false);
  verify('APB4 Register-File Verification', registers, 3, 3, true);
  verify('UVM Write-Back / Write-Allocate Cache Controller Verification', cache, 3, 2, 'refill');
  verify('UVM Instruction-TLB Verification', lookup, 'tlb', 4);
  verify('UVM Two-Level Page-Table Walker Verification', lookup, 'walker', 5);
  verify('UVM March C- SRAM BIST Controller Verification', mat, 7, 4, 'march');
  verify('UVM DDR Bank-Command Scheduler Verification', mat, 4, 4, 'command');
  arch('Fully-Associative TLB (True-LRU)', mat, 5, 5, 'age');
  arch('Write-Back / Write-Allocate Data Cache', cache, 4, 1, 'refill');
  arch('RV32I Load/Store Unit + Memory', mat, 4, 3, 'bytes');
  arch('RV32I Register File (2R / 1W)', registers, 8, 3, false);
  arch('N-Way Set-Associative Write-Back Cache with Tree-PLRU Replacement', cache, 3, 0, 'tree');
  arch('Stride Prefetcher (Reference Prediction Table)', lookup, 'prefetch', 7);
  arch('Explicit Register Renaming Unit (RAT + Free List)', mat, 6, 2, 'alias');
  arch('Out-of-Order Issue Queue (Reservation Stations)', mat, 4, 4, 'age');
  arch('Non-Blocking (Lockup-Free) Cache MSHR File', cache, 5, 4, 'miss');
  arch('FR-FCFS DRAM Memory-Access Scheduler', mat, 6, 3, 'command');
  arch('Programmable Hardware Performance Monitor', mat, 8, 3, 'events');
  arch('Fully-Associative Victim Cache', cache, 5, 2, 'swap');
  arch('Outstanding Coherence Transaction Tracker', mat, 3, 4, 'alias');

  // Serial endpoints. A physical wire carries a train of bits; raised
  // return arcs distinguish the receive channel or the credit loop.
  function bus(s, count, protocol) {
    const { t, c, box, chip, pad, wave, ring } = s;
    const clocked = protocol === 'spi' || protocol === 'i2c';
    for (const side of [-1, 1]) {
      const x = side * 1.972;
      const col = side === -1 ? c.a : c.b;
      pad(x, .221, 0, 1.081, 2.786, col);
      chip(x, .737, 0, .939, 1.039, 2.366, col, .33);
      for (let j = 0; j < 7; j++) {
        box(x - .475 * side, .57, (j - 3) * .321, .31, .147, .157, c.gold);
      }
      if (protocol === 'credit') {
        for (let j = 0; j < 4; j++) {
          const v = wave(t * .46 - j * .126 + side * .21);
          s.cylinder(x, 1.34 + .488 * v, (j - 1.5) * .498, .189, .147 + .876 * v, c.gold, .345);
        }
      } else {
        for (let j = 0; j < 3; j++) {
          const v = wave(t * .528 - j * .214 + side);
          box(x, 1.408 + .296 * v, (j - 1) * .598, .509, .249 + .592 * v, .38, c.light);
        }
      }
    }
    for (let i = 0; i < count; i++) {
      const z = ((i + .5) / count - .5) * 2.273;
      const ret = i === 0 && protocol !== 'burst';
      const y = ret ? 1.975 : .861 + i * .162;
      const color = ret ? c.b : i % 2 ? c.a : c.ice;
      const points = [[-1.553, 1.027, z], [-1.084, y, z], [1.084, y, z], [1.553, 1.027, z]];
      if (ret) points.reverse();
      const f = t * .527 - i * .048;
      lane(s, points, f, color, .058, .126);
      const bits = protocol === 'burst' ? 5 : 3;
      for (let j = 1; j < bits; j++) s.packet(points, f - j * .104, .111, color);
      if (!clocked) {
        for (const x of [-.702, .702]) ring(x, y, z, .209, .033, c.mid, .226, Math.PI / 2, Math.PI / 2);
      }
    }
    if (clocked) {
      for (let j = 0; j < 8; j++) {
        const x = (j - 3.5) * .31;
        const h = .114 + .487 * wave(t * 1.337 - j * .5);
        box(x, .154 + h / 2, 1.194, .218, h, .314, c.gold, .317);
      }
      if (protocol === 'i2c') {
        for (const x of [-.562, .562]) chip(x, .384, -.614, .861, .661, 1.026, c.mid);
      }
    }
  }

  function encoding(s, input, output, kind) {
    const { c, pad, box, t, wave, ring } = s;
    const check = kind === 'correct' || kind === 'inject';
    for (const side of [-1, 1]) {
      const x = side * 1.679;
      const count = side < 0 ? input : output;
      pad(x, .217, 0, 1.61, 2.757, side < 0 ? c.b : c.a);
      for (let i = 0; i < count; i++) {
        const z = ((i + .5) / count - .5) * 2.433;
        const phase = t * .414 - i / count - side * .128;
        const error = check && i === 3 && side === (kind === 'inject' ? 1 : -1);
        const h = .316 + .97 * wave(phase + (error ? .5 : 0));
        if (i === Math.floor(count / 2)) track(s, side < 0 ? 0 : 2, x, h + .333, z);
        const col = error ? c.hot : i >= input ? c.gold : side > 0 ? c.a : c.b;
        box(x, .212 + h / 2, z, 1.339, h, 1.966 / count, c.dark);
        box(x, .278 + h, z, 1.363, .149, 1.986 / count, col, .452);
        if (i % 2) continue;
        const zz = kind === 'scramble' ? -z * .538 : z * .504;
        const path = [[x, .341 + h, z], [0, 1.291, zz]];
        lane(s, side > 0 ? path.reverse() : path, phase, col, .045, .093);
      }
    }
    if (kind === 'scramble') {
      for (const sign of [-1, 1]) {
        const turns = [];
        for (let i = 0; i <= 11; i++) {
          const a = t * 1.878 + i * .741;
          turns.push([sign * .543 * cos(a), .279 + i * .182, sign * .543 * sin(a)]);
        }
        lane(s, turns, t * .535, sign < 0 ? c.gold : c.a, .071, .142);
        if (sign > 0) track(s, 1, ...turns[8]);
      }
      return;
    }
    if (kind === 'expand') {
      s.cylinder(0, .761, 0, .564, 1.439, c.dark);
      for (let i = 0; i < 10; i++) {
        const a = i * tau / 10 + t * 1.513;
        const color = i < 8 ? c.ice : c.gold;
        box(.517 * cos(a), 1.446, .517 * sin(a), .31, i < 8 ? .827 : 1.539, .246, color, .312, -a);
      }
      s.ball(0, 1.891, 0, .253, c.white, .619);
      return;
    }
    s.cylinder(0, .29, 0, .618, .529, c.mid);
    ring(0, 1.336, 0, .943, .091, c.gold, .32, Math.PI / 2, Math.PI / 2);
    ring(0, 1.336, 0, .702, .048, c.ice, .537, Math.PI / 2, t * .368);
    s.ball(0, 1.336, 0, .234 + .093 * wave(t * .825), c.light, .452);
    if (kind === 'crc') {
      lane(s, [[1.789, .541, -1.368], [1.699, 1.973, -1.368], [-1.699, 1.973, -1.368], [-1.789, .541, -1.368]],
        t * .441, c.gold);
    }
  }

  verify('SPI Master Verification', bus, 4, 'spi');
  verify('UART Verification Environment', bus, 2, 'uart');
  verify('UVM I²C Master Controller Verification', bus, 2, 'i2c');
  verify('UVM Credit-Based High-Speed Link Controller Verification', bus, 3, 'credit');
  arch('Burst DMA Engine', bus, 4, 'burst');
  verify('UVM Streaming CRC-32 (Ethernet FCS) Generator/Checker Verification', encoding, 4, 8, 'crc');
  verify('UVM SECDED (72,64) Extended-Hamming ECC Encoder/Decoder Verification', encoding, 9, 8, 'correct');
  verify('UVM Self-Synchronizing Scrambler/Descrambler (10GBASE-R PCS) Verification', encoding, 6, 6, 'scramble');
  verify('UVM 8b/10b Line-Code Encoder/Decoder Verification', encoding, 8, 10, 'expand');
  arch('Parameterized SECDED ECC Pipeline', encoding, 8, 9, 'inject');

  function priorityQueue(s) {
    const { c, box, t, pad, wave } = s;
    const beat = s.beat ?? 0;
    const ease = q => wave(.5 * Math.min(1, Math.max(0, q)));
    const open = ease(beat - .53);
    const drop = ease((beat - 1.12) * 1.416);
    const release = ease((beat - 2.1) * 1.42);
    pad(0, .212, 0, 4.97, 2.622, c.gold);
    for (const z of [-1.047, 1.047]) {
      lane(s, [[2.255, .423, z], [-2.255, .423, z]], t * .366, c.a, .057, .118);
    }
    for (let i = 1; i <= 8; i++) {
      const slot = i - 4 - (i < 5 ? .5 * open : .5 * (2 - open));
      const x = i === 5 ? .273 - .273 * release : .546 * (slot - release * .5);
      const height = .238 + .169 * i;
      const y = .222 + height / 2 + (i === 5 ? 1.218 * (1 - drop) : 0);
      const z = i === 1 ? 1.235 * release : 0;
      const col = i === 5 ? c.gold : i === 1 ? c.b : c.a;
      box(x, y, z, .435, height, 1.45 - z * .633, c.dark);
      box(x, y + height / 2, z, .45, .141, 1.477 - z * .633, col, .428);
      if (i === 5) {
        track(s, 0, x, y + height / 2, z);
        track(s, 1, .82, 1.362, 0);
      }
      if (i === 1) track(s, 2, x, y + height / 2, z);
      for (let j = 0; j < i; j++) {
        box(x, y - height / 2 + .163 + j * .166, z + .739 - z * .317, .254, .076, .04, col, .372);
      }
    }
  }

  // Forwarded data takes an illuminated bridge above the buffered stream.
  function conveyor(s, tracks, cells, mode) {
    const { c, wave, loop, t, pad, box, rod, ball } = s;
    const clocked = mode === 'cross' || mode === 'async';
    const check = mode === 'check' || mode === 'cross';
    const bypass = mode === 'forward' || mode === 'speculate' || mode === 'schedule';
    const zstep = 2.49 / tracks;
    for (let j = 0; j < tracks; j++) {
      const z = (j - (tracks - 1) / 2) * zstep;
      const col = [c.a, c.b, c.gold][j];
      pad(0, .219, z, 4.91, zstep - .087, col);
      for (const side of [-1, 1]) {
        const zz = z + side * (zstep * .42 - .03);
        rod([-2.308, .466, zz], [2.308, .466, zz], .066, c.mid);
        for (const x of [-2.272, 2.272]) ball(x, .463, zz, .11, col, .63);
      }
      const pausable = mode === 'skid' || mode === 'fetch';
      const beat = s.beat ?? 0;
      const rate = pausable ? .26 + (beat < 1 ? beat : Math.max(1, beat - 1)) * .5 : .193 * t;
      for (let i = 0; i < cells; i++) {
        const f = loop(rate + i / cells - (check || pausable ? 0 : j * .23));
        const x = (f - .5) * (4.657 - 3.478 / cells);
        const a = Math.min(1, Math.min(f, 1 - f) * 9);
        const y = .326 + .72 * wave(i * .377);
        const h = .062 + a * y;
        if (pausable) {
          if (f < 1 / cells && j === 0) track(s, 0, x, .325 + h, z);
          if (f >= 1 - 1 / cells && j === tracks - 1) track(s, 2, x, .325 + h, z);
        }
        const color = mode === 'reorder' ? [c.a, c.b, c.gold][(i + j) % 3] : i % 3 ? col : c.ice;
        box(x, .217 + h / 2, z, 3.478 / cells, h, zstep * .627, c.dark);
        box(x, .274 + h, z, 3.476 / cells, .105, zstep * .641, color, .428);
      }
      if (bypass || check || mode === 'reorder') {
        const z2 = (mode === 'speculate' || mode === 'reorder') ? -z : z;
        const points = [[-1.984, .69, z], [-1.052, 1.956, z], [1.052, 1.956, z2], [1.984, .69, z2]];
        lane(s, points, t * .478 - j * .221, j % 2 ? c.b : c.gold, .049, .159);
      }
    }
    if (clocked) {
      for (const side of [-1, 1]) {
        const x = side * 1.66;
        const angle = t * (side < 0 ? 2.976 : 1.578);
        const y = 1.827;
        const z = -.787;
        const color = side < 0 ? c.a : c.b;
        s.ring(x, y, z, .587, .083, color, .44, Math.PI / 2);
        rod([x, y, z], [x + cos(angle) * .49, y + sin(angle) * .49, z], .057, c.white, .89);
        ball(x, y, z, .112, c.gold, .423);
      }
    }
    if (!bypass && !clocked && !check && mode !== 'reorder') {
      const x = -1.48 + 2.96 * wave(t * .274);
      const h = 1.774;
      lane(s, [[x, .213, -1.277], [x, h, -1.277], [x, h, 1.277], [x, .213, 1.277]],
        t * .524, c.gold, .091, .157);
      s.chip(x, h, 0, .639, .337, .817, c.b, .44);
      track(s, 1, x, h + .168, 0);
    }
  }

  function gate(s) {
    const { c, t, pad, box, loop, wave } = s;
    pad(0, .219, 0, 4.978, 2.95, c.a);
    const f = t * .246;
    // Red orders hit a lowered barrier and peel off the input rail.
    const open = wave(f * 6);
    const color = open < .5 ? c.hot : c.a;
    for (const side of [-1, 1]) {
      const z = side * 1.09;
      s.chip(0, 1.162, z, .712, 1.878, .52, c.gold, .239);
      for (let j = 0; j < 4; j++) box(0, .633 + j * .342, z + side * .263, .398, .166, .077, color, .69);
      s.rod([-2.387, .286, side * .587], [2.387, .286, side * .587], .044, c.mid);
    }
    box(0, 2.021, 0, .652, .196, 2.403, c.mid);
    box(0, .501 + 1.209 * open, 0, .328, .333, 1.88, color, .69);
    for (let i = 0; i < 6; i++) {
      const q = loop(f + (i + .5) / 6);
      const fault = i === 1 || i === 4;
      const x = fault ? Math.min(-.552, (q - .5) * 4.308) : (q - .5) * 4.308;
      const z = fault ? Math.max(0, (q - .373) * 7.976) : 0;
      if (z > 1.13) continue;
      box(x, .536, z, .492, fault ? .568 : .393, .961, fault ? c.hot : c.a, .463);
    }
  }

  function gaps(s) {
    const { c, t, pad, box, loop, ring } = s;
    for (const side of [-1, 1]) {
      const z = side * .714;
      const col = side === 1 ? c.b : c.a;
      pad(0, .227, z, 4.865, 1.261, col);
      for (let i = 0; i < 7; i++) {
        const f = loop(t * .226 + i / 7);
        const fault = side > 0 && i === 3;
        const x = (f - .5) * 4.221;
        if (fault) {
          ring(x, .371, z, .264, .048, c.hot, .683);
          lane(s, [[x, .317, z], [x, 1.793, z], [x, 1.793, -z], [x, .86, -z]],
            f * 3, c.hot, .047, .128);
        } else {
          const h = .39 + .139 * (i % 4);
          box(x, .227 + h / 2, z, .519, h, .823, c.dark);
          box(x, .267 + h, z, .529, .133, .846, col, .339);
        }
      }
      ring(0, .897, z, .676, .057, c.ice, .59, Math.PI / 2, Math.PI / 2);
    }
  }

  verify('Async-FIFO CDC Verification', conveyor, 2, 5, 'cross');
  verify('AXI4-Stream Skid-Buffer Verification', conveyor, 1, 2, 'skid');
  verify('Constrained-Random FIFO Scoreboard', conveyor, 2, 7, 'check');
  verify('UVM Pre-Trade Risk-Check Gate ("Fat-Finger" Order-Validation Gateway) Verification', gate);
  verify('UVM Market-Data Sequence Gap Detector & Duplicate Suppressor Verification', gaps);
  verify('UVM AXI Multi-ID Read Reorder Verification', conveyor, 3, 6, 'reorder');
  arch('Store Buffer + Store-to-Load Forwarding', conveyor, 1, 6, 'forward');
  arch('Systolic Priority Queue (min-heap)', priorityQueue);
  arch('Out-of-Order Load/Store Queue', conveyor, 2, 5, 'speculate');
  arch('Dual-Issue Instruction Fetch Queue', conveyor, 2, 4, 'fetch');
  arch('Dual-Clock Asynchronous FIFO', conveyor, 1, 7, 'async');
  arch('Credit-Based Virtual-Channel Scheduler', conveyor, 3, 4, 'schedule');

  function routing(s, sources, targets, mode) {
    const { c, t, chip, pad, box, ring, wave, loop } = s;
    const socket = (side, i) => {
      const count = side < 0 ? sources : targets;
      return [side * 1.988, .958, ((i + .5) / count - .5) * 2.726];
    };
    for (const side of [-1, 1]) {
      const count = side < 0 ? sources : targets;
      pad(side * 1.988, .224, 0, 1.068, 2.89, side < 0 ? c.a : c.b);
      for (let i = 0; i < count; i++) {
        const [x, , z] = socket(side, i);
        const col = side < 0 ? c.a : c.b;
        chip(x, .579, z, .866, .721, 2.292 / count, col, .32);
        if (mode === 'dma') {
          if (i === 0) track(s, side < 0 ? 0 : 2, x, 1.579, z);
          for (let j = 0; j < 3; j++) {
            box(x, 1.073 + j * .229, z, .782, .139, 2.017 / count, j === 2 ? col : c.mid, .269);
          }
        }
      }
    }
    const h = 1.038 + .592 * wave(.436 * t);
    if (mode === 'mesh') {
      for (const z of [-1.094, 1.094]) {
        chip(0, .472, z, .849, .904, .688, c.gold, .482);
        lane(s, [[0, .978, z], [0, h, 0]], .656 * t + .263 * z, c.gold);
      }
      s.cylinder(0, h / 2, 0, .566, h, c.mid);
    } else {
      pad(0, .213, 0, 1.671, 1.768, c.gold);
      chip(0, (h + .217) / 2, 0, 1.386, h - .216, 1.409, c.gold, .364);
    }
    ring(0, h + .172, 0, .516, .061, c.white, .56);
    s.ball(0, h + .238, 0, .23, c.gold, .714);
    for (let i = 0; i < Math.max(sources, targets); i++) {
      const a = socket(-1, i % sources);
      const b = socket(1, (i * (targets - 1) + 1) % targets);
      const z = (i - 1.5) * .22;
      const col = [c.a, c.b, c.gold, c.ice][i];
      const phase = .428 * t - i / targets;
      const points = [a, [-.992, h + .435, a[2]], [0, h + .168, z], [.992, h + .435, b[2]], b];
      lane(s, points, phase, col, .049, .143);
      if (mode === 'dma') s.packet(points, loop(phase - .097), .112, col);
    }
  }

  // Snoop probes travel to the relevant agents along spokes of a directory.
  function coherence(s, count, state) {
    const { t, c, wave, loop, cylinder, ring, box, pad } = s;
    const q = .284 * t;
    const selected = Math.floor(loop(q) * count);
    const directory = state === 'directory' || state === 'home';
    const island = state === 'isolate';
    const y = directory ? 1.782 : 1.357;
    if (directory) {
      pad(0, .221, 0, 1.549, 1.617, c.gold);
      for (let i = 0; i < 5; i++) {
        box(0, .397 + i * .309, 0, 1.192, .231, 1.163, i % 2 ? c.mid : c.dark, 0, .105 * sin(t + i));
        box(0, .397 + i * .309, .613, .648, .091, .069, i === selected ? c.gold : c.a, .581);
      }
    } else {
      cylinder(0, y / 2, 0, .668, y, c.dark);
      for (let i = 0; i < 4; i++) {
        ring(0, .242 + i * .286, 0, .675, .071, [c.hot, c.gold, c.b, c.a][i], .209 + .514 * wave(q - i / 4));
      }
    }
    if (state === 'home') {
      s.ball(0, y + .251, 0, .361, c.b, .482);
      ring(0, y + .251, 0, .578, .062, c.white, .44, t * .73);
    } else {
      cylinder(0, y + .042, 0, .537, .139, c.a, .47);
      s.ball(0, y + .276, 0, .204, c.white, .663);
    }
    for (let i = 0; i < count; i++) {
      const angle = (i + .5) * tau / count;
      const x = (count === 4 ? 2.674 : 2.031) * sin(angle);
      const z = count === 2 ? (i ? .672 : -.672) : 1.159 * cos(angle);
      const v = wave(q - i / count + .487);
      const off = island && i === selected;
      const color = off ? c.hot : i === selected ? c.gold : i % 2 ? c.b : c.a;
      const h = island ? .338 + 1.09 * v : .59 + .588 * v;
      pad(x, .221, z, 1.003, count === 2 ? 1.713 : .937, color);
      box(x, .221 + h / 2, z, .882, h, .813, c.dark);
      box(x, .264 + h, z, .894, .139, .831, color, off ? 0 : .357);
      for (let j = 0; j < 3; j++) {
        box(x + (j - 1) * .212, .372 + h, z, .143, .073, .481, off ? c.dark : c.light, .152);
      }
      const a = [0, y + .276, 0];
      const b = [x, .375 + h, z];
      if (count === 2) track(s, i ? 0 : 2, ...b);
      const mid = [x * .62, 1.762 + .471 * v, z * .62];
      if (off) {
        s.ring(...mid, .257, .057, c.hot, .63, Math.PI / 2);
      } else {
        const targets = directory || state === 'filter';
        const path = [a, mid, b];
        s.path(path, .044, targets && i !== selected ? c.mid : color, .304);
        if (i === selected || !targets) s.packet(path, q * 3 - .144 * i, .146, color);
      }
    }
  }

  function prediction(s, entries, kind) {
    const { t, c, wave, pad, box, chip, loop } = s;
    const history = kind === 'history' || kind === 'xor';
    const target = kind === 'return';
    const f = .436 * t;
    const selected = Math.floor(loop(f * .478) * entries);
    pad(-1.767, .227, 0, 1.333, 2.848, c.mid);
    for (let i = 0; i < entries; i++) {
      const z = ((i + .5) / entries - .5) * 2.614;
      const on = i === selected;
      const value = wave(f - i * .154);
      if (target && i === 2) track(s, 0, -1.776, .929 + value * .556, z);
      box(-1.776, .529 + value * .278, z, 1.001, .596 + value * .556, 2.208 / entries, on ? c.gold : c.mid, .19);
      box(-1.776, .882 + value * .556, z, 1.047, .121, 2.236 / entries, on ? c.white : c.a, on ? .682 : .248);
    }
    const origin = [-1.776, 1.513, ((selected + .5) / entries - .5) * 2.614];
    const hub = [-.166, 1.511, 0];
    s.cylinder(-.166, .708, 0, .568, 1.348, c.dark);
    s.ring(...hub, .479, .082, c.gold, .538);
    s.ball(...hub, .238, c.light, .41);
    lane(s, [origin, hub], f, c.ice);
    for (const side of [-1, 1]) {
      const col = side > 0 ? c.b : c.a;
      const v = wave(f * .584 + side * .25);
      const z = side * .838;
      pad(1.678, .227, z, 1.489, 1.26, col);
      if (target && side < 0) {
        track(s, 1, 1.677, .49 + 3 * (.256 + .167 * v), z);
        for (let j = 0; j < 4; j++) {
          box(1.677, .39 + j * (.256 + .167 * v), z, 1.144, .215, .913, j % 2 ? c.a : c.mid, .22);
        }
      } else {
        chip(1.678, .53 + .48 * v, z, 1.186, .606 + .957 * v, .947, col, .13 + .437 * v);
      }
      const path = [hub, [.701, 2.116, z * .746], [1.678, .924 + .948 * v, z]];
      s.path(path, .061, v > .5 ? col : c.mid, .22);
      if (v > .5) s.packet(path, f, .177, col);
    }
    if (history) {
      for (let i = 0; i < 6; i++) {
        const v = wave(t * .529 - i / 6);
        box((i - 2.5) * .253, .428 + .411 * v, kind === 'xor' ? 1.15 : -1.126,
          .197, .686 + .822 * v, .461, v > .5 ? c.gold : c.mid, .228);
      }
    }
    if (kind === 'counter') {
      // Two bits of hysteresis: zero, one, two or three bright pips.
      for (let i = 0; i < 3; i++) {
        const active = i < Math.floor(4 * wave(f * .45));
        box(-.157, .442 + .342 * i, .595, .716, .186, .156, active ? c.gold : c.mid, active ? .568 : 0);
      }
    }
    if (kind === 'xor') {
      s.ring(-.164, 1.718, 0, .646, .059, c.gold, .464, Math.PI / 2, t * .63);
    }
    if (kind === 'pair') {
      for (const side of [-1, 1]) {
        s.ring(-.162, .493 + .191 * side, 0, .777, .073, side > 0 ? c.b : c.a, .416, side * .241);
      }
      lane(s, [[1.678, 1.623, -.838], [1.971, 2.241, 0], [1.678, 1.623, .838]], f, c.gold, .07, .16);
    }
  }

  verify('Packet-Router Verification', routing, 1, 4, 'packet');
  verify('UVM NoC Router Verification', routing, 3, 3, 'noc');
  verify('UVM Scatter-Gather DMA Descriptor Engine Verification', routing, 4, 2, 'dma');
  verify('UVM MESI Snooping Cache-Coherence Verification', coherence, 2, 'mesi');
  verify('UVM CHI-Style Coherent Snoop-Filter Verification', coherence, 6, 'filter');
  verify('UVM Power-Domain Isolation and Retention Controller Verification', coherence, 4, 'isolate');
  verify('UVM Gshare Branch-Predictor Verification', prediction, 6, 'history');
  arch('Five-Port Wormhole Network-on-Chip Router', routing, 1, 1, 'mesh');
  arch('MESI Snooping Cache-Coherence Controller', coherence, 4, 'mesi');
  arch('Directory-Based Snoop Filter', coherence, 6, 'directory');
  arch('Directory-Based Coherence Home Agent', coherence, 4, 'home');
  arch('Bimodal 2-bit Branch Predictor', prediction, 4, 'counter');
  arch('gshare Correlating Branch Predictor', prediction, 8, 'xor');
  arch('Branch Target Buffer (BTB) + Return Address Stack (RAS)', prediction, 5, 'return');
  arch('Store-Set Memory-Dependence Predictor', prediction, 3, 'pair');
})();
