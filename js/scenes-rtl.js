/* RTL models. Distances and cycle lengths are illustrative, not timing results. */
(function () {
  'use strict';
  const PI = Math.PI;
  const TAU = 2 * PI;
  const { sin, cos } = Math;
  const pair = [-1, 1];
  const scene = (name, draw) => { window.ProjectScenes['rtl:' + name] = draw; };
  const polar = (r, a, y) => [r * cos(a), y, -r * sin(a)];

  // Keyframes are measured in guide steps so each example can be scrubbed
  // forward and backward without retaining mutable simulation state.
  function step(s, start, end) {
    const x = Math.max(0, Math.min(1, ((s.beat ?? 0) - start) / (end - start)));
    return x * x * (3 - 2 * x);
  }

  function follow(s, index, x, y, z) {
    if (s.focus && Math.floor(s.beat) === index) {
      s.focus[0] = x;
      s.focus[1] = y;
      s.focus[2] = z;
    }
  }

  // Reusable mechanical details: a signal route, storage cassette and bus port.
  function route(s, points, color, phase, size = .12) {
    s.path(points, .034, color, .18);
    s.packet(points, phase, size, color);
  }

  function rack(s, x, z, count, color, phase, width = .94, depth = 1.38) {
    const { c, box, pad, wave } = s;
    pad(x, .24, z, width + .1, depth + .1, c.mid);
    for (let i = 0; i < count; i++) {
      const light = wave(phase - i / count) ** 5;
      const y = .41 + i * .28;
      box(x, y, z, width, .23, depth, i === count - 1 ? c.light : c.dark);
      box(x, y, z + depth / 2, width * .68, .078, .035, color, light);
    }
  }

  function port(s, x, y, z, color, radius = .37) {
    const { rod, ring, c } = s;
    rod([x - .22, y, z], [x + .22, y, z], radius, c.dark);
    for (const dx of [-.2, .09, .21]) {
      ring(x + dx, y, z, radius, .045, dx === .09 ? color : c.light, dx === .09 ? .72 : 0, PI / 2, PI / 2);
    }
    s.box(x, y / 2, z, .41, y, radius * 1.32, c.mid);
  }

  // Market data, matching and transport.
  scene('Redundant MoldUDP64 / ITCH Receiver', s => {
    const { c, t, p, ring, ball, pad } = s;
    pad(-2.07, .24, 0, .84, 3.05, c.mid);
    pad(2.08, .24, 0, .81, 1.5, c.gold);
    for (const side of pair) {
      const color = side < 0 ? c.a : c.b;
      port(s, -2.08, 1.14, side, color, .43);
      const line = [[-1.9, 1.14, side], [-1.2, 1.14, side], [-.34, 1.14, 0], [.26, 1.14, 0]];
      s.path(line, .036, color, .25);
      // Pairs arrive slightly apart. The late copies shrink away at the gate.
      for (let j = 0; j < 3; j++) {
        const delay = j * .19 + (side === 1 ? .28 : 0);
        const arrival = step(s, delay, 1.11 + delay);
        const fade = step(s, 1.01 + delay, 1.21 + delay);
        const size = .15 * (1 - fade);
        if (size > .004) s.packet(line, arrival * .999, size, color);
      }
    }
    for (let i = -1; i <= 1; i++) {
      const a = PI / 2 + i * (.25 + .46 * p);
      const r = i ? .76 : 1.02;
      ring(.26 + i * .28, 1.14, 0, r, i ? .055 : .1, i ? c.ice : c.gold, i ? .42 : 0, PI / 2, a);
      const v = t * 2 + i * 2;
      ball(.26 + i * .28 + r * cos(v) * cos(a), 1.14 + r * sin(v), -r * cos(v) * sin(a), .115, c.white, .9);
    }
    port(s, 2.04, 1.14, 0, c.ice, .52);
    follow(s, 1, .26, 1.14, 0);
    s.rod([.23, 1.14, 0], [2, 1.14, 0], .034, c.ice, .2);
    for (let j = 0; j < 3; j++) {
      const emit = step(s, 1.76 + j * .25, 2.49 + j * .25);
      const size = .161 * (step(s, 1.02 + .19 * j, 1.2 + .19 * j) - emit ** 5);
      if (size > .004) ball(.25 + 1.56 * emit, 1.14, 0, size, c.white, .9);
    }
  });

  scene('Banked Price-Time Matching Engine', s => {
    const { c, t, box, pad, wave, cylinder, ring } = s;
    const focusLane = step(s, .1, .73) - step(s, 2.73, 3);
    const cursor = 3 * wave(t * .24) * (1 - focusLane) + 2 * focusLane;
    const fill = step(s, 2, 2.57);
    const fade = 1 - step(s, 2.63, 2.98);
    for (const side of pair) {
      const color = side < 0 ? c.b : c.hot;
      pad(1.48 * side, .23, 0, 2.05, 3, color);
      for (let lane = 0; lane < 4; lane++) {
        const z = (lane - 1.5) * .69;
        const phase = t * .45 - lane * .25;
        const m = Math.exp(-4 * (cursor - lane) ** 2);
        const length = 1.4 - .56 * m;
        const x = side * (2.29 - length / 2);
        const h = lane === 2 ? 1.04 : .44 + (side === 1 ? 3 - lane : lane) * .31;
        box(x, h / 2 + .23, z, length, h, .52, c.dark);
        box(x, h + .32, z, length, .18, .52, color, .18 + .55 * m);
        box(side * 2.18, h + .43, z, .086, .044, .33, c.light);
        const line = [[side * (2.29 - length), h + .3, z], [0, .84, z]];
        if (lane !== 2) {
          route(s, line, color, phase, .084);
          continue;
        }
        s.path(line, .044, color, .3);
        const order = side < 0 ? step(s, .04, .49) : step(s, 1.01, 1.78);
        const xOrder = side * (2.15 - order * 1.38) * (1 - fill);
        const size = .185 * (1 - fill) * order;
        if (size > .003) s.ball(xOrder, 1.51 - fill * .45, z, size, color, .84);
        if (side < 0) {
          const second = step(s, .45, .91);
          const waitX = -2.18 + .61 * second + .73 * fill;
          if (second * fade > .03) s.ball(waitX, 1.51, z, .185 * second * fade, c.b, .84);
        }
      }
    }
    cylinder(0, .33, 0, .38, .66, c.mid);
    const z = (cursor - 1.5) * .69;
    box(0, .72, 0, .32, .18, 3.06, c.gold);
    ring(0, .89, z, .28 + .17 * fill * fade, .055, c.white, .84);
    s.ball(0, .95 + .27 * fill * fade, z, .119 + .15 * fill * fade, c.a, .88);
    follow(s, 2, 0, .95 + .27 * fill * fade, z);
  });

  scene('Pre-Trade Risk and Execution Gateway', s => {
    const { t, p, c, wave, box, path, cylinder, ring } = s;
    const pulse = wave(t * .46);
    cylinder(0, .24, 0, 1.35, .4, c.dark);
    ring(0, .43, 0, 1.29, .055, c.a, .44);
    ring(0, .55, 0, 1.07, .034, c.b, pulse);
    const reserve = step(s, 1, 1.73) - step(s, 2.82, 3);
    for (const side of pair) {
      rack(s, 2.04 * side, 0, 4, side < 0 ? c.gold : c.b, t * .4, .85, 1.52);
      const line = [[2 * side, 1.24, 0], [0, 1.24, 0]];
      s.path(line, .035, side < 0 ? c.a : c.b, .24);
      const travel = side < 0 ? step(s, .14, 1.08) : step(s, 2, 2.83);
      s.packet(line, .999 * (side < 0 ? travel : 1 - travel), .16, side < 0 ? c.a : c.b);
    }
    // Five $20 credits. Four lock into the shield's pedestal.
    for (let i = 0; i < 5; i++) {
      const progress = i === 0 ? 0 : step(s, .94 + i * .08, 1.53 + i * .08) - step(s, 2.82, 3);
      const x = -2.04 + progress * (2.04 + (i - 2.5) * .46);
      const h = (1.47 + i * .151) * (1 - progress) + .55 * progress + .46 * sin(progress * PI);
      cylinder(x, h, 1.02 * progress, .224, .118, c.gold, .21);
      ring(x, h + .061, 1.02 * progress, .155, .017, c.light, .39);
    }
    // Floating tapered shield with a separate lit check on the front face.
    const y = 1.49 + pulse * .24;
    for (let i = -5; i <= 5; i++) {
      const top = y + .87 - .057 * Math.abs(i);
      const bottom = y - .87 + .126 * Math.abs(i);
      const x = .19 * i;
      const z = .41 - .043 * Math.abs(i);
      box(x, (top + bottom) / 2, z, .199, top - bottom, .46, c.mid);
      box(x, (top + bottom) / 2, z + .24, .19, top - bottom - .11, .095, c.ink);
    }
    for (const side of pair) {
      path([[0, y + .86, .66], [side, y + .57, .45], [side, y - .24, .45], [0, y - .89, .66]], .046, c.gold, .4);
    }
    path([[-.54, y, .74], [-.13, y - .36, .8], [.59, y + .4, .71]], .089, reserve > .68 ? c.b : c.mid, (.55 + p * .4) * reserve);
    follow(s, 1, 0, y, .71);
  });

  scene('Ethernet / IPv4 / UDP Front End', s => {
    const { c, box, pad, t, wave } = s;
    pad(-1.65, .22, 0, 1.78, 2.48, c.mid);
    box(-1.8, .89, 0, 1.46, 1.33, 2.18, c.light);
    box(-1.05, .9, 0, .085, 1.07, 1.88, c.ink);
    box(-1.8, 1.68, 0, .87, .25, .78, c.dark);
    const scanX = -.65 + .86 * step(s, 1, 1.91) - .86 * step(s, 2.74, 3);
    const reading = step(s, .92, 1.22) - step(s, 1.87, 2.11);
    s.ring(scanX, .94, 0, .97, .052, c.gold, .15 + .71 * reading, PI / 2, PI / 2);
    follow(s, 1, scanX, 1.91, 0);
    for (let i = 0; i < 8; i++) {
      const z = (i - 3.5) * .205;
      box(-1.61, 1.57, z, 1.03, .04, .102, c.gold);
      const group = i < 2 ? -1 : i < 4 ? 0 : 1;
      const color = [c.a, c.ice, c.b][group + 1];
      const line = [[-1.02, .89, z], [-.26, .89, z], [.84, 1.04, group * 1.06 + z * .25], [1.85, 1.04, group * 1.06]];
      s.path(line, .032, color, .24);
      const progress = .33 * step(s, .28, 1.19) + .66 * step(s, 1.84, 2.67);
      if (group === 1) s.packet(line, progress, .088, color);
      else s.packet(line.slice(0, 2), .99 * step(s, .22 + .12 * i, 1.6), .074, color);
    }
    for (let i = -1; i <= 1; i++) {
      const color = [c.a, c.ice, c.b][i + 1];
      const received = i === 1 ? step(s, 2.32, 2.67) - step(s, 2.83, 3) : 0;
      const y = 1.27 + .23 * wave(t * .53 - i * .15) + .48 * received;
      box(1.91, y / 2, i * 1.06, 1.08, y, .86, c.dark);
      box(1.91, y, i * 1.06, 1.13, .14, .92, color, .26 + .65 * received);
      if (i === 1) follow(s, 2, 1.91, y, 1.06);
    }
  });

  function depthBook(s, candles) {
    const { c, t, wave, box, pad, rod } = s;
    pad(0, .24, 0, 4.96, 2.95, c.gold);
    for (const side of pair) {
      const line = [];
      const color = side < 0 ? c.b : c.hot;
      for (let i = 0; i < 6; i++) {
        const x = side * (.26 + .37 * i);
        const active = side < 0 ? 0 : 1;
        const update = step(s, active + .14, active + .73) - step(s, 2.76, 3);
        const price = .86 + .82 * wave(t * .32 + side * .25 - i * .26) + .09 * i;
        const qty = .41 + .69 * wave(t * .44 + i * .13) + .28 * update;
        if (candles) {
          rod([x, .32, 0], [x, price + .47, 0], .026, c.light);
          box(x, price - .27, 0, .26, qty, .39, color, .35);
          box(x, .35, .9, .23, .2, qty * .68, color, .18 + .32 * update);
          if (i === 3) follow(s, active, x, price - .27, 0);
        } else {
          box(x, .26 + qty / 2, 0, .31, qty, 2.25, c.mid);
          box(x, .3 + qty, 0, .32, .14, 2.26, i ? color : c.white, .35);
        }
        line.push([x, candles ? price : .55 + qty, candles ? -.86 : .47]);
      }
      route(s, line, color, -t * .31, .15);
    }
    const quote = step(s, 1.78, 2.35) - step(s, 2.78, 3);
    if (candles) {
      for (const side of pair) {
        const x = side * (1.62 - 1.32 * quote);
        box(x, .71, 1.19, .48, .11, .51, side < 0 ? c.b : c.hot, .31 + .52 * quote);
        box(x, .8, 1.19, .31, .07, .31, c.gold, .46);
      }
      follow(s, 2, 1.62 - 1.32 * quote, .81, 1.19);
    } else {
      s.ring(0, 1.73 + .26 * quote, 0, .46, .077, c.gold, .51 + .41 * quote, .32 * sin(t));
    }
  }
  scene('Market-by-Order State and Quote Engine', s => depthBook(s, true));
  scene('Direct-Mapped L2 Limit Order Book + BBO Engine', s => depthBook(s, false));

  function clock(s, x, y, z, r, speed, color, elapsed = s.t) {
    const { c, rod, ball, ring } = s;
    rod([x, y, z - .21], [x, y, z], r, c.dark);
    ring(x, y, z, r, .058, color, .35, PI / 2);
    ring(x, y, z + .04, r * .84, .022, c.light, .17, PI / 2);
    for (const scale of [1, .27]) {
      const a = elapsed * speed * scale;
      const d = r * (scale === 1 ? .8 : .48);
      rod([x, y, z + .081], [x + d * sin(a), y + d * cos(a), z + .081], .043, scale === 1 ? c.white : color, .62);
    }
    ball(x, y, z + .105, .095, c.gold);
  }
  function histogram(s, count, z, trigger = false) {
    const { pad, box, wave, t, c } = s;
    pad(0, .26, z, 4.91, 1.05, c.mid);
    for (let i = 0; i < count; i++) {
      const x = (i + .5 - count / 2) * 4.62 / count;
      const sample = !trigger && i === count / 2 ? step(s, 2, 2.44) - step(s, 2.81, 3) : 0;
      const h = .19 + 1.14 * Math.exp(-((x - .69 * sin(t)) ** 2)) * (.4 + .6 * wave(.48 * t - .23 * i)) + .37 * sample;
      box(x, .26 + h / 2, z, 3.8 / count, h, .68, i > count * .72 ? c.hot : c.a, .28);
      box(x, h + .27, z, 3.8 / count, .056, .68, c.light, .24 + .63 * sample);
      if (i === count / 2 && sample > 0) follow(s, 2, x, h + .27, z);
      if (i === 2 && trigger) follow(s, 0, x, h + .27, z);
    }
  }
  scene('Multiclock Latency Telemetry', s => {
    for (let i = -1; i <= 1; i++) clock(s, 1.54 * i, 1.37, -.57, i ? .61 : .81, 2.44 + i, [s.c.b, s.c.gold, s.c.hot][i + 1]);
    histogram(s, 16, .91);
    const travel = step(s, .33, 1.65);
    s.path([[-1.54, 1.37, -.35], [1.54, 1.37, -.35]], .018, s.c.mid);
    s.ball(-1.54 + 3.08 * travel, 1.37, -.35, .136, s.c.white, .84);
  });
  scene('Hardware Nanosecond-Timestamp & Tick-to-Trade Latency Monitor', s => {
    clock(s, 0, 1.23, -.65, 1.13, 5.2, s.c.b);
    s.box(0, 2.47, -.69, .47, .19, .3, s.c.gold);
    for (const side of pair) rack(s, 1.87 * side, -.73, 4, s.c.b, s.t * .8);
    histogram(s, 12, .93);
  });

  scene('Nasdaq OUCH / SoupBinTCP Session', s => {
    const { t, c, box, wave } = s;
    for (const side of pair) {
      const color = side < 0 ? c.a : c.b;
      rack(s, side * 2, 0, 6, color, side * t * .38, .96, 2.11);
      const z = side * .78;
      const y = 1.02 + .35 * side;
      const points = [[1.64 * side, y, z], [-1.64 * side, y, z]];
      s.path(points, .036, color, .36);
      const send = side < 0;
      const travel = send ? .5 * step(s, .09, .98) + .5 * step(s, 1.47, 2.09) : step(s, 2.13, 2.98);
      const x = side * (1.88 - 3.76 * travel);
      const wrapped = send ? step(s, .91, 1.42) : 1;
      box(x, y, z, .71, .46, .56, c.dark);
      box(x, y + .23, z, .43, .075, .41, color, .63);
      for (const edge of pair) box(x + edge * .31, y + (1 - wrapped) * .68, z, .13, .55, .66, c.gold, .49);
      if (send) follow(s, 1, x, y + .24, z);
    }
    s.ring(0, 1.25, 0, 1.14, .051, c.gold, .45, PI / 2, PI / 2 + wave(t * .45) * .55);
  });

  function carousel(s, x, z, r, n, phase, color) {
    const { c, ring, cylinder, box, wave } = s;
    cylinder(x, .32, z, r + .25, .42, c.dark);
    ring(x, .61, z, r - .26, .033, color, .5);
    for (let i = 0; i < n; i++) {
      const a = TAU * i / n;
      const active = wave(phase - i / n) ** 10;
      const h = .27 + .66 * active;
      box(x + r * cos(a), .53 + h / 2, z - r * sin(a), .43, h, 4.55 * r / n, i % 2 ? color : c.light, active * .71, a);
    }
  }
  scene('Host/FPGA DMA Queues', s => {
    const { t, c, chip } = s;
    for (const side of pair) {
      const color = side === 1 ? c.b : c.a;
      carousel(s, 1.31 * side, 0, .92, 12, side * t * .38, color);
      if (side === 1) chip(1.31, .88, 0, .85, .65, .85, color, .46);
      else for (let i = 0; i < 3; i++) s.box(-1.31, .68 + .29 * i, 0, .83, .23, .79, i === 2 ? color : c.mid);
      const z = side * .5;
      const line = [[side * 1.3, 1.2, 0], [side * .71, 1.93, z], [-side * .71, 1.93, z], [-side * 1.3, 1.2, 0]];
      s.path(line, .042, color, .25);
      const n = side === -1 ? 5 : 1;
      for (let i = 0; i < n; i++) {
        const phase = side === -1 ? step(s, .46 + i * .14, 1.48 + i * .14) : step(s, 2.11, 2.97);
        s.packet(line, phase * .999, .14, color);
      }
    }
  });

  // Warp issue, control flow and vector operations.
  scene('GPU Warp Scheduler + Register Scoreboard', s => {
    const { c, t, p, box, rod, ring, cylinder, wave, ball } = s;
    // Inspect the blocked red group, then settle on the cyan ready one.
    const turn = .625 * step(s, 0, .7) + .375 * step(s, .84, 1.79);
    cylinder(0, .26, 0, 1.27, .46, c.dark);
    ring(0, .49, 0, 1.19, .058, c.gold);
    cylinder(0, .78, 0, .78, .55, c.mid);
    for (let layer = 0; layer < 3; layer++) {
      const h = 1.05 + layer * (.34 + .22 * p);
      const a = turn * TAU + layer * .29;
      box(0, h, 0, .96, .2, .96, layer === 2 ? c.light : c.ink, 0, a);
      box(0, h + .1, 0, .84, .053, .84, layer === 2 ? c.a : c.b, .58, a);
    }
    for (let i = 0; i < 8; i++) {
      const a = TAU * i / 8;
      const distance = s.loop(turn - i / 8 + .5) - .5;
      const fire = wave(distance + .5) ** 20;
      const x = 1.98 * cos(a);
      const z = -1.54 * sin(a);
      const blocked = [2, 5, 7].includes(i);
      const color = blocked ? c.gold : c.b;
      const h = .48 + fire * .73;
      box(x, h / 2, z, .8, h, .63, c.dark, 0, a);
      box(x, h, z, .81, .12, .64, color, .48 * fire, a);
      for (let j = -1; j <= 1; j++) {
        box(x + .19 * j * sin(a), h + .11, z + .19 * j * cos(a), .54, .074, .104,
          j === 0 && blocked ? c.hot : c.light, fire, a);
      }
      rod([x, h, z], [0, 1.36, 0], .026, color, fire);
      if (i === 0) {
        const flight = step(s, 1.95, 2.67);
        if (flight > .001 && flight < .999) {
          s.packet([[x, h + .17, z], [0, 1.93 + p * .44, 0]], flight, .188 * sin(PI * flight), c.white);
        }
        follow(s, 1, x, h + .17, z);
      }
    }
    const tip = polar(1.25, TAU * turn, 1.67 + p * .28 + .08 * sin(t * 2.4));
    ring(0, tip[1], 0, 1.25, .031, c.a, .62);
    ball(...tip, .126, c.white, .95);
    rod([0, tip[1], 0], tip, .039, c.gold, .56);
    follow(s, 2, 0, 1.86 + p * .44, 0);
  });

  scene('SIMT Reconvergence (IPDOM) Stack', s => {
    const { t, p, c, box, pad } = s;
    pad(0, .25, 0, 2.98, 2.4, c.mid);
    for (let i = 0; i < 4; i++) {
      const y = .41 + i * (.33 + p * .105);
      box(0, y, 0, 2.73, .23, 1.85, c.dark);
      for (let j = 0; j < 8; j++) {
        const active = [255, 240, 192, 48][i] & (1 << j);
        box((j - 3.5) * .313, y, .942, .24, .123, .046, active ? c.b : c.mid, active ? .6 : 0);
      }
    }
    const split = step(s, .08, .89) - step(s, 2.02, 2.81);
    for (const side of pair) {
      const color = side < 0 ? c.a : c.b;
      const x = side * (.69 + split * 1.07);
      const y = 1.91 + .36 * p + .18 * split;
      s.chip(x, y, 0, 1.23, .26, 1.67, color, .42);
      follow(s, side < 0 ? 0 : 2, x, y + .13, 0);
      route(s, [[x, y, .68], [side * 2.32, 1.32, 1.02], [side * 2.32, .52, 1.02], [0, .48, 0]], color, t * .36);
    }
  });

  scene('Output-Stationary Systolic GEMM', s => {
    const { c, t, pad, box, wave } = s;
    pad(.16, .23, .15, 3.48, 2.93, c.mid);
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * .84 + .16;
      const z = (i - 1.5) * .68 + .15;
      route(s, [[-2.46, .77, z], [2.39, .77, z]], c.a, t * .35 - i * .15);
      route(s, [[x, 1.5, -1.55], [x, .74, -.92], [x, .74, 1.48]], c.b, t * .35 - i * .15);
      s.box(-2.19, .48, z, .53, .85, .42, c.a, .25);
      for (let j = 0; j < 4; j++) {
        const target = i === 2 && j === 2;
        const hold = step(s, 1.81, 2.18) - step(s, 2.89, 3);
        const fire = target ? .18 + .82 * hold : .57 * wave(t * .51 - (i + j) / 8) ** 4;
        const h = .53 + fire * 1.23;
        const depth = (j - 1.5) * .68 + .15;
        box(x, .24 + h / 2, depth, .68, h, .57, c.dark);
        box(x, h + .31, depth, .68, .13, .57, fire > .6 ? c.a : c.b, fire * .7);
        box(x, h + .39, depth, .36, .045, .26, c.light, fire);
        if (target) follow(s, 2, x, h + .39, depth);
      }
    }
    // Feed two terms from each direction into the same stationary cell.
    const inputs = [
      [[-2.19, .91, .49], [-1.58, 1.84, .49], [.58, 1.84, .49], [.58, 1.18, .49]],
      [[.58, 1.48, -1.54], [.58, 1.88, -1.31], [.58, 1.88, .49], [.58, 1.18, .49]]
    ];
    inputs.forEach((points, i) => {
      const color = i ? c.b : c.a;
      s.path(points, .029, color, .47);
      for (let n = 0; n < 2; n++) {
        const f = step(s, i + n * .27, i + .74 + n * .27);
        if (f < .999) s.packet(points, f, .144, color);
      }
    });
  });

  function fabric(s, mode) {
    const { t, c, box, wave, loop } = s;
    const outputs = { crossbar: 4, coalesce: 2, switch: 4, gather: 3, interrupt: 2 }[mode];
    const n = mode === 'switch' ? 4 : mode === 'interrupt' ? 6 : 8;
    const slot = Math.floor(loop(t * .25) * outputs);
    const gather = mode === 'gather';
    for (let i = 0; i < outputs; i++) {
      const z = (i + .5 - outputs / 2) * 3 / outputs;
      const h = .98 + .7 * wave(t * .36 - i / outputs);
      if (mode === 'interrupt') rack(s, 2, z, 5, i ? c.b : c.a, t * .61, .87, 1.26);
      else s.chip(1.98, h / 2, z, .9, h, 2.57 / outputs, i % 2 ? c.a : c.b, .32);
    }
    for (let i = 0; i < n; i++) {
      const z = (i + .5 - n / 2) * 3 / n;
      const bank = mode === 'coalesce' ? Math.floor(i / 4) : mode === 'switch' ? (i + slot) % outputs : [0, 2, 0, 3, 1, 2, 3, 1][i] % outputs;
      const target = (bank + .5 - outputs / 2) * 3 / outputs;
      const color = bank % 2 ? c.a : c.b;
      const h = gather ? 1.56 - i * .14 : .43 + .84 * wave(.44 * t - i / n);
      box(-1.99, h / 2, z, .88, h, 2.47 / n, c.mid);
      box(-1.99, h, z, .92, .13, 2.49 / n, color, .42);
      const lift = mode === 'coalesce' ? 1.21 : 1.18 + (i % 4) * .31;
      const line = [[-1.8, h, z], [-.9, lift, z], [.78, lift, target], [1.68, .85, target]];
      if (mode === 'crossbar' && bank === 0) {
        // Two lanes target bank zero. Only one request may leave at a time.
        const start = i === 0 ? 1 : 2;
        const travel = step(s, start, start + .91);
        s.path(line, .049, color, .4);
        s.packet(line, .231 + .768 * travel, .152, c.white);
        if (i === 0) follow(s, 1, -.9, lift, z);
      } else if (mode === 'coalesce') {
        s.path(line, .032, color, .16);
        const travel = step(s, i % 4 * .18, 1.57 + i % 4 * .09);
        if (travel < .999) s.packet(line.slice(0, 3), travel, .108, color);
      } else {
        route(s, line, color, t * .44 - i * .19, .109);
      }
      if (mode === 'crossbar' || mode === 'switch') box(-.9, lift, z, .18, .18, .19, c.light);
    }
    if (mode === 'coalesce') for (const side of pair) {
      const color = side > 0 ? c.a : c.b;
      port(s, .83, 1.1, side * .75, color, .42);
      const merge = step(s, 1.51, 1.93) - step(s, 2.61, 2.99);
      if (merge > .01) s.ball(.92 + .93 * step(s, 2, 2.78), 1.2, side * .75, .241 * merge, color, .91);
    }
    if (gather) s.ring(0, 1.43, 0, 1.07, .084, c.gold, .25, PI / 2, t * .55);
    if (mode === 'switch') {
      carousel(s, 0, 0, .77, 8, t * .25, c.gold);
      follow(s, 1, ...polar(.77, TAU * (t * .25 + .5), 1.19));
    }
    if (mode === 'interrupt') s.cylinder(0, .74, 0, .54, 1.42, c.gold);
  }
  scene('SIMT Bank-Conflict Crossbar', s => fabric(s, 'crossbar'));
  scene('Memory-Coalescing Unit', s => fabric(s, 'coalesce'));
  scene('SIMT Register-File Operand Collector', s => fabric(s, 'gather'));
  scene('Input-Queued Packet Switch with iSLIP Scheduling', s => fabric(s, 'switch'));
  scene('Multi-Context RISC-V PLIC Interrupt Controller', s => fabric(s, 'interrupt'));

  scene('2:4 Structured-Sparsity Engine', s => {
    const { c, t, wave, pad, box } = s;
    pad(-1.31, .23, 0, 2.56, 2.96, c.mid);
    pad(1.74, .23, 0, 1.5, 2.96, c.gold);
    for (let i = 0; i < 4; i++) {
      const z = (i - 1.5) * .69;
      const pulse = .28 * wave(t * .46 - i / 4) + .72 * (1 - step(s, .95, 2.03) + step(s, 2.8, 3));
      for (let j = 0; j < 4; j++) {
        const retained = [5, 6, 9, 10][i] & (1 << j);
        const h = retained ? .57 + .47 * pulse : .16;
        box(-2.2 + .59 * j, .24 + h / 2, z, .48, h, .55, retained ? c.b : c.mid, retained ? .3 : 0);
      }
      for (let j = 0; j < 2; j++) {
        const h = .68 + .66 * (1 - pulse);
        box(1.43 + .62 * j, .24 + h / 2, z, .54, h, .55, j ? c.gold : c.a, .29);
      }
      const line = [[-.84, 1.08, z], [.48, 1.78, z / 2], [1.43, 1.17, z]];
      s.path(line, .031, c.ice, .21);
      for (let j = 0; j < 2; j++) {
        const f = step(s, .71 + j * .47, 1.9 + j * .47);
        if (f < .999) s.packet(line, f, .114, c.white);
      }
    }
    s.ring(.48, 1.69, 0, .79, .081, c.light, .27, PI / 2, PI / 2);
  });

  // Streaming comparisons and arithmetic.
  function ranks(s, topK) {
    const { c, t, loop, wave, box, pad } = s;
    const n = topK ? 7 : 9;
    pad(0, .22, -.42, 4.95, 1.68, c.gold);
    const insert = step(s, 1.26, 1.93) - step(s, 2.81, 3);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 4.72 / n;
      const pick = topK ? i < 3 : i === 0;
      const color = pick ? c.a : c.b;
      const score = [9, 7 + insert, 5 + 2 * insert, 4 + insert, 3 + insert, 2 + insert, 1 + insert][i];
      const h = .36 + (topK ? score * .153 : (i + 1) * .153) + .056 * wave(t * .4 - i * .082);
      box(x, .23 + h / 2, -.44, 3.86 / n, h, 1.23, c.dark);
      box(x, .28 + h, -.44, 3.96 / n, .14, 1.27, color, .39);
      box(x, h + .44, -.44, 2.9 / n, .19, .84, pick ? c.gold : c.mid);
      if (pick) s.ball(x, h + .73, -.44, .145, c.white, .88);
    }
    for (const side of pair) s.rod([-2.35, .36, 1 + .32 * side], [2.35, .36, 1 + .32 * side], .06, c.mid);
    for (let i = 0; i < 7; i++) {
      const u = loop(t * .18 + i / 7);
      box(2.35 - 4.7 * u, .57, 1, .43, .29, .48, c.mid, .11);
    }
    const x = 1.95 - (topK ? 3.3 : 3) * step(s, .21, 1.91);
    const intake = step(s, .91, 1.91);
    const token = 1 - step(s, 1.82, 2.05);
    if (token > .02) box(x, .91 + 1.31 * intake, 1 - 1.44 * intake, .41 * token, .32 * token, .44 * token, c.a, .57);
    follow(s, 0, x, .91, 1);
    follow(s, 1, x, .91 + 1.31 * intake, 1 - 1.44 * intake);
  }
  scene('Hardware Priority Queue', s => ranks(s, false));
  scene('Streaming Top-K Engine', s => ranks(s, true));

  // Each column is a parallel stage. Its destination permutation defines
  // the topology of the wire bundle and the paths the lit operands follow.
  function network(s, stages, rising = false) {
    const { c, t, wave, box } = s;
    const count = stages[0].length;
    const at = (j, i) => [
      -2.19 + j * 4.38 / stages.length,
      rising ? .56 + j * .53 : .88 + .52 * wave(.38 * t - j * .19 - i * .08),
      (i - (count - 1) / 2) * 2.79 / count
    ];
    for (let j = 0; j <= stages.length; j++) {
      const x = at(j, 0)[0];
      s.pad(x, .25, 0, .73, 3, c.mid);
      for (let i = 0; i < count; i++) {
        const [x, y, z] = at(j, i);
        const color = i % 2 ? c.a : c.b;
        box(x, .25 + (y - .25) / 2, z, .51, y - .25, 2.25 / count, c.dark);
        box(x, y, z, .55, .14, 2.27 / count, color, .48);
        if (j < stages.length) {
          const to = stages[j][i];
          const line = [at(j, i), at(j + 1, to)];
          if (i < to) line.splice(1, 0, [x + 2.19 / stages.length, y + .43, (z + at(j + 1, to)[2]) / 2]);
          route(s, line, color, .69 * t - i * .13 - j, .103);
        }
      }
    }
  }
  scene('Segmented Prefix-Sum (Kogge-Stone)', s => network(s, [[1, 2, 3, 4, 5, 5], [2, 3, 4, 5, 4, 5], [4, 5, 2, 3, 4, 5]], true));
  scene('Bitonic Sorting Network', s => network(s, [[1, 0, 3, 2], [2, 3, 0, 1], [1, 0, 3, 2]]));
  scene('Hard-Decision Viterbi Decoder (rate-1/2, K=3)', s => network(s, [[0, 2, 1, 3], [1, 3, 0, 2], [0, 0, 2, 2]], true));
  scene('Pipelined Radix-2 DIT FFT (N=16, Q1.15)', s => network(s, [[3, 2, 1, 0], [1, 0, 3, 2], [2, 3, 0, 1], [1, 0, 3, 2]]));

  scene('IEEE-754 binary32 FP Adder', s => {
    const { t, c, pad, box, wave } = s;
    pad(-.5, .24, 0, 3.97, 2.8, c.mid);
    for (const side of pair) {
      const delta = side === 1 ? .67 * wave(t * .33) : 0;
      const y = side === 1 ? .82 : 1.37;
      for (let i = 0; i < 8; i++) {
        const h = i < 3 ? y : y * .66;
        box(-2.23 + .37 * i + delta, .24 + h / 2, side * .69, .3, h, 1.02, !i ? c.hot : i < 3 ? c.a : c.b, .23);
      }
      route(s, [[.41 + delta, y, side * .69], [1.85, 1.07, 0]], c.gold, t * .69);
    }
    s.cylinder(1.89, .74, 0, .62, 1.48, c.dark);
    s.ring(1.89, 1.49, 0, .56, .057, c.gold, .5);
    box(1.89, 1.6, 0, .77, .09, .16, c.white, .65);
    box(1.89, 1.6, 0, .16, .09, .77, c.white, .65);
  });

  scene('Radix-4 Booth Multiplier', s => {
    const { c, box, t, wave } = s;
    for (let j = 0; j < 4; j++) {
      const y = .31 + j * .53;
      const shift = (.46 * wave(.42 * t + j * .14) - .23) * j;
      const width = 4.22 - .43 * j;
      box(shift, y, 0, width, .23, 2.08, c.dark);
      for (let i = 0; i < 8; i++) {
        const x = shift + (i - 3.5) * width / 8;
        box(x, y + .2, 0, width / 10, .19, 2.15, (i + j) % 3 ? c.mid : c.a, .23);
        box(x, y, 1.05, width / 11, .096, .056, c.b, wave(t * .66 - i * .077 + j * .2));
      }
    }
    for (const side of pair) route(s, [[side, 2.13, -1], [side * 2.32, 1.26, 0], [side * 1.98, .4, 1]], c.b, t * .53, .15);
  });

  function shiftRegister(s, n, taps, parallel) {
    const { c, t, wave, pad, box } = s;
    pad(0, .23, .52, 4.96, 1.59, c.mid);
    const xAt = i => (i + .5 - n / 2) * 4.65 / n;
    for (let i = 0; i < n; i++) {
      const active = wave(t * .58 - i / n);
      const h = .44 + .65 * active;
      const x = xAt(i);
      box(x, h / 2 + .24, .52, 3.92 / n, h, 1.07, c.dark);
      box(x, h + .31, .52, 3.95 / n, .14, 1.1, taps.includes(i) ? c.a : c.b, active * .51);
      if (taps.includes(i)) {
        route(s, [[x, .74, .39], [x, 1.94, -.56], [parallel ? 0 : xAt(n - 1), 1.94, -.56]], c.a, t * .52 + i / n);
        s.ball(x, 1.94, -.56, .16, c.gold);
      }
    }
    if (parallel) s.chip(0, 1.94, -.64, 1.02, .56, 1.17, c.gold, .53);
    else route(s, [[xAt(n - 1), 1.94, -.56], [xAt(n - 1), 1.3, -1.33], [xAt(0), 1.3, -1.33], [xAt(0), .83, .46]], c.b, t * .47, .17);
  }
  scene('Parallel CRC-32 (Ethernet FCS)', s => shiftRegister(s, 10, [0, 2, 4, 7, 9], true));
  scene('Reed–Solomon RS(n,k) Systematic Encoder over GF(2^M)', s => shiftRegister(s, 7, [1, 3, 5, 6], false));

  function trace(s, x1, x2, z, offset, step, rate, color) {
    const points = [];
    for (let i = 0; i <= 20; i++) {
      const v = sin(s.t * rate + i * step + offset);
      points.push([x1 + (x2 - x1) * i / 20, 1.16 + .56 * v, z]);
    }
    route(s, points, color, .41 * s.t);
  }
  scene('CORDIC Sine / Cosine', s => {
    const { c, t, ring, rod, ball, pad } = s;
    // Aim for 30 degrees by adding or subtracting smaller elementary angles.
    const goal = PI / 6;
    let a = 0;
    for (let i = 0; i < 7; i++) {
      a += Math.sign(goal - a) * Math.atan(2 ** -i) * step(s, 1 + i * .135, 1.13 + i * .135);
    }
    a = (a + (goal - a) * step(s, 1.94, 2.08)) * (1 - step(s, 2.79, 2.99));
    const target = [-1.37 + .88 * cos(goal), 1.32 + .88 * sin(goal), .11];
    pad(-1.37, .22, 0, 2.28, 1.67, c.mid);
    ring(-1.37, 1.32, 0, 1.04, .106, c.gold, 0, PI / 2);
    ring(-1.37, 1.32, 0, .88, .034, c.ice, .33, PI / 2);
    for (let i = 0; i < 12; i++) {
      const b = TAU * i / 12;
      ball(-1.37 + cos(b), 1.32 + sin(b), .09, .049, c.light, .5);
    }
    const tip = [-1.37 + .88 * cos(a), 1.32 + .88 * sin(a), .11];
    ring(...target, .17, .036, c.b, .89, PI / 2);
    follow(s, 0, ...target);
    follow(s, 1, ...tip);
    rod([-1.37, 1.32, .11], tip, .055, c.light, .44);
    ball(...tip, .131, c.a, .71);
    for (const i of [0, 1]) {
      const z = i ? -.66 : .66;
      const color = i ? c.a : c.b;
      trace(s, -.22, 2.42, z, i * PI / 2 + a, .36, 0, color);
      rod([-.22, 1.16, z], [2.43, 1.16, z], .025, c.mid);
    }
    const sine = 1.16 + .56 * sin(a);
    ball(-.22, sine, .66, .115, c.b, .73);
    follow(s, 2, -.22, sine, .66);
  });

  function scan(s, mode) {
    const { t, c, pad, box, wave, loop } = s;
    const ecc = mode === 'ecc';
    const cam = mode === 'cam';
    const n = ecc ? 9 : cam ? 6 : 8;
    const m = ecc ? 8 : 5;
    const position = cam
      ? (.75 + .25 * sin(3.4 * t)) * (1 - step(s, 1.65, 2.23)) + .75 * step(s, 1.65, 2.23)
      : wave(.28 * t);
    pad(0, .23, 0, 4.98, 2.97, c.mid);
    for (let j = 0; j < m; j++) {
      for (let i = 0; i < n; i++) {
        const x = 4.5 * ((i + .5) / n - .5);
        const z = 2.75 * ((j + .5) / m - .5);
        const hit = Math.abs(position * (cam ? m - 1 : n - 1) - (cam ? j : i)) < .48;
        const fault = (ecc && i === 3 && j === 5 && (s.beat ?? 0) < 2.56) ||
          (mode === 'bist' && i === 7 && j === 1 && (s.beat ?? 0) >= 2);
        const h = fault ? 1.09 + wave(.48 * t) * .41 : hit ? .79 : .34;
        const color = fault ? c.hot : hit ? c.b : ecc && i === 8 ? c.a : (i + j * 3) % 5 < 2 ? c.mid : c.dark;
        box(x, h / 2 + .24, z, 3.9 / n, h, 2.34 / m, color, hit || fault ? .51 : 0);
      }
    }
    const x = cam ? 2.33 : (position - .5) * 4.13;
    const z = cam ? (position - .5) * 2.25 : 1.48;
    for (const side of pair) {
      s.cylinder(cam ? side * x : x, .89, cam ? z : side * z, .092, 1.69, c.gold);
    }
    box(cam ? 0 : x, 1.76, cam ? z : 0, cam ? 4.78 : .16, .16, cam ? .16 : 3.09, c.a, .62);
    if (ecc) {
      const fixed = step(s, 2.47, 2.67);
      s.ring(-.5, 1.93 - 1.19 * fixed, .516, .37, .047, fixed > .5 ? c.b : c.hot, .74);
      follow(s, 2, -.5, 1.48 - .87 * fixed, .516);
    } else if (cam) {
      follow(s, 0, -x, 1.76, z);
      follow(s, 1, 0, 1.76, z);
      follow(s, 2, 1.88, 1.01, .55);
    } else {
      route(s, [[-2.3, .85, 1.53], [2.3, .85, 1.53]], c.ice, position, .15);
      follow(s, 1, x, 1.76, 0);
      follow(s, 2, 1.97, 1.31, -.55);
    }
  }
  scene('SECDED (72,64) Hamming ECC', s => scan(s, 'ecc'));
  scene('Pipelined Ternary CAM (TCAM) Lookup Engine', s => scan(s, 'cam'));
  scene('March C− SRAM Memory Built-In Self-Test Controller', s => scan(s, 'bist'));

  // Interfaces and clock domains.
  function bus(s, lanes, dir, mode) {
    const { c, t, box, wave, pad } = s;
    for (const side of pair) {
      const color = side < 0 ? c.a : c.b;
      if (mode === 'register' && side > 0) rack(s, 2, 0, 6, c.b, .64 * t, .91, 2.64);
      else if (mode === 'serial') port(s, side * 2.03, 1.04, 0, color, .55);
      else {
        pad(2 * side, .23, 0, .96, 2.89, color);
        s.chip(2 * side, .86, 0, .91, 1.19, 2.53, color, .29);
      }
    }
    for (let i = 0; i < lanes; i++) {
      const z = (i + .5 - lanes / 2) * (mode === 'serial' ? .61 : 2.63 / lanes);
      const color = dir[i] > 0 ? c.a : c.b;
      const y = .96 + (mode === 'train' ? .42 * wave(.37 * t + i / lanes) : 0);
      const phase = dir[i] * .48 * t + i / lanes;
      route(s, [[-1.87, y, z], [1.87, y, z]], color, phase, .143);
      for (let j = 0; j < 7; j++) {
        const x = (j - 3) * .43;
        const high = (i + j * 3) % 5 < 2;
        if (mode === 'serial') {
          box(x, y + (i ? -.29 : .29), z, .35, .31, .36, high ? color : c.mid, wave(phase - j / 7) * .62);
        } else if (mode === 'register') {
          box(x, .56, z, .34, .47, .39, high ? c.mid : c.dark, .09);
        } else if (mode === 'train') {
          if (j % 3 === 0) s.ring(x, y, z, .26, .054, c.light, .17, PI / 2, PI / 2);
        } else {
          const h = .38 + .94 * wave(phase - j * .22) ** 2;
          box(x, h / 2 + .18, z, .31, h, 1.77 / lanes, high ? color : c.mid, .22);
        }
      }
    }
    if (mode === 'serial') for (const i of [-1, 0, 1]) s.ring(i, 1.02, 0, .79, .043, c.gold, .25, PI / 2, PI / 2 + .29 * sin(t + i));
    if (mode === 'i2c') for (const side of pair) s.cylinder(.81 * side, 1.1, 0, .19, 2.08, c.gold);
    if (mode === 'spi') s.ring(0, 1.68, 0, 1.02, .061, c.gold, .4, .28 * sin(t), t);
  }
  scene('AXI4-Lite Register Block', s => bus(s, 5, [1, 1, -1, 1, -1], 'register'));
  scene('I²C Master Controller', s => bus(s, 2, [1, -1], 'i2c'));
  scene('SPI Master (all 4 modes)', s => bus(s, 4, [1, 1, -1, 1], 'spi'));
  scene('UART (TX + RX)', s => bus(s, 2, [1, -1], 'serial'));
  scene('PCIe-Style Link Training and Status State Machine', s => bus(s, 4, [1, -1, 1, -1], 'train'));

  function belt(s, count, z, phase, color, skew = 0) {
    const { t, loop, c, box, pad } = s;
    pad(0, .24, z, 4.95, .73, c.mid);
    for (let i = 0; i < count; i++) {
      const x = loop(phase + i / count + skew);
      const h = .32 + .58 * sin(x * PI);
      box(4.71 * (x - .5), .31 + h / 2, z, 3.91 / count, h, .6, c.dark);
      box(4.71 * (x - .5), h + .34, z, 3.93 / count, .099, .61, !i ? c.white : color, .25 + .18 * sin(1.5 * t + i));
    }
  }
  scene('Async (Dual-Clock) FIFO', s => {
    for (const side of pair) clock(s, 1.39 * side, 1.34, -.68, .83, 2.4 + side, side > 0 ? s.c.a : s.c.b);
    belt(s, 8, .84, s.t * .27, s.c.b);
  });
  scene('Synchronous FIFO', s => {
    belt(s, 7, 0, s.t * .31, s.c.a);
    for (const side of pair) {
      s.rod([-2.32, .45, side * .79], [2.32, .45, side * .79], .093, s.c.mid);
      for (let i = 0; i < 7; i++) {
        const h = .54 + .92 * s.wave(.38 * s.t - i / 7);
        s.cylinder((i - 3) * .7, h / 2, side, .194, h, s.c.b, .35);
      }
    }
  });
  scene('Multi-Lane SerDes PCS Deskew and Elastic Buffer', s => {
    for (let i = -1; i <= 1; i++) belt(s, 7, i * .89, .27 * s.t, i ? s.c.b : s.c.a, i * .33 * s.wave(.33 * s.t));
    s.ring(.76, 1.32, 0, 1.22, .065, s.c.gold, .49, PI / 2, PI / 2);
  });

  scene('Sequential Integer Divider', s => {
    const { t, c, wave, box } = s;
    const h = .72 + 1.26 * wave(t * .29);
    for (let i = 0; i < 8; i++) {
      const y = .19 + i * .26;
      box(-1.46, y, 0, 1.63, .21, 1.84, y <= h ? c.b : c.dark, y <= h ? .26 : 0);
    }
    box(-1.46, h, 0, 1.98, .085, 2.15, c.white, .74);
    for (const side of pair) {
      const value = side === 1 ? h : 2.7 - h;
      s.cylinder(1.49, value / 2, side * .78, .61, value, side > 0 ? c.a : c.gold);
      follow(s, side > 0 ? 1 : 2, 1.49, value, side * .78);
      route(s, [[-.53, h, 0], [.43, h, side * .78], [1.49, value + .1, side * .78]], c.ice, t * .58, .144);
    }
  });
  scene('Round-Robin Arbiter', s => {
    const { c, t, rod, ball } = s;
    carousel(s, 0, 0, 1.36, 12, .24 * t, c.b);
    const tip = polar(1.35, .24 * TAU * t + PI, 1.72);
    s.cylinder(0, 1.04, 0, .52, 1.34, c.mid);
    rod([0, 1.74, 0], tip, .088, c.gold, .38);
    ball(...tip, .205, c.a, .78);
    for (const side of pair) rack(s, side * 2.11, 0, 4, c.a, side * .45 * t, .67);
  });

  // Trading primitives and protocol transforms.
  function codec(s, n, m, reverse) {
    const { c, t, box, wave } = s;
    for (const side of pair) {
      const count = side < 0 ? n : m;
      const color = side < 0 ? c.a : c.b;
      const x = side * 1.68;
      s.pad(x, .24, 0, 1.5, 2.91, c.mid);
      for (let i = 0; i < count; i++) {
        const z = (i + .5 - count / 2) * 2.71 / count;
        const phase = t * .41 - i / count - side * .2;
        const h = .41 + .85 * wave(phase);
        box(x, .24 + h / 2, z, 1.22, h, 2.27 / count, c.dark);
        box(x, .28 + h, z, 1.24, .13, 2.28 / count, color, .35);
        route(s, [[side * 1.1, h + .24, z], [0, 1.18, 0]], color, -phase * side, .092);
      }
    }
    if (reverse) {
      for (let i = -1; i <= 1; i++) s.ring(i * .29, 1.19, 0, .91 - i * .14, .059, i ? c.mid : c.gold, .34, PI / 2, PI / 2);
    } else {
      s.cylinder(0, .96, 0, .56, 1.92, c.mid);
      s.chip(0, 1.98, 0, 1.31, .29, 1.48, c.gold, .37);
    }
  }
  scene('Cut-Through Streaming Market-Data Feed Parser', s => codec(s, 2, 6, false));
  scene('Cut-Through Order-Entry Egress Serializer', s => codec(s, 8, 1, true));
  scene('8b/10b Line Encoder (Widmer/Franaszek)', s => codec(s, 8, 10, false));
  scene('Redundant A/B Market-Data Feed Arbiter', s => codec(s, 2, 1, true));

  scene('Pre-Trade Risk Check Gate (Market-Access Firewall)', s => {
    const { c, t, wave, box, pad } = s;
    pad(0, .23, 0, 4.33, 2.62, c.gold);
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * .87;
      const h = i === 4 ? .92 - .92 * (step(s, 1.25, 1.84) - step(s, 2.78, 2.98)) : .75 + .25 * wave(t * .43 - i / 5);
      const color = h < .36 ? c.hot : c.b;
      for (const side of pair) box(x, 1.19, side, .27, 1.91, .31, c.mid);
      box(x, .92 + h * .96, 0, .41, 1.25, 1.75, c.dark);
      box(x, .38 + h * .96, 0, .45, .18, 1.84, color, .64);
    }
    const orderX = -2.39 + step(s, .11, 2.19) * 3.65;
    for (const side of pair) s.rod([-2.4, .62, side * .39], [2.4, .62, side * .39], .036, c.a, .19);
    box(orderX, .63, 0, .48, .42, .93, orderX > 1.14 ? c.hot : c.a, .69);
    follow(s, 0, orderX, .83, 0);
  });
  scene('Tick-to-Trade Marketable-Order Trigger Engine', s => {
    const { c, t, box, wave } = s;
    histogram(s, 12, .91, true);
    const trigger = step(s, .81, 1.55) - step(s, 2.76, 2.98);
    const h = 1.73 - .72 * trigger;
    // A thin threshold stays readable without hiding the moving price bars.
    box(0, h, 1.35, 4.8, .089, .094, c.hot, .62);
    follow(s, 1, .35, h, 1.35);
    for (let i = 0; i < 3; i++) s.ring(1.41, 1.17, -.64, .28 + i * .33, .062, i === 1 ? c.a : c.ice, .33, PI / 2);
    const line = [[-2.29, h, 1.35], [-1, h, -.65], [1.41, 1.18, -.65]];
    s.path(line, .039, c.gold, .27);
    s.packet(line, .999 * step(s, 1.56, 2.76), .176, c.gold);
  });

  scene('AES-128 Block-Cipher Encryption Core (FIPS-197)', s => {
    const { t, c, wave, box, pad } = s;
    pad(0, .25, 0, 3.46, 3.07, c.gold);
    for (let i = 0; i < 4; i++) {
      const z = (i - 1.5) * .71;
      const shift = .67 * (wave(t * .27 - i * .14) - .5);
      for (let j = 0; j < 4; j++) {
        const x = (j - 1.5) * .68 + shift;
        const h = .46 + 1.06 * wave(t * .34 + j * .25 - i * .13);
        box(x, .25 + h / 2, z, .62, h, .61, c.dark);
        box(x, h + .33, z, .62, .16, .61, (i + j) % 2 ? c.a : c.b, .4);
        box(x, h + .45, z, .24, .08, .24, c.light);
      }
    }
    for (const side of pair) rack(s, side * 2.14, 0, 6, c.gold, t * .51 * side, .63, 2.39);
  });
  scene('SHA-256 Cryptographic Hash Core (FIPS 180-4)', s => {
    const { t, c, box } = s;
    carousel(s, 0, 0, 1.28, 16, t * .22, c.a);
    for (let i = 0; i < 8; i++) {
      const a = i * .39 + t * .66;
      const y = .74 + .193 * i;
      box(0, y, 0, 1.18, .16, 1.18, i % 2 ? c.mid : c.b, .16, a);
      box(...polar(.48, a, y), .14, .19, .96, c.gold, .25, a);
    }
    for (const side of pair) port(s, side * 2.1, .88, 0, c.b);
  });

  // Pipelines, memory hierarchy and interconnect.
  scene('5-Stage Pipelined RISC-V RV32I Integer Core', s => {
    const { c, t, pad, wave, box } = s;
    pad(0, .23, 0, 4.92, 2.78, c.mid);
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * .94;
      const pulse = .23 * wave(t * .47 - i / 5) + .77 * wave(((s.beat ?? 0) - i * .6) / 3 + .4) ** 8;
      const h = .58 + .87 * pulse;
      s.chip(x, h / 2 + .24, 0, .82, h, 1.94, i === 2 ? c.a : c.b, pulse * .58);
      if (i % 2 === 0) follow(s, i / 2, x, h + .24, 0);
      for (let j = -1; j <= 1; j++) box(x + .19 * j, .34, 1.09, .12, .21, .41, c.gold);
    }
    route(s, [[1.86, 1.28, 0], [1.86, 2.06, -.89], [-.94, 2.06, -.89], [-.94, 1.19, 0]], c.gold, t * .46, .164);
  });

  function banks(s, mode) {
    const { c, t, box, wave, pad } = s;
    const n = mode === 'dram' ? 6 : 4;
    const m = mode === 'miss' ? 3 : 5;
    const depth = mode === 'dram' ? 1.77 : 2.37;
    for (let i = 0; i < n; i++) {
      const x = (i + .5 - n / 2) * 4.85 / n;
      const phase = t * .32 - i / n;
      const color = i % 2 ? c.a : c.b;
      pad(x, .26, -.33, 4.55 / n, depth + .11, color);
      for (let j = 0; j < m; j++) {
        const pulse = wave(phase - j / m) ** 7;
        const z = -.34 + pulse * .67;
        const y = .48 + .33 * j;
        box(x, y, z, 4.11 / n, .27, depth, j === m - 1 ? c.mid : c.dark);
        box(x, y, z + depth / 2, 3.32 / n, .102, .058, color, .23 + .61 * pulse);
      }
      if (mode === 'dram') {
        s.cylinder(x, .63, 1.15, .26, 1.21, c.mid);
        s.ring(x, 1.17, 1.15, .26, .052, color, .61);
      } else if (mode === 'miss') {
        const points = [[x, 1.18, 1.13], [x, 1.94, .75], [0, 2.26, -.63]];
        route(s, points, color, phase, .16);
      }
    }
    if (mode === 'miss') s.chip(0, 2.21, -.63, 1.71, .34, 1.31, c.gold, .48);
    else route(s, [[-2.32, .64, 1.51], [2.32, .64, 1.51]], c.gold, t * .42, .13);
  }
  scene('4-Way Set-Associative Write-Back L1 Data Cache', s => banks(s, 'ways'));
  scene('FR-FCFS DRAM Memory Controller (JEDEC-style bank scheduler)', s => banks(s, 'dram'));
  scene('Non-Blocking Cache MSHR Bank', s => banks(s, 'miss'));

  scene('RISC-V Sv32 MMU (TLB + hardware page-table walker)', s => {
    const { c, t, wave, box } = s;
    rack(s, -2.03, 0, 6, c.b, t * .44, .89, 2.45);
    for (let i = 0; i < 2; i++) {
      const x = -.48 + i * 1.91;
      const y = .47 + i * .96;
      s.pad(x, y, 0, 1.79, 2.88, c.gold);
      for (let j = 0; j < 5; j++) {
        const h = .23 + .54 * wave(t * .43 - j / 5 - i * .5) ** 6;
        box(x, y + h / 2, (j - 2) * .54, 1.52, h, .42, j % 2 ? c.a : c.mid, h * .46);
      }
    }
    route(s, [[-2, 1.95, 0], [-.48, .97, 0], [-.48, 2.23, .69], [1.43, 2.23, .69]], c.ice, t * .38, .157);
  });

  function dispatch(s, mode) {
    const { t, c, box, wave } = s;
    const issue = mode === 'issue';
    const split = mode === 'axi';
    const count = split ? 2 : 3;
    for (let i = 0; i < count; i++) {
      const z = (i - (count - 1) / 2) * 2.9 / count;
      const color = [c.a, c.b, c.gold][i];
      const phase = t * (issue ? .23 + i * .11 : .32) + i * .27;
      rack(s, -2.02, z, split ? 5 : 3, color, phase, .92, 2.51 / count);
      if (split || issue) rack(s, 2.02, z, issue ? 2 : 5, color, phase - .5, .92, 2.51 / count);
      route(s, [[-1.73, 1.04, z], [0, 1.63, z], [1.75, 1.06, split ? z : 0]], color, phase, .144);
      for (let j = 0; j < 4; j++) {
        const h = .34 + .89 * wave(phase - j * .24);
        const x = (j - 1.5) * .73;
        box(x, h / 2, z, .61, h, 2.17 / count, c.dark);
        box(x, h, z, .62, .14, 2.2 / count, color, .39);
      }
    }
    if (issue) s.ring(0, 1.72, 0, .77, .075, c.gold, .6, .34 * sin(t), t);
    else if (split) route(s, [[-1.24, 1.31, -.74], [0, 2.14, 0], [1.24, 1.31, .74]], c.white, t * .49);
    else rack(s, 2.02, 0, 6, c.a, t * .65, .89, 2.53);
  }
  scene('Out-of-Order Execution Engine (Tomasulo + Reorder Buffer)', s => dispatch(s, 'issue'));
  scene('PCIe-Style Completion Reorder Buffer', s => dispatch(s, 'assembly'));
  scene('AXI4 ID-Aware Read Response Reorder Buffer', s => dispatch(s, 'axi'));

  function hub(s, mode) {
    const { t, c, ring, cylinder, wave } = s;
    const home = mode === 'directory';
    const mesh = mode === 'router';
    const n = home ? 6 : 4;
    if (home) rack(s, 0, 0, 7, c.gold, t * .51, 1.03, 1.03);
    else {
      cylinder(0, .79, 0, .73, 1.54, c.dark);
      ring(0, 1.54, 0, .68, .059, c.gold, .41);
      s.chip(0, 1.74, 0, .93, .31, .93, c.a, .38);
    }
    const tips = [];
    for (let i = 0; i < n; i++) {
      const a = (i + (mesh || home ? 0 : .5)) * TAU / n;
      const x = (mesh || home ? 1.96 : 2.43) * cos(a);
      const z = (mesh || home ? 1.24 : 1.43) * sin(a);
      const phase = t * .32 + i / n;
      const color = i % 2 ? c.b : c.a;
      const h = .65 + .66 * wave(phase);
      if (mesh) {
        for (let j = 0; j < 3; j++) s.box(x, .25 + j * .37, z, 1.04, .27, .8, j === 1 ? color : c.mid, .23);
      } else s.chip(x, h / 2, z, 1.03, h, .81, color, .42);
      route(s, [[x, h, z], [x * .62, 1.62, z * .62], [0, 1.55, 0]], color, phase);
      tips.push([x, h + .13, z]);
    }
    if (mesh) {
      ring(0, 2.29, 0, .48, .072, c.b, .68);
      route(s, [[0, 1.78, 0], [0, 2.55, 0]], c.white, t * .65, .16);
    } else if (!home) route(s, [...tips, tips[0]], c.gold, t * .27, .17);
  }
  scene('Wormhole Virtual-Channel NoC Router (5-port mesh node)', s => hub(s, 'router'));
  scene('MESI Snooping Cache-Coherence Complex (4-core, cache-to-cache)', s => hub(s, 'snoop'));
  scene('Directory-Based Cache-Coherent Home Node', s => hub(s, 'directory'));

  scene('Descriptor-Driven 2D Strided DMA Engine', s => {
    const { t, c, pad, box, wave } = s;
    for (const side of pair) {
      pad(side * 1.43, .24, 0, 2.18, 2.99, c.mid);
      for (let i = 0; i < 4; i++) {
        for (let j = 0; j < 6; j++) {
          const x = side * 1.43 + (i - 1.5) * .49;
          const z = (j - 2.5) * .46;
          const h = .28 + .79 * wave(.35 * t - i * .044 - j / 6 - side * .19) ** 5;
          box(x, .24 + h / 2, z, .41, h, .37, j % (side === 1 ? 2 : 3) ? c.mid : c.a, h * .37);
          if (i === 1 && j === (side < 0 ? 0 : 4)) follow(s, side < 0 ? 0 : 2, x, .24 + h, z);
        }
      }
    }
    for (const side of pair) route(s, [[-1.38, .87, side], [-.61, 1.95, side], [.61, 1.95, -side * .49], [1.34, .87, -side * .49]], c.b, t * .36 + side * .25, .16);
  });
  scene('Out-of-Order Load/Store Queue with Store-to-Load Forwarding', s => {
    for (const side of pair) belt(s, 6, side * .87, side * .25 * s.t, side > 0 ? s.c.b : s.c.a);
    for (const side of pair) {
      const x = side * (1.42 + .57 * sin(s.t));
      route(s, [[x, 1, -.86], [x, 1.89, 0], [-x, 1.89, 0], [-x, 1, .86]], s.c.gold, s.t * .41 + side * .25, .154);
    }
  });
  scene('PCIe-Style Data Link Replay Engine', s => {
    const { t, c, ring, ball } = s;
    carousel(s, 0, 0, 1.17, 12, .26 * t, c.b);
    ring(0, 1.9, 0, 1.14, .056, c.hot, .46);
    ball(...polar(1.14, -.26 * t * TAU, 1.9), .179, c.white, .88);
    for (const side of pair) {
      port(s, 2 * side, .96, 0, c.a);
      route(s, [[2 * side, .96, 0], [0, .96, 0], [0, 1.91, 0], [1.14, 1.91, 0]], c.a, side * .53 * t);
    }
  });

  // Signal processing, clocking and power delivery.
  scene('Fixed-Point LMS Adaptive FIR Equalizer', s => {
    const { c, t, pad, wave, box } = s;
    pad(0, .23, .71, 4.89, 1.39, c.mid);
    for (let i = 0; i < 9; i++) {
      const h = .45 + .98 * wave(t * .33 - .13 * i);
      const x = (i - 4) * .517;
      box(x, .23 + h / 2, .71, .41, h, .85, c.dark);
      box(x, h + .27, .71, .45, .13, .9, c.a, .35);
      s.rod([x, h + .31, .71], [x, 1.07, -.95], .026, c.mid);
    }
    trace(s, -2.36, 2.36, -.91, 0, .49, 2.32, c.b);
  });
  scene('Programmable Quadrature DDC with CIC Decimation', s => {
    const { c, t } = s;
    trace(s, -2.32, 2.3, -.77, 0, .62, 2.1, c.a);
    trace(s, -2.32, 2.3, .77, PI / 2, .62, 2.1, c.b);
    follow(s, 0, -2.089, 1.16 + .56 * sin(2.1 * t + .62), -.77);
    follow(s, 2, 2.069, 1.16 + .56 * sin(2.1 * t + .62 * 19 + PI / 2), .77);
    for (let i = -3; i <= 3; i++) {
      const r = .31 + .17 * cos(2.1 * t + i);
      s.cylinder(i * .73, .56, 0, .24, 1.12, c.mid);
      s.ball(i * .73, 1.16, 0, r, i % 2 ? c.gold : c.light);
    }
    s.ring(0, 1.28, 0, 1.16, .054, c.white, .52, PI / 2, PI / 2);
  });
  scene('Multi-Domain Power and Reset Sequencer', s => {
    const { c, t, wave, pad, cylinder, ring } = s;
    pad(0, .24, 0, 4.97, 2.68, c.gold);
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * 1.18;
      const phase = .27 * t - i * .11;
      const ready = step(s, .16 + i * .57, .71 + i * .57) - step(s, 2.79, 3);
      const h = .64 + 1.08 * ready + .08 * wave(phase);
      cylinder(x, .24 + h / 2, -.37, .47, h, c.mid);
      cylinder(x, .31 + h, -.37, .41, .16, c.b, wave(phase));
      for (let j = 0; j < 3; j++) ring(x, .25 + h * (j + 1) / 4, -.37, .47, .04, c.a, wave(phase));
      s.chip(x, .5, .78, .82, .48, .59, ready > .94 ? c.b : c.hot, .52);
      if (i === 0 || i === 3) follow(s, i ? 2 : 0, x, .31 + h, -.37);
    }
  });
  scene('Per-Lane DDR Read-Eye Training Controller', s => {
    const { t, c, wave } = s;
    for (const z of [-.65, .65]) {
      const color = z > 0 ? c.b : c.a;
      for (const side of pair) {
        const points = [];
        for (let i = 0; i <= 14; i++) {
          const x = (i - 7) * .331;
          points.push([x, 1.18 + side * .84 * cos(x * 1.11 + .31 * sin(t)), z]);
        }
        route(s, points, color, t * .37 + side * .25);
      }
    }
    const center = step(s, 1.16, 2.22) - step(s, 2.88, 3);
    const x = 4.44 * (wave(t * .33) - .5) * (1 - center) - center * .31 * sin(t) / 1.11;
    s.pad(0, .22, 0, 4.86, 2.21, c.mid);
    s.ring(x, 1.23, 0, 1.09, .057, c.gold, .47, PI / 2, PI / 2);
    s.rod([x, .24, 0], [x, 2.24, 0], .053, c.white, .69);
    follow(s, 0, x, 1.31, 0);
    follow(s, 2, x, 1.17, 0);
  });
  scene('SoC Clock Health and Failover Manager', s => {
    for (const side of pair) {
      const color = side > 0 ? s.c.b : s.c.a;
      const failed = side < 0 && (s.beat ?? 0) >= 1;
      const elapsed = side > 0 ? s.t : Math.min(1, s.beat ?? 0) * TAU / 1.67;
      clock(s, side * 1.36, 1.29, -.43, 1, side > 0 ? 2.84 : 1.67, failed ? s.c.hot : color, elapsed);
      const line = [[side * 1.36, .96, -.44], [side * 1.36, .72, 1.11], [0, .72, 1.11]];
      s.path(line, .037, color, .23);
      if (!failed && (side < 0 || (s.beat ?? 0) >= 2)) s.packet(line, s.t * .48, .14, color);
    }
    s.chip(0, .56, 1.11, 1.26, .93, .81, [s.c.a, s.c.hot, s.c.b][Math.floor(s.beat ?? 0)], .66);
  });
  scene('PCIe Transaction Layer Credit Manager and VC Scheduler', s => {
    const { c, t, wave, cylinder } = s;
    carousel(s, .32, 0, .88, 9, t * .27, c.a);
    for (let i = -1; i <= 1; i++) {
      const z = i * 1.07;
      const color = [c.gold, c.b, c.a][i + 1];
      const count = 2 + Math.floor(5 * wave(t * .35 - i / 3));
      for (let j = 0; j < count; j++) cylinder(-1.91, .18 + j * .31, z, .47, .24, color, .27);
      route(s, [[-1.91, count * .31, z], [.31, 1.69, 0], [2.11, 1.28, 0]], color, t * .48 - i / 3, .164);
    }
    port(s, 2.11, 1.28, 0, c.b, .44);
  });
})();
