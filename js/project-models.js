/* First-party perspective renderer for the portfolio's hardware models. */
(function () {
  'use strict';

  const sectionColors = {
    rtl: ['#c98143', '#542b22'],
    aisystems: ['#68c6cc', '#233c46'],
    verification: ['#90d9bd', '#24463d'],
    codesign: ['#e9b65e', '#4d3921'],
    comparch: ['#c9a3dd', '#43324e'],
    ai: ['#8aaff3', '#283a58'],
  };

  const graphite = '#535355';
  const ceramic = '#867b69';
  const copper = '#cb8751';
  const gold = '#e1b67a';
  const steel = '#a5a5a0';
  const dark = '#242324';

  function outline(x, z, width, depth, bevel) {
    const left = x - width / 2;
    const right = x + width / 2;
    const back = z - depth / 2;
    const front = z + depth / 2;
    if (!bevel) return [[left, back], [right, back], [right, front], [left, front]];
    return [
      [left + bevel, back], [right - bevel, back],
      [right, back + bevel], [right, front - bevel],
      [right - bevel, front], [left + bevel, front],
      [left, front - bevel], [left, back + bevel],
    ];
  }

  function tone(color, light) {
    const hex = Number.parseInt(color.slice(1), 16);
    const red = Math.min(255, Math.round((hex >> 16) * light));
    const green = Math.min(255, Math.round((hex >> 8 & 255) * light));
    const blue = Math.min(255, Math.round((hex & 255) * light));
    return 'rgb(' + red + ' ' + green + ' ' + blue + ')';
  }

  function createGeometry(section, title, tags, seed) {
    const [accent, substrate] = sectionColors[section] || sectionColors.rtl;
    const vertices = [];
    const faces = [];
    let layer = 0;
    const boardTop = .04;

    function face(indices, normal, color, lamp) {
      const angle = Math.max(0, normal[0] * -.36 + normal[1] * .83 + normal[2] * .43);
      faces.push({
        indices: indices,
        normal: normal,
        color: tone(color, .41 + angle * .79),
        light: lamp === undefined ? null : tone(accent, 1.57),
        phase: lamp,
        layer: layer,
        depth: 0,
      });
    }

    function plate(points, low, high, color, lamp) {
      const start = vertices.length / 3;
      const count = points.length;
      const top = [];
      points.forEach(function (point, index) {
        top.push(start + index);
        vertices.push(point[0], high, point[1]);
      });
      face(top, [0, 1, 0], color, lamp);
      if (low === high) return;
      points.forEach(function (point) { vertices.push(point[0], low, point[1]); });
      points.forEach(function (point, index) {
        const next = (index + 1) % count;
        const dx = points[next][0] - point[0];
        const dz = points[next][1] - point[1];
        const length = Math.hypot(dx, dz);
        face(
          [start + index, start + next, start + next + count, start + index + count],
          [dz / length, 0, -dx / length],
          color
        );
      });
    }

    function box(x, z, width, depth, low, high, color, bevel, lamp) {
      plate(outline(x, z, width, depth, bevel || 0), low, high, color, lamp);
    }

    function wire(points, height, width, color, phase) {
      for (let i = 1; i < points.length; i++) {
        const [x1, z1] = points[i - 1];
        const [x2, z2] = points[i];
        const length = Math.hypot(x2 - x1, z2 - z1);
        const dx = (z2 - z1) * width / (2 * length);
        const dz = (x1 - x2) * width / (2 * length);
        plate([[x1 - dx, z1 - dz], [x1 + dx, z1 + dz], [x2 + dx, z2 + dz], [x2 - dx, z2 - dz]],
          height, height, color, phase === undefined ? undefined : (phase + i * .12) % 1);
      }
    }

    function ring(x, z, radius, y, color) {
      const sides = 10;
      for (let i = 0; i < sides; i++) {
        const a = i / sides * Math.PI * 2;
        const b = (i + 1) / sides * Math.PI * 2;
        const inner = radius * .56;
        const points = [
          [x + radius * Math.cos(a), z + radius * Math.sin(a)],
          [x + radius * Math.cos(b), z + radius * Math.sin(b)],
          [x + inner * Math.cos(b), z + inner * Math.sin(b)],
          [x + inner * Math.cos(a), z + inner * Math.sin(a)],
        ];
        plate(points, y, y, color);
      }
    }

    function pins(x, z, width, depth, count) {
      for (let i = 0; i < count; i++) {
        const horizontal = x - width * .37 + width * .74 * i / (count - 1);
        const vertical = z - depth * .37 + depth * .74 * i / (count - 1);
        box(horizontal, z - depth / 2, .052, .28, boardTop, .105, gold);
        box(horizontal, z + depth / 2, .052, .28, boardTop, .105, gold);
        box(x - width / 2, vertical, .28, .052, boardTop, .105, copper);
        box(x + width / 2, vertical, .28, .052, boardTop, .105, copper);
      }
    }

    function chip(x, z, width, depth, height, top, detail) {
      box(x, z, width, depth, boardTop, height, graphite, .09);
      box(x, z, width * .87, depth * .86, height, height + .065, top, .065);
      if (detail) {
        const plateY = height + .066;
        for (let i = 0; i < 3; i++) {
          const run = width * (.27 + .1 * (i % 2));
          box(x - width * .16, z - depth * .16 + i * depth * .10, run, .029, plateY, plateY, steel);
        }
        box(x + width * .31, z - depth * .28, .08, .08, plateY, plateY, gold);
      }
    }

    function pads(x, z, count, step, y) {
      for (let i = 0; i < count; i++) box(x + i * step, z, .078, .24, y, y, gold);
    }

    function foundation() {
      box(0, 0, 5.7, 3.65, -.32, -.16, dark, .24);
      box(0, 0, 5.75, 3.71, -.16, -.095, copper, .23);
      box(0, 0, 5.76, 3.72, -.095, boardTop, substrate, .23);

      layer = 1;
      [-1, 1].forEach(function (side) {
        const x = side * 2.42;
        ring(x, -1.41, .15, .047, gold);
        ring(x, 1.41, .15, .047, gold);
        for (let lane = 0; lane < 5; lane++) {
          const run = lane * .115;
          const base = side * (1.02 + run);
          wire([
            [side * 2.37, -.91 + run],
            [side * (1.94 + run), -.91 + run],
            [base, .05 + run],
            [base, .36 + run],
            [side * (1.42 + run), .75 + run],
            [side * 2.39, .75 + run],
          ], .048, .022, lane === seed % 5 ? accent : copper, lane === seed % 5 ? .04 * lane : undefined);
        }
        pads(side * 1.85 - .32, -1.45, 6, .12, .049);
        pads(side * 1.85 - .32, 1.45, 6, .12, .049);
      });
      for (let i = 0; i < 8; i++) {
        const x = -.55 + i * .157;
        box(x, -1.6, .075, .13, .052, .052, steel, 0, i / 8);
        box(x, 1.6, .075, .13, .052, .052, gold);
      }
      layer = 2;
    }

    function flowModel(merge) {
      const lanes = merge ? 2 : (seed & 1) + 2;
      for (let i = 0; i < lanes; i++) {
        const z = (i - (lanes - 1) / 2) * .85;
        box(-1.89, z, .81, .54, boardTop, .43, steel, .075);
        box(-2.04, z, .53, .39, .43, .451, graphite, .045);
        for (let line = 0; line < 3; line++) box(-2.01, z + (line - 1) * .104, .24, .039, .451, .46, copper);
        wire([[-1.39, z], [-.9, z], [-.48, z * .37], [.33, z * .37]], .063, .046, copper, i / lanes);
        if (!merge) {
          chip(1.52, z, .76, .53, .24, i === seed % lanes ? accent : ceramic, true);
          wire([[.33, z * .37], [.6, z], [1.04, z]], .063, .046, copper, i / lanes);
        }
      }
      pins(0, .02, 1.1, 1.26, 5);
      chip(0, .02, 1.1, 1.26, .54, accent, true);
      if (merge) {
        chip(1.66, 0, 1.16, 1.2, .32, ceramic, true);
        for (let i = 0; i < 4; i++) {
          const z = (i - 1.5) * .187;
          wire([[.6, z], [1.02, z]], .065, .039, gold, i * .13);
        }
      }
    }

    function orderBookModel() {
      box(0, 0, 4.42, 2.65, boardTop, .16, copper, .13);
      box(0, 0, 4.30, 2.54, .16, .21, graphite, .11);
      box(0, 0, .30, 2.04, .21, .48, gold, .05);
      box(0, 0, .21, 1.8, .48, .52, dark, .04);
      [-1, 1].forEach(function (side, branch) {
        for (let i = 0; i < 5; i++) {
          const z = (i - 2) * .43;
          const length = .50 + ((i * 3 + branch + seed) % 5) * .20;
          const x = side * (.24 + length / 2);
          const elevation = .35 + .29 * (1 - Math.abs(i - 2) / 2);
          box(x, z, length, .30, .21, elevation, side === 1 ? accent : ceramic, .058, (i + branch) / 7);
          box(x, z, length * .68, .032, elevation + .001, elevation + .001, gold);
        }
      });
    }

    function riskModel() {
      chip(-1.66, 0, .86, 1.17, .30, graphite, true);
      chip(1.66, 0, .86, 1.17, .30, ceramic, true);
      for (let i = 0; i < 5; i++) {
        const z = (i - 2) * .19;
        wire([[-1.16, z], [-.71, z * .77], [.71, z * .77], [1.16, z]], .062, .044, copper, i * .14);
      }
      const shield = [[-.73, -.60], [.73, -.60], [.80, -.34], [.70, .29], [0, .78], [-.70, .29], [-.80, -.34]];
      plate(shield, boardTop, .27, graphite);
      plate(shield.map(function (point) { return point.map(function (value) { return value * .91; }); }),
        .27, .59, accent);
      layer = 3;
      wire([[-.30, -.021], [-.09, .19], [.36, -.27]], .597, .10, '#fff3db');
    }

    function memoryModel() {
      const stack = 3 + seed % 3;
      for (let i = 0; i < stack; i++) {
        const y = .075 + i * .16;
        const x = (i - (stack - 1) / 2) * .10;
        box(x, 0, 1.86, 1.37, y, y + .11, i === stack - 1 ? accent : graphite, .11);
        box(x, 0, 1.89, 1.4, y + .106, y + .13, i === stack - 1 ? accent : copper, .11);
      }
      [-1, 1].forEach(function (side) {
        for (let i = 0; i < 4; i++) {
          const z = -.96 + i * .63;
          const height = .20 + (i + seed % 3) % 3 * .065;
          chip(side * 1.64, z, .69, .42, height, i === seed % 4 ? accent : ceramic, false);
          wire([[side * 1.11, z], [side * 1.34, z]], .059, .048, gold, i / 4);
        }
      });
    }

    function acceleratorModel() {
      const rows = seed % 2 + 3;
      const cols = 5;
      const strideX = .51;
      const strideZ = .58;
      box(0, 0, 3.09, 2.67, boardTop, .18, copper, .13);
      box(0, 0, 2.94, 2.52, .18, .27, graphite, .095);
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const x = (i - (cols - 1) / 2) * strideX;
          const z = (j - (rows - 1) / 2) * strideZ;
          const phase = (i + j) / (cols + rows - 1);
          const level = .43 + ((i * 3 + j + seed) % 3) * .055;
          box(x, z, .39, .43, .27, level, (i + j + seed) % 4 === 0 ? accent : ceramic, .058, phase);
          wire([[x - .1, z], [x + .10, z]], level + .003, .028, gold);
        }
      }
      [-1, 1].forEach(function (side) {
        for (let i = 0; i < 4; i++) {
          const z = (i - 1.5) * .58;
          box(side * 1.74, z, .34, .15, boardTop, .17, accent);
          box(side * 2.08, z, .26, .13, boardTop, .13, copper);
        }
      });
    }

    function timingModel() {
      const count = 11;
      const bars = /latency|histogram|telemetry|counters/.test(title.toLowerCase());
      box(0, 0, 4.27, 2.54, boardTop, .16, copper, .13);
      box(0, 0, 4.12, 2.45, .16, .22, graphite, .10);
      for (let lane = 0; lane < 3; lane++) {
        const z = (lane - 1) * .69;
        for (let i = 0; i < count; i++) {
          const x = (i - (count - 1) / 2) * .342;
          const wave = (Math.sin(i * (bars ? .49 : .92) + lane * .9 + (seed % 9) * .37) + 1) / 2;
          const height = bars ? .32 + wave * .61 : wave > .49 ? .76 : .33;
          box(x, z, .26, .39, .22, height, lane === 1 ? accent : ceramic, .025, (i + lane) / (count + 3));
        }
      }
      for (let i = 0; i < 9; i++) pads(-1.52 + i * .37, 1.47, 2, .098, .056);
    }

    function verificationModel() {
      const rows = 2 + (seed & 1);
      for (let i = 0; i < rows; i++) {
        const z = (i - (rows - 1) / 2) * .88;
        wire([[-2.14, z], [-1.18, z], [-.72, z * .55], [.86, z * .55], [1.29, z], [2.06, z]], .062, .048, copper, i / rows);
        chip(-1.57, z, .79, .55, .23, ceramic, true);
        chip(1.56, z, .91, .55, .21, graphite, true);
        box(1.94, z - .14, .14, .17, .207, .31, accent, .04, i / rows);
      }
      pins(0, 0, 1.27, 1.42, 5);
      chip(0, 0, 1.27, 1.42, .49, accent, false);
      layer = 3;
      wire([[-.30, -.06], [-.09, .17], [.30, -.22]], .559, .083, '#fff3db');
    }

    function processorModel() {
      pins(-.31, 0, 2.18, 1.75, 9);
      chip(-.31, 0, 2.18, 1.75, .39, copper, false);
      box(-.31, 0, 1.67, 1.31, .453, .51, dark, .10);
      for (let i = 0; i < 5; i++) {
        const x = -.89 + i * .29;
        box(x, 0, .235, 1.08, .51, .57, i === seed % 5 ? accent : ceramic, .023, i / 5);
        for (let j = 0; j < 3; j++) {
          box(x, -.29 + j * .28, .13, .054, .572, .572, gold);
        }
      }
      for (let i = 0; i < 3; i++) {
        chip(1.47, -.82 + i * .81, .77, .50, .25, i === seed % 3 ? accent : graphite, true);
      }
      chip(-2.04, 0, .42, 1.44, .25, ceramic, false);
    }

    function pipelineModel() {
      const count = 4;
      const spacing = 1.14;
      for (let j = 0; j < 5; j++) {
        const z = (j - 2) * .135;
        wire([[-2.23, z], [2.23, z]], .061, .036, copper, j / 5);
      }
      for (let i = 0; i < count; i++) {
        const x = (i - (count - 1) / 2) * spacing;
        const height = .28 + (i * 2 + seed % 5) % 4 * .09;
        pins(x, 0, .85, 1.34, 4);
        chip(x, 0, .85, 1.34, height, i === seed % count ? accent : ceramic, true);
        box(x, -.99, .30, .26, boardTop, .17, accent, .032, i / count);
        box(x, .99, .38, .31, boardTop, .18, graphite, .036);
      }
    }

    foundation();
    const name = title.toLowerCase();
    const words = name + ' ' + tags.join(' ').toLowerCase();
    if (/latency|histogram|telemetry|waveform|timing|counter|retransmit|oscillat/.test(name)) timingModel();
    else if (/risk|admission|readiness|safety|firewall/.test(name)) riskModel();
    else if (/matching engine|order.book|quote engine|limit book|market.by.order|bbo|priority queue/.test(name)) orderBookModel();
    else if (/ethernet|packet|moldudp|itch receiver|frontend|front.end|transport|protocol|gateway|datagram|arbitrat/.test(name)) {
      flowModel(/redundant|merge|receiver/.test(name));
    }
    else if (section === 'verification') verificationModel();
    else if (/systolic|accelerator|matmul|gemm|spars|quantiz|matrix|tensor|simd|vector/.test(name)) acceleratorModel();
    else if (/cache|fifo|queue|stack|memory|reorder|buffer|register|pipeline storage|scoreboard/.test(name)) memoryModel();
    else if (/cpu|processor|risc.v|inference|core|fpu|float|reciprocal|compiler|branch/.test(words)) processorModel();
    else if (/network|packet|tcp|routing|distributed/.test(words)) flowModel();
    else if (section === 'codesign' || section === 'ai') acceleratorModel();
    else pipelineModel();
    return { vertices: vertices, faces: faces };
  }

  function create(options) {
    const canvas = document.createElement('canvas');
    canvas.className = 'portfolio-model';
    canvas.width = 1;
    canvas.height = 1;
    canvas.setAttribute('aria-hidden', 'true');
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return null;

    const geometry = createGeometry(options.section, options.title, options.tags, options.seed);
    const vertices = geometry.vertices;
    const faces = geometry.faces;
    const projected = new Float32Array(vertices.length);
    const visible = [];
    const distance = 11.6;
    const seedAngle = (options.seed % 11 - 5) * .018;
    let last = -1;

    function draw(progress) {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      const deviceDensity = window.devicePixelRatio || 1;
      // Featured models are magnified by the pinned scene, even on a 1× screen.
      const requestedDensity = options.featured ? Math.max(1.65, deviceDensity) : deviceDensity;
      const density = Math.min(requestedDensity, options.featured ? 2 : 1.65,
        Math.sqrt(1200000 / (width * height)));
      const pixelsWide = Math.max(1, Math.round(width * density));
      const pixelsHigh = Math.max(1, Math.round(height * density));
      const pose = Math.round(Math.max(0, Math.min(1, progress)) * 300) / 300;
      const resized = canvas.width !== pixelsWide || canvas.height !== pixelsHigh;
      if (!resized && pose === last) return;
      if (resized) {
        canvas.width = pixelsWide;
        canvas.height = pixelsHigh;
      }
      last = pose;
      ctx.setTransform(density, 0, 0, density, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Orbit a real camera through a limited arc. The direction never makes a full turn.
      const yaw = .62 + seedAngle + (pose - .5) * .39;
      const pitch = .68 + (pose - .5) * .11;
      const cosYaw = Math.cos(yaw);
      const sinYaw = Math.sin(yaw);
      const cosPitch = Math.cos(pitch);
      const sinPitch = Math.sin(pitch);
      const eye = [sinYaw * cosPitch, sinPitch, cosYaw * cosPitch];
      let left = Infinity;
      let right = -Infinity;
      let top = Infinity;
      let bottom = -Infinity;
      for (let i = 0; i < vertices.length; i += 3) {
        const x = vertices[i];
        const y = vertices[i + 1];
        const z = vertices[i + 2];
        const rotatedZ = x * sinYaw + z * cosYaw;
        const depth = y * sinPitch + rotatedZ * cosPitch;
        const perspective = distance / (distance - depth);
        const screenX = (x * cosYaw - z * sinYaw) * perspective;
        const screenY = (rotatedZ * sinPitch - y * cosPitch) * perspective;
        projected[i] = screenX;
        projected[i + 1] = screenY;
        projected[i + 2] = depth;
        left = Math.min(left, screenX);
        right = Math.max(right, screenX);
        top = Math.min(top, screenY);
        bottom = Math.max(bottom, screenY);
      }

      const zoom = .82 + .18 * pose;
      const scale = Math.min(width * .91 / (right - left), height * .88 / (bottom - top)) * zoom;
      const centerX = width * (.5 + (pose - .5) * .047);
      const offsetX = centerX - (left + right) * scale * .5;
      const offsetY = (height - (top + bottom) * scale) * .5;
      for (let i = 0; i < projected.length; i += 3) {
        projected[i] = offsetX + projected[i] * scale;
        projected[i + 1] = offsetY + projected[i + 1] * scale;
      }

      ctx.save();
      ctx.translate(centerX, height * .69);
      ctx.scale(Math.min(width * .48, height * .81), height * .31);
      const shadow = ctx.createRadialGradient(0, 0, .05, 0, 0, 1);
      shadow.addColorStop(0, '#100c0add');
      shadow.addColorStop(.55, '#100c0a74');
      shadow.addColorStop(1, '#100c0a00');
      ctx.fillStyle = shadow;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();

      visible.length = 0;
      faces.forEach(function (face) {
        const normal = face.normal;
        if (normal[0] * eye[0] + normal[1] * eye[1] + normal[2] * eye[2] <= 0) return;
        const indices = face.indices;
        let sum = 0;
        for (let i = 0; i < indices.length; i++) sum += projected[indices[i] * 3 + 2];
        face.depth = sum / indices.length;
        visible.push(face);
      });
      visible.sort(function (a, b) { return a.layer - b.layer || a.depth - b.depth; });
      visible.forEach(function (face) {
        const indices = face.indices;
        const first = indices[0] * 3;
        ctx.beginPath();
        ctx.moveTo(projected[first], projected[first + 1]);
        for (let i = 1; i < indices.length; i++) {
          const next = indices[i] * 3;
          ctx.lineTo(projected[next], projected[next + 1]);
        }
        ctx.closePath();
        const signal = face.light && (pose * 1.84 + 2 - face.phase) % 1 < .19;
        ctx.fillStyle = signal ? face.light : face.color;
        ctx.fill();
      });
    }

    return { element: canvas, draw: draw };
  }

  window.PortfolioModels = { create: create };
})();
