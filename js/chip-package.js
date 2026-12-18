/* Processor stack. All dimensions are relative to the fixed socket on the PCB.
   Each layer is a complete rigid assembly, including its underside contacts. */
(function () {
  'use strict';

  window.ChipPackage = function (g) {
    const { box, cylinder, wire, layer } = g;
    const quarter = Math.PI / 2;
    const metal = (color, rough, amount = .84) => ({ color, rough, metal: amount, finish: 'brushed' });
    const ceramic = { color: '#1b2331', rough: .48, metal: .22 };
    const mask = { color: '#142933', rough: .38, metal: .32 };
    const recess = { color: '#0c111b', rough: .47, metal: .21 };
    const graphite = metal('#303947', .31, .66);
    const titanium = metal('#8d939f', .28);
    const nickel = metal('#c2c5cc', .23);
    const gold = metal('#efc685', .25);
    const copper = metal('#d47946', .3);
    const bronze = metal('#875439', .29);
    const amber = { color: '#ff8f37', metal: .23, rough: .28, glow: .47 };
    const ice = { color: '#6ecbff', metal: .27, rough: .25, glow: .63 };
    const signs = [-1, 1];

    // Model one edge in local coordinates, +z outwards, then index around the die.
    const turns = [
      (u, v) => [u, v], (u, v) => [v, -u],
      (u, v) => [-u, -v], (u, v) => [-v, u]
    ];
    function edges(build) {
      turns.forEach((rotate, index) => {
        function block(u, y, v, w, h, d, mat, bevel = 0, yaw = 0) {
          const [x, z] = rotate(u, v);
          box(x, y, z, w, h, d, mat, quarter * index + yaw, bevel);
        }
        function stud(u, y, v, r, h, mat, bevel = 0) {
          const [x, z] = rotate(u, v);
          cylinder(x, y, z, r, h, mat, bevel);
        }
        function trace(points, y, width, mat, signal) {
          wire(points.map(([u, v]) => rotate(u, v)), y, width, mat, signal);
        }
        build(block, stud, trace, index);
      });
    }

    function plate(width, low, high, mat, bevel) {
      box(0, (low + high) * .5, 0, width, high - low, width, mat, 0, bevel);
    }

    // Matching solder lands and pins. Reserve a central well for decoupling
    // and remove the three outermost contacts at each corner for alignment.
    function contacts(emit) {
      for (let row = 0; row < 20; row++) {
        for (let col = 0; col < 20; col++) {
          const i = col - 9.5, j = row - 9.5;
          if (Math.max(Math.abs(i), Math.abs(j)) < 4 || Math.abs(i) + Math.abs(j) >= 18) continue;
          emit(i * .188, j * .188, row, col);
        }
      }
    }

    // 0. Socket, retaining rails and ball lands.
    layer(0);
    plate(4.38, .001, .029, titanium, .011);
    plate(4.4, .028, .086, ceramic, .021);
    plate(4.31, .083, .096, bronze, .005);
    plate(4.27, .095, .113, recess, .007);
    contacts((x, z, row, col) => {
      box(x, .116, z, .135, .007, .135, graphite, 0, 0);
      cylinder(x, .139, z, .057, .041, (row + col) % 5 ? nickel : gold, .012);
    });
    // Silicon capacitors beneath the package, with solder at both ends.
    for (let i = -2; i <= 2; i++) {
      for (let j = -2; j <= 2; j++) {
        const x = i * .264, z = j * .25;
        box(x, .133, z, .167, .041, .124, graphite, 0, .009);
        signs.forEach(d => box(x + d * .086, .134, z, .036, .044, .13, nickel, 0, 0));
      }
    }
    edges((block, stud, trace, index) => {
      block(0, .123, 2.052, 3.664, .061, .201, graphite, .013);
      block(0, .155, 2.104, 3.55, .009, .023, copper);
      // The side comb lines up with the motherboard buses.
      for (let pin = -15; pin <= 15; pin++) {
        const u = pin * .113;
        block(u, .055, 2.19, .059, .062, .019, pin % 8 ? copper : gold);
        block(u, .155, 2.019, .064, .007, .089, pin % 8 ? bronze : gold);
      }
      stud(2.014, .126, 2.014, .128, .052, titanium, .012);
      stud(2.014, .154, 2.014, .091, .009, recess);
      block(2.014, .155, 2.014, .112, .009, .022, nickel, 0, index * .43);
    });

    // 1. Laminated carrier. The planes peel apart along the same axis as
    // the package, while the pin banks and contact tiles fan out around it.
    layer(1);
    const routePulse = (i, offset, hue) => ({
      phase: (i * .063 + offset * .197 + 1) % 1, speed: .83, hue
    });
    // Tangent-joined rings for the small plated bores. Use a flat annulus
    // instead of adding another cylinder to every pin in the package.
    const ring = sides => Array.from({length: sides + 2}, (_, i) => {
      const a = 2 * Math.PI * i / sides;
      return [Math.cos(a), Math.sin(a)];
    });
    const bore = ring(8), seat = ring(12);
    function annulus(x, y, z, r, width, mat) {
      const profile = r < .03 ? bore : seat;
      wire(profile.map(([u, v]) => [x + u * r, z + v * r]), y, width, mat);
    }
    const solderMask = { color: '#0f3841', rough: .32, metal: .36 };
    const paleGold = metal('#f4d99b', .19, .94);
    const tin = metal('#b3c5d2', .16, .9);

    // Split the post grid into twelve banks, leaving the underside well
    // clear. Derive the contacts from the same pin map used by the socket.
    const pinBank = new Map();
    contacts((x, z, row, col) => {
      const i = col < 6 ? -2 : col < 10 ? -1 : col < 14 ? 1 : 2;
      const j = row < 6 ? -2 : row < 10 ? -1 : row < 14 ? 1 : 2;
      const id = i * 10 + j;
      if (!pinBank.has(id)) pinBank.set(id, {i, j, pins: []});
      pinBank.get(id).pins.push({x, z, row, col});
    });
    for (const {i, j, pins} of pinBank.values()) {
      const sx = Math.sign(i), sz = Math.sign(j);
      const px = sx * (Math.abs(i) === 2 ? 1.316 : .376);
      const pz = sz * (Math.abs(j) === 2 ? 1.316 : .376);
      const corner = Math.abs(i * j) === 4;
      const spread = n => Math.sign(n) * (Math.abs(n) === 1 ? .149 : corner ? .69 : .973);
      const drop = (corner ? -1.022 : -.997) + .046 * sx;
      g.piece(spread(i), drop, spread(j), sx * sz * .131, .225, -.148 * sx,
        px, .215, pz, .052 + .012 * (i + j));
      for (const {x, z, row, col} of pins) {
        const signal = (row + col) % 5;
        box(x, .213, z, .074, .106, .074, signal ? gold : copper, 0, .007);
        box(x, .25, z, .112, .021, .112, signal ? bronze : nickel, 0, .004);
        box(x, .264, z, .097, .009, .097, signal ? gold : titanium, 0, 0);
        // The small burnished facet catches the light as each bank tilts.
        box(x, .269, z, .055, .003, .055, signal ? bronze : tin, quarter / 2, 0);
      }
    }

    // Four glass-epoxy laminates. Interior traces are only exposed when
    // the copper planes lift. Each quadrant carries two parallel bundles.
    for (const sx of signs) for (const sz of signs) {
      const x = 1.055 * sx, z = 1.055 * sz;
      g.piece(sx * .441, -.442 - .045 * sz, sz * .375, .088 * sx * sz,
        .069, .117 * sx, x, .272, z, .144 + .027 * sx);
      box(sx * 1.038, .244, sz * 1.038, 2.074, .014, 2.074, gold, 0, .005);
      box(x, .267, z, 2.108, .034, 2.108, mask, 0, .01);
      box(x, .285, z, 1.896, .003, 1.896, graphite, 0, 0);

      for (let i = 0; i < 12; i++) {
        const v = .214 + i * .122;
        const jog = .485 + .067 * i;
        const d = .203 + .009 * i;
        const path = [[.19, v], [jog, v], [jog + d, v + d], [1.92, v + d]];
        const pulse = i % 3 === 1 ? routePulse(i, sx + sz, sx > 0 ? 'amber' : 'ice') : null;
        wire(path.map(([u, w]) => [sx * u, sz * w]), .288, .036, i % 2 ? copper : gold, pulse);
        for (const [u, w] of [path[0], path[3]]) {
          box(sx * u, .289, sz * w, .098, .007, .079, gold, 0, 0);
          box(sx * u, .293, sz * w, .034, .002, .034, bronze, quarter / 2, 0);
        }
      }
      // Four surface-mounted passives in the free space above the longest
      // copper run, terminated with a pair of bright tin end caps each.
      for (let i = 0; i < 4; i++) {
        const u = (1.228 + i * .165) * sx;
        box(u, .287, .217 * sz, .091, .008, .136, i === 3 ? bronze : recess, 0, 0);
        for (const d of signs) box(u, .289, (.217 + d * .075) * sz, .095, .01, .039, tin, 0, 0);
      }
      for (const a of [.21, 1.9]) {
        cylinder(a * sx, .289, 1.921 * sz, .048, .008, copper, .002);
        annulus(a * sx, .294, 1.921 * sz, .029, .017, recess);
      }
      // The long ground return tracks the edge of the laminate, with
      // tinned jumpers straddling it between the two tooling holes.
      wire([[.21, 1.921], [.32, 2.031], [1.79, 2.031], [1.9, 1.921]]
        .map(([u, v]) => [u * sx, v * sz]), .288, .019, copper);
      for (let k = 0; k < 10; k++) {
        const u = (.423 + k * .14) * sx;
        box(u, .288, 2.031 * sz, .083, .007, .079, k % 3 ? bronze : gold, 0, 0);
        box(u, .293, 2.031 * sz, .034, .005, .096, k % 3 ? tin : graphite, 0, 0);
      }
    }

    // The intermediate copper foil separates into four castellated strips
    // and four exposed combs of conductive lines below the solder mask.
    edges((block, stud, trace, index) => {
      const [nx, nz] = turns[index](0, 1);
      const tone = index % 2 ? 'ice' : 'amber';
      g.piece(nx * .676, .083 + nz * .043, nz * .676, .036,
        .63 * nz, -.63 * nx, 1.95 * nx, .29, 1.95 * nz, .031 * index);
      const w = index % 2 ? 3.604 : 4.208;
      block(0, .2885, 1.956, w, .011, .296, copper, .004);
      block(0, .296, 1.956, w - .04, .004, .213, recess);
      for (let i = 0; i < 24; i++) {
        const u = (i - 11.5) * .13482;
        block(u, .292, 2.108, .057, .043, .022, i % 3 ? gold : copper);
        block(u, .299, 1.955, .057, .006, .127, i % 3 ? gold : nickel);
        block(u, .303, 1.947, .032, .005, .072, i % 3 ? paleGold : titanium);
        block(u, .301, 2.063, .023, .006, .094, i % 3 ? copper : tin);
      }
      trace([[-1.66, 1.877], [1.66, 1.877]], .301, .018, gold, routePulse(2, index, tone));
      for (const d of signs) {
        stud(1.719 * d, .298, 1.956, .058, .009, paleGold, .003);
        block(1.719 * d, .303, 1.956, .074, .003, .018, graphite, 0, quarter * .5);
        if (index % 2) continue;
        for (let j = 0; j < 3; j++) {
          block((1.794 + .064 * j) * d, .299, 1.956, .027, .004, .106,
            j === 0 ? tin : copper, 0, .28);
        }
      }
      for (let j = 0; j < 6; j++) {
        const u = (j - 2.5) * .53928;
        block(u, .299, 2.049, .426, .004, .023, j === index ? paleGold : bronze);
      }
      g.piece(.106 * nx, -.016, .106 * nz, -.09, .035 * nz, -.035 * nx,
        nx, .29, nz, .136);
      for (let i = 0; i < 16; i++) {
        const a = (i - 7.5) * .053;
        const b = (i - 7.5) * .197;
        const bend = .723 - .031 * Math.abs(i - 7.5);
        trace([[a, .453], [a, bend], [b, bend + Math.abs(b - a)], [b, 1.795]],
          .291, .031, i % 3 ? copper : gold, i % 4 === 1 ? routePulse(i, index, tone) : null);
        block(b, .29, 1.747, .085, .012, .096, bronze);
      }
    });

    // Peel the intact top mask away at a shallow angle. A continuous grid
    // of lands is revealed beneath the four banks of raised gold contacts.
    g.piece(0, .479, -.116, .137, .084, -.06, 0, .309, 0, .139);
    plate(4.223, .292, .317, mask, .009);
    plate(3.82, .315, .321, graphite, .002);
    plate(3.75, .32, .324, ceramic, 0);
    for (let i = 0; i < 12; i++) {
      const u = (i - 5.5) * .221;
      const side = Math.sign(u);
      const path = [[u, -1.285], [u, -.437], [u - .078 * side, -.359],
        [u - .078 * side, .252], [u, .33], [u, 1.285]];
      wire(path, .326, .041, bronze, i % 3 === 0 ? routePulse(i, 0, 'ice') : null);
      for (let j = 0; j < 12; j++) {
        const z = (j - 5.5) * .221;
        box(u, .327, z, .118, .005, .118, (i + j) % 4 ? copper : gold, 0, 0);
        box(u, .33, z, .065, .003, .065, (i + j) % 4 ? bronze : tin, 0, 0);
        if (j >= 4 && j <= 6) box(u - .059 * side, .327, z, .077, .004, .04, bronze, 0, 0);
      }
    }
    edges((block, stud, trace, index) => {
      for (let i = 0; i < 24; i++) {
        const u = (i - 11.5) * .107;
        const out = u * 1.26;
        const offset = .016 * (i % 3);
        const current = (i + index) % 6 === 2
          ? routePulse(i, index, index % 2 ? 'ice' : 'amber') : null;
        const land = Math.sign(u) * (Math.floor(Math.abs(i - 11.5) / 2) + .5) * .221;
        trace([[land, 1.246], [u, 1.333], [u, 1.423 + offset], [out, 1.423 + offset + Math.abs(out - u)],
          [out, 1.876]], .326, .022, i % 4 ? copper : gold, current);
        block(out, .33, 1.92, .081, .017, .141, gold);
        // Paired ball-to-wedge bonds turn back over the edge bus. Keep
        // the loops beyond the interposer's outer edge at 1.965.
        if (i % 3 !== 1) {
          const leg = i % 3 ? 1 : -1;
          const toe = out + leg * .032;
          const alloy = i % 6 === 2 ? tin : paleGold;
          block(out, .339, 1.978, .045, .011, .043, alloy);
          block(toe, .323, 2.069, .052, .012, .067, bronze);
          block(toe, .33, 2.069, .039, .009, .044, alloy);
          const rise = i % 6 === 2 ? .116 : .095;
          const loop = [[0, .34, 1.978], [0, .386, 1.98], [.05, .417, 1.987],
            [.18, .337 + rise, 2.002], [.42, .345 + rise, 2.023],
            [.69, .335 + rise, 2.044], [.91, .404, 2.06], [1, .33, 2.069]];
          g.tube(loop.map(([t, y, v]) => {
            const [x, z] = turns[index](out + t * (toe - out), v);
            return [x, y, z];
          }), .0105, alloy);
        }
      }
      stud(1.865, .33, 1.865, .085, .024, gold, .005);
      stud(1.865, .343, 1.865, .045, .004, recess);
      const [cx, cz] = turns[index](1.865, 1.865);
      annulus(cx, .32, cz, .126, .012, tin);
      // Solder-mask clearance, short tooling fiducials and test points
      // around the exposed perimeter. These stay on the green laminate.
      trace([[-1.785, 2.033], [1.785, 2.033]], .319, .013, bronze);
      for (const d of signs) {
        trace([[1.824 * d, 2.033], [1.945 * d, 2.033], [2.033 * d, 1.945]],
          .32, .012, paleGold);
      }
      for (let i = 0; i < 8; i++) {
        const u = (i - 3.5) * 3 * .107 * 1.26;
        block(u, .322, 2.048, .067, .01, .067, copper, 0, quarter / 2);
        block(u, .328, 2.048, .034, .004, .034, recess, 0, quarter / 2);
      }
      trace([[1.24, 1.373], [1.373, 1.373], [1.743, 1.743], [1.743, 1.807]], .328, .021, gold);
      trace([[1.334, 1.22], [1.473, 1.22], [1.824, 1.571], [1.824, 1.723]], .329, .017, copper);
    });

    for (const sx of signs) for (const sz of signs) {
      const x = sx * .663, z = sz * .663;
      g.piece(sx * .459, 1.044 + sx * sz * .069, sz * .376, -.147 * sx * sz,
        .135, .141 * sx, x, .336, z, .059 + .023 * (sx + sz));
      box(x, .331, z, 1.283, .006, 1.283, solderMask, 0, .002);
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
        const xx = sx * (i + .5) * .221, zz = sz * (j + .5) * .221;
        const col = sx < 0 ? 5 - i : 6 + i, row = sz < 0 ? 5 - j : 6 + j;
        const normal = (col + row) % 4;
        // Dog-bone escape routing. One plated blind via in each opening
        // between four contacts, with the orientation mirrored by quadrant.
        if (i < 5 && j < 5) {
          const vx = xx + sx * .1105, vz = zz + sz * .1105;
          wire([[xx, zz], [vx, vz]], .335, .021, copper);
          annulus(vx, .336, vz, .023, .016, gold);
        }
        box(xx, .3355, zz, .147, .005, .147, recess, 0, 0);
        box(xx, .34, zz, .13, .011, .13, normal ? bronze : titanium, 0, .005);
        // Raised pressure lands and tin inspection targets finish flush
        // with one another under the interposer in the closed package.
        box(xx, .346, zz, .113, .005, .113, normal ? gold : tin, 0, 0);
        if (normal) {
          for (const d of signs) {
            box(xx + sx * d * .033, .349, zz, .014, .0018, .083, paleGold, 0, 0);
          }
        } else {
          annulus(xx, .349, zz, .035, .014, graphite);
          box(xx, .349, zz, .031, .0018, .031, copper, quarter / 2, 0);
        }
      }
    }
    g.piece();

    // 2. Interposer. A redistribution layer feeds nine separate banks of
    // through-silicon vias. Each has its own plate, plated barrels and caps.
    layer(2);
    g.piece(0, -.851, .074, -.142, .072, .059, 0, .39, 0, .034);
    // The underside comes into view when the upper stack swings back over
    // the camera. Seat each land opposite its pressure pad on the substrate.
    plate(3.86, .358, .372, bronze, .006);
    plate(3.75, .355, .36, mask, .002);
    for (let i=-6;i<6;i++) for (let j=-6;j<6;j++) {
      box((i+.5)*.221,.353,(j+.5)*.221,.138,.006,.138,(i+j)%4?gold:tin,0,0);
    }
    edges((block)=>{
      block(0,.354,1.787,3.55,.004,.022,copper);
      for(let i=-6;i<=6;i++) {
        block(.24*i,.353,1.543,.074,.006,.34,i%2?bronze:gold);
      }
    });
    plate(3.92, .369, .405, graphite, .012);
    plate(3.738, .404, .407, recess, 0);
    edges((block, stud, trace, index) => {
      const hue = index % 2 ? 'ice' : 'amber';
      for (let i = 0; i < 19; i++) {
        const a = (i - 9) * .036;
        const b = (i - 9) * .176;
        const bend = .783 - Math.abs(i - 9) * .038;
        const end = bend + Math.abs(b - a);
        const path = [[a, .374], [a, bend]];
        if (i !== 9) path.push([b, end]);
        path.push([b, 1.766]);
        trace(path, .409, .022, i % 5 ? copper : gold, i % 4 === 1 ? routePulse(i, index, hue) : null);
        block(b, .411, 1.768, .102, .009, .11, gold);
        block(b, .416, 1.768, .034, .003, .056, bronze);
      }
      block(0, .41, .319, .618, .006, .039, bronze);
      // Fine return path alongside each terminal field, including clearance
      // around the diagonal corner tooling pads.
      trace([[-1.842, 1.652], [-1.652, 1.842], [1.652, 1.842]],
        .409, .012, gold);
      stud(1.748, .41, 1.748, .066, .012, copper, .003);
      block(1.748, .417, 1.748, .058, .003, .058, graphite, 0, quarter / 2);
      for (const d of signs) {
        trace([[1.776 * d, 1.85], [1.855 * d, 1.85], [1.914 * d, 1.791]],
          .41, .014, titanium);
      }
    });
    // Receiver pads beneath the central 5-by-5 signalling bridge.
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      box(i * .11, .411, j * .11, .074, .009, .074, i === j ? paleGold : copper, 0, 0);
      box(i * .11, .416, j * .11, .033, .003, .033, graphite, quarter / 2, 0);
    }

    // An open copper lattice exposes the diagonal redistribution paths
    // below it. Each crosspiece pulls away from the opposite one.
    edges((block, stud, trace, index) => {
      const [nx, nz] = turns[index](0, 1);
      const hue = index % 2 ? 'ice' : 'amber';
      const active = index % 2 ? ice : amber;
      g.piece(nx * .401, -.203, nz * .401, -.031, .109 * nz, -.109 * nx,
        nx, .427, nz, .065 + .022 * index);
      block(0, .421, .861, .678, .029, 1.021, ceramic, .009);
      for (const sign of signs) block(.326 * sign, .439, .861, .026, .012, 1.022, gold, .003);
      for (let i = 0; i < 9; i++) {
        const u = (i - 4) * .041;
        const v = (i - 4) * .069;
        const bend = .647 - Math.abs(i - 4) * .046;
        const path = [[u, .36], [u, bend]];
        if (i !== 4) path.push([v, bend + Math.abs(u - v)]);
        path.push([v, 1.254]);
        trace(path, .439, .027, i % 2 ? copper : gold,
          i % 2 ? null : routePulse(i, index, hue));
        block(v, .44, 1.297, .048, .018, .111, i % 4 ? gold : active, .003);
      }
      block(0, .444, .413, .414, .012, .024, active, .003);
    });
    g.piece(0, -.142, 0, .189, .132, 0, 0, .426, 0, .132);
    box(0, .422, 0, .677, .024, .677, gold, 0, .008);
    box(0, .437, 0, .612, .015, .612, recess, 0, .006);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      box(i * .11, .45, j * .11, .082, .019, .082, i === j ? ice : i === -j ? amber : copper, 0, .004);
    }

    // Split each via field in two. The first piece carries exposed landing
    // pads and the second lifts the conducting barrels clear of their seats.
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const center = !i && !j;
      const x = i * .915, z = j * .915;
      const tier = 2 - Math.abs(i) - Math.abs(j);
      const spin = (i || 1) * (j || -1);
      const delay = .072 + (i + 1) * .031 + (j + 1) * .028;
      const lift = .045 + tier * .169;
      g.piece(i * .591, lift, j * .614, spin * .114, .131, i * .093, x, .458, z, delay + .119);
      box(x, .449, z, .911, .046, .911, ceramic, 0, .009);
      box(x, .472, z, .886, .008, .886, copper, 0, .003);
      box(x, .477, z, .864, .006, .864, recess, 0, .002);
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
        const xx = x + a * .183, zz = z + b * .183;
        const witness = a === 0 && b === 0;
        box(xx, .482, zz, .134, .007, .134, witness ? nickel : bronze, 0, 0);
        // Recessed sockets with a bright machined seat around each contact.
        box(xx, .486, zz, .095, .003, .095, witness ? ice : graphite, 0, 0);
        annulus(xx, .488, zz, .043, .019, witness ? tin : paleGold);
      }
      edges((block, stud, trace, edge) => {
        // Castellations expose the laminated copper at the sawn edges.
        // Rotate relative to this tile rather than the package origin.
        const [u, v] = turns[(4-edge)%4](x, z);
        block(u, .45, v + .455, .788, .013, .004, bronze);
        for (let k = -2; k <= 2; k++) {
          block(u + .183 * k, .45, v + .456, .051, .036, .005, k ? copper : tin);
        }
      });

      const height = .738 + tier * .212 - .05 * j;
      g.piece(i * .783, height, j * .711, spin * -.184, .19 + j * .102,
        -.13 * i, x, .466, z, delay - .061);
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
        const xx = x + a * .183, zz = z + b * .183;
        const witness = a === 0 && b === 0;
        const plating = witness ? nickel : (a + b) % 2 ? gold : copper;
        box(xx, .417, zz, .116, .015, .116, bronze, 0, 0);
        box(xx, .425, zz, .102, .005, .102, tin, 0, 0);
        if (witness) {
          cylinder(xx, .463, zz, .048, .082, nickel, .006);
          cylinder(xx, .505, zz, .033, .01, center ? ice : amber, .002);
        } else {
          // The contact sits below the flanged rim. The hole has real
          // depth, so its inner wall occludes the tip at a grazing angle.
          cylinder(xx, .451, zz, .041, .058, plating, .004);
          annulus(xx, .428, zz, .048, .015, gold);
          g.tube([[xx, .473, zz], [xx, .509, zz]], .054, plating);
          g.tube([[xx, .479, zz], [xx, .509, zz]], .024, recess);
          annulus(xx, .509, zz, .039, .033, (a + b) % 2 ? paleGold : copper);
        }
      }
    }

    // The four sections of the timing rim slide outward. The rail, ruler
    // and corner fastener peel away independently from the fan-out below.
    edges((block, stud, trace, index) => {
      const [nx, nz] = turns[index](0, 1);
      const w = index % 2 ? 2.748 : 3.93;
      g.piece(nx * .787, -.193, nz * .787, .069, .338 * nz, -.338 * nx,
        1.663 * nx, .446, 1.663 * nz, .057 + index * .034);
      block(0, .414, 1.67, w, .022, .59, gold, .008);
      block(0, .434, 1.662, w - .024, .025, .573, ceramic, .008);
      block(0, .457, 1.592, index % 2 ? 2.748 : 3.61, .024, .432, copper, .005);
      block(0, .474, 1.579, index % 2 ? 2.748 : 3.556, .012, .403, recess, .005);
      block(0, .438, 1.949, w - .125, .011, .008, copper);
      for (let j = -12; j <= 12; j++) {
        const u = j * (index % 2 ? .109 : .117);
        const major = j % 6 === 0;
        const start = u * .884;
        trace([[start, 1.371], [start, 1.47], [u, 1.47 + Math.abs(u - start) + .012], [u, 1.746]],
          .483, major ? .022 : .014, major ? gold : copper,
          major ? { phase: .5 + j / 30, speed: .72, hue: index % 2 ? 'ice' : 'amber' } : null);
        block(u, .483, 1.743, .052, .008, .061, major ? paleGold : bronze);
        if (major) block(u, .488, 1.743, .024, .004, .024, graphite, 0, quarter / 2);
        block(u, .438, 1.951, major ? .071 : .044, .027, .009, major ? tin : bronze);
        // Exposed test pads under the lifting ruler wrap onto vertical
        // castellations along the outer edge of the timing board.
        block(u, .449, 1.878, major ? .066 : .033, .007, .144, major ? tin : copper);
        block(u, .46, 1.931, major ? .071 : .045, .025, .033, major ? gold : bronze);
        block(u, .473, 1.931, major ? .052 : .028, .004, .026, major ? tin : gold);
      }
      g.piece(nx * .87, .565, nz * .87, -.045, .537 * nz, -.537 * nx,
        1.866 * nx, .472, 1.866 * nz, .023 * index);
      block(0, .47, 1.866, 3.26, .029, .092, titanium, .008);
      block(0, .486, 1.866, 3.14, .006, .056, recess);
      block(0, .464, 1.912, 3.174, .011, .003, bronze);
      for (const d of signs) {
        stud(1.593 * d, .487, 1.866, .027, .009, gold, .002);
        block(1.593 * d, .492, 1.866, .031, .003, .011, graphite, 0, quarter / 2);
      }
      for (let j = -12; j <= 12; j++) {
        const major = j % 6 === 0;
        block(j * .124, .491, 1.866, major ? .049 : .021, .006, major ? .052 : .029, major ? gold : nickel);
      }
      const [cx, cz] = turns[index](1, 1);
      g.piece(.762 * cx, .95, .762 * cz, -.51, .179 * cz, -.223 * cx, 1.811 * cx, .469, 1.811 * cz, .231);
      // A short strap retains each four-stud alignment shoe as it lifts.
      block(1.712, .46, 1.712, .315, .024, .092, titanium, .005, -quarter / 2);
      block(1.5745, .467, 1.5745, .288, .026, .288, bronze, .007);
      block(1.5745, .479, 1.5745, .261, .007, .261, graphite, .003);
      block(1.811, .467, 1.811, .171, .025, .171, graphite, .006, quarter / 2);
      stud(1.811, .483, 1.811, .056, .011, gold, .004);
      block(1.811, .489, 1.811, .071, .003, .021, recess, 0, -.41 * index);
      for (let i = 0; i < 4; i++) {
        const u = 1.502 + (i % 2) * .145, v = 1.502 + Math.floor(i / 2) * .145;
        stud(u, .49, v, .045, .021, i === index ? gold : titanium, .003);
        block(u, .501, v, .031, .004, .031, recess, 0, quarter / 2);
      }
    });
    g.piece();

    // 3. Silicon package. The carrier, redistribution plane and independent
    // chiplets peel apart, revealing the bus routes and matching bond pads.
    layer(3);
    const blueGlass = { color: '#13324a', rough: .22, metal: .48 };
    const rhodium = metal('#72a8b1', .24, .72);
    g.piece(0, -.94, 0);
    // Matching back contacts align with the fifteen columns of via barrels.
    plate(3.68, .519, .53, gold, .005);
    plate(3.61, .516, .521, graphite, .002);
    for(let i=-7;i<=7;i++) for(let j=-7;j<=7;j++) {
      const align = i%5===0 && j%5===0;
      box(i*.183,.513,j*.183,.109,.006,.109,align?nickel:copper,0,0);
    }
    edges((block)=>{
      block(0,.515,1.597,2.8,.004,.103,bronze);
      for(let i=-6;i<=6;i++) block(.22*i,.513,1.597,.123,.005,.174,gold);
    });
    plate(3.762, .528, .582, ceramic, .018);
    plate(3.72, .579, .59, copper, .004);
    plate(3.674, .589, .601, graphite, .005);
    plate(2.962, .6, .603, mask, 0);
    edges((block, stud, trace, index) => {
      for (let i = 0; i < 16; i++) {
        const u = (i - 7.5) * .185 * .952;
        const tap = u * .757;
        const elbow = 1.356 - Math.abs(u) * .086;
        trace([[u, 1.505], [u, elbow], [tap, elbow - Math.abs(tap - u)], [tap, 1.006]],
          .604, .019, i % 3 ? copper : gold, i % 5 === 2 ?
            {phase: (i + index) / 19, hue: index % 2 ? 'ice' : 'amber', speed: .71} : null);
        block(u, .605, 1.502, .083, .004, .043, bronze);
        block(tap, .606, 1.006, .087, .004, .058, gold);
        block(tap, .608, 1.006, .054, .002, .036, graphite);
        if (i%4 === 1) {
          // Breakout probes on alternate groups of four power lines.
          const probe = u - .053;
          block(probe, .605, 1.409, .043, .004, .043, gold, 0, quarter/2);
          block(probe, .608, 1.409, .023, .002, .023, recess, 0, quarter/2);
        }
      }
      block(0, .606, .927, 1.814, .005, .028, titanium);
      for (let i = 0; i < 7; i++) {
        block((i - 3) * .202, .606, .798, .164, .006, .164, recess);
        block((i - 3) * .202, .61, .798, .113, .003, .113, bronze);
      }
    });
    plate(1.329, .603, .607, bronze, 0);
    plate(1.252, .607, .612, ceramic, 0);

    // Exposed carrier for the nine tiles. Its edge fence stays with the
    // carrier while the corner clamps and capacitor strings leave it.
    const tray = () => g.piece(0, -.364, 0, 0, 0, 0, 0, .622, 0, .018);
    tray();
    plate(2.996, .612, .621, copper, .004);
    plate(2.909, .62, .624, gold, .001);
    plate(2.842, .623, .626, recess, 0);
    edges((block, stud, trace, index) => {
      block(0, .633, 1.452, 2.882, .031, .069, gold, .006);
      block(0, .644, 1.403, 2.777, .028, .023, bronze, .005);
      block(0, .65, 1.452, 2.849, .004, .056, graphite);
      block(0, .653, 1.473, 2.828, .003, .007, copper);
      for (let n = -3; n <= 3; n++) {
        const u = n * .033;
        trace([[u, .171], [u, .355], [u * 1.4, .42], [u * 1.4, 1.335]],
          .627, .012, n % 2 ? copper : gold,
          n === 0 ? { phase: index * .25, speed: .65, hue: 'ice' } : null);
      }
      // Insulated guard rails along the margins of the four bridges.
      for (const side of signs) {
        block(.177*side, .627, .779, .013, .002, 1.178, rhodium);
        for (let n=0; n<6; n++) {
          block(.177*side, .629, .223+n*.216, .032, .003, .046, gold);
        }
      }
      // Eight differential pairs per quadrant. Between pairs, a return path
      // steps down towards the switch. All jogs run at forty-five degrees.
      for (let n = 0; n < 8; n++) {
        const a = .233 + n * .156, b = .229 + n * .081;
        const elbow = 1.136 - .029 * n;
        for (const side of signs) {
          const d = side*.013;
          const bend = elbow - d*.4142;
          trace([[a+d, 1.372], [a+d, bend], [b+d, bend - (a-b)], [b+d, .206]],
            .627, .01, side < 0 ? bronze : n%3 ? copper : gold,
            n%2 === index%2 && side > 0 ? { phase:(index+n)/14, speed:.78, hue:'ice' } : null);
        }
        block(b, .628, .206, .05, .003, .023, gold);
        if (n<7) {
          const u=a+.064, v=b+.033;
          trace([[u,1.363],[u,elbow-.016],[v,elbow-.016-(u-v)],[v,.267]],
            .627, .008, rhodium);
        }
      }
      block(0, .628, .172, .33, .004, .021, blueGlass);
      block(0, .631, .172, .31, .003, .008, index%2 ? copper : rhodium);
      for (let n = 0; n < 32; n++) {
        block((n - 15.5) * .084, .653, 1.448, n%4 ? .034 : .059, .004, .027,
          n%4 ? copper : index%2 ? nickel : gold);
      }
      stud(1.441, .65, 1.441, .041, .011, titanium, .003);
      stud(1.441, .657, 1.441, .025, .006, recess);
      block(1.441, .661, 1.441, .027, .003, .009, index ? gold : ice, 0, quarter/2);
    });
    const silicon = { color: '#31475c', metal: .76, rough: .22, finish: 'die' };
    // Split at texels 896 and 1152 of the original 2048-unit reticle.
    // Offset each UV by its actual kerf to preserve the closed floorplan.
    const dieSize = 2.76, hub = dieSize / 8, wing = (dieSize - hub) / 2;
    const pitch = (wing + hub) / 2;
    // Use the same reticle for every step, including lifted memory banks.
    // Mapping from world position rather than stretching the full texture
    // keeps the exposed metal buses registered to both sides of every cut.
    function dieFace(x, z, w, d, bottom, top) {
      g.uv(w/dieSize, d/dieSize, .5+(x-w/2)/dieSize, .5+(z-d/2)/dieSize);
      box(x, (bottom+top)/2, z, w, top-bottom, d, silicon, 0, .0023);
      g.uv();
    }
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        const x = i * pitch, z = j * pitch;
        const w = (i ? wing : hub) - .009;
        const d = (j ? wing : hub) - .009;
        const compute = i !== 0 && j !== 0, center = !i && !j;
        const delay = center ? .025 : compute ? .127 + (j + 1) * .046 : .08;
        const up = center ? 1.18 : compute ? .799 - j * .141 : 1.006 - j * .064;
        const nx = i ? 5 : 2, nz = j ? 5 : 2;
        // Keep the feet on the underside of each tile. The receiving pads
        // beneath them remain on the redistribution plane throughout.
        function grid(emit) {
          for (let a = 0; a < nx; a++) {
            for (let b = 0; b < nz; b++) {
              const u = x + ((a + .5) / nx - .5) * w;
              const v = z + ((b + .5) / nz - .5) * d;
              emit(u, v, a+b);
            }
          }
        }
        tray();
        // Plated lands with recessed passivation and rotated contact faces.
        // The seating pads remain on the tray when the nine dies separate.
        grid((u, v, n) => {
          box(u, .628, v, .112, .003, .112, n%3 ? copper : nickel, 0, 0);
          box(u, .63, v, .09, .002, .09, blueGlass, 0, 0);
          box(u, .632, v, .054, .002, .054, center ? ice : n%3 ? gold : rhodium, quarter/2, 0);
          box(u, .633, v, .019, .001, .019, graphite, quarter/2, 0);
        });
        const dx = i * (compute ? .878 : .389), dz = j * (compute ? .77 : .386);
        const yaw = i * j * .072, tilt = .168 - .034 * j, roll = -.052 - .078 * i;
        // In the open view, lift the floorplan along the tilted tile normal.
        // Follow assemble()'s pitch, roll, yaw order. All tiers share the
        // original hinge and easing so the stack closes in reverse order.
        const {sin, cos} = Math;
        const ax = -sin(roll)*cos(tilt), az = sin(tilt);
        const normalX = cos(yaw)*ax + sin(yaw)*az;
        const normalY = cos(roll)*cos(tilt);
        const normalZ = cos(yaw)*az - sin(yaw)*ax;
        function tier(rise) {
          g.piece(dx + normalX*rise, up + normalY*rise, dz + normalZ*rise,
            yaw, tilt, roll, x, .653, z, delay);
        }
        tier(0);
        grid((u, v) => box(u, .637, v, .055, .007, .055, gold, quarter/2, 0));
        // Leave .021 for relief without raising the closed top above .679.
        box(x, .6425, z, w, .005, d, graphite, 0, .002);
        box(x, .647, z, w, .004, d, gold, 0, 0);
        box(x, .651, z, w, .004, d, bronze, 0, .0015);
        dieFace(x, z, w-.007, d-.007, .653, .658);
        if (compute) {
          for (let m = -3; m <= 3; m++) {
            const offset = m * .152;
            const mat = m ? copper : i === j ? ice : amber;
            box(x + offset, .648, z + j*d/2, .065, .017, .005, mat, 0, 0);
            box(x + i*w/2, .648, z + offset, .005, .017, .065, mat, 0, 0);
          }
        }

        // The texture rotates the upper left quadrant and the left bridge
        // clockwise. Convert their 2048-unit rectangles to package geometry.
        const turn = [[0,1,1], [0,0,2], [3,3,2]][j+1][i+1];
        const texel = dieSize/2048;
        const point = (u,v) => turns[(4-turn)%4]((u-1024)*texel, (v-1024)*texel);
        function rect(a, b, width, height) {
          const [u,v] = point(a+width/2, b+height/2);
          return [u, v, (turn%2 ? height : width)*texel, (turn%2 ? width : height)*texel];
        }
        function pad(a, b, width, height, mat) {
          const [u,v,s,t] = rect(a,b,width,height);
          box(u,.6625,v,s,.009,t,mat,0,0);
        }
        function bank(a,b,width,height,rise,backing) {
          const [u,v,s,t] = rect(a,b,width,height);
          tier(0);
          box(u,.6595,v,s,.003,t,recess,0,0);
          tier(rise*.5);
          box(u,.663,v,s-.002,.004,t-.002,backing,0,0);
          tier(rise);
          box(u,.667,v,s,.004,t,blueGlass,0,0);
          dieFace(u,v,s-.004,t-.004,.669,.679);
        }
        if (compute) {
          // Match the non-square quadrant scale in chip-die.js. Split the
          // SRAM, clock tree and arithmetic arrays around the bus corridors.
          const sx = 696/798, sz = 696/760;
          const cell = (u,v,s,t,rise,mat) =>
            bank(150+u*sx,150+v*sz,s*sx,t*sz,rise,mat);
          for (let k=0; k<4; k++) cell(0,k*192,174,161,.049,rhodium);
          for (const row of [0,412]) {
            cell(198,row,171,345,.065,copper);
            cell(386,row+4,158,116,.108,gold);
            cell(552,row+3,235,70,.052,rhodium);
            cell(681,row+81,106,108,.052,rhodium);
            cell(383,row+202,222,141,.076,copper);
            cell(621,row+198,173,145,.108,gold);
          }
          tier(0);
          // Live traces occupy the two open channels between banks.
          const route = path => path.map(([u,v]) => point(150+u*sx,150+v*sz));
          wire(route([[186,8],[186,754]]),.659,.008,gold,
            {phase:turn*.25, speed:.75, hue:'amber'});
          wire(route([[198,362],[403,362],[426,385],[797,385]]),.659,.009,rhodium,
            {phase:turn*.25, speed:.81, hue:'ice'});
          for (let k=0; k<5; k++) {
            const a=150+k*144;
            // Edge registers stay on the die as the taller blocks lift.
            for (const [u,v,s,t] of [[a,42,135,91],[42,a,91,135]]) {
              const [cu,cv,wc,dc] = rect(u,v,s,t);
              dieFace(cu,cv,wc,dc,.658,.671);
            }
            for (let n=0; n<5; n++) {
              const pin = 47+k*18;
              if (turn || k+n>3) pad(pin,47+n*18,9,9,gold);
            }
          }
          for (let k=0; k<14; k++) {
            const u=154+k*50, mat=k%3 ? gold : rhodium;
            pad(u,850,22,10,mat);
            pad(850,u,10,22,mat);
          }
        } else if (center) {
          for (let n=0; n<4; n++) {
            bank(936+n%2*99,936+(n>>1)*99,77,77,.088,gold);
          }
        } else {
          bank(43,940,152,168,.068,rhodium);
          for (const v of [939,1077]) bank(209,v,164,32,.041,copper);
          for (const v of [939,1071]) bank(626,v,173,38,.041,copper);
          tier(0);
          for (let n=0; n<8; n++) pad(815,945+21*n,39,12,n%2 ? rhodium : gold);
          // Power pair above the through bus, terminating at the switch.
          for (const s of signs) {
            const path = [[208,1024+s*16],[423,1024+s*16],[442,1024+s*35],[795,1024+s*35]];
            wire(path.map(([u,v]) => point(u,v)), .659, .006, gold,
              {phase: turn*.25, speed:.67, hue:s<0 ? 'ice' : 'amber'});
          }
        }
      }
    }
    g.piece();
    edges((block, stud, trace, index) => {
      const moveEdge = (u, v, du, dv, dy, angle, delay) => {
        const [x, z] = turns[index](u, v);
        const [dx, dz] = turns[index](du, dv);
        const [roll, pitch] = turns[index](0, angle);
        g.piece(dx, dy, dz, 0, pitch, roll, x, .625, z, delay);
      };
      moveEdge(0, 1.844, 0, .838, -.492, .114, .105);
      block(0, .595, 1.844, 3.19, .03, .052, copper, .009);
      block(0, .561, 1.857, 3.074, .049, .027, bronze, .006);
      block(0, .61, 1.844, 3.085, .004, .029, recess);
      for (let i = 0; i < 16; i++) {
        const u = (i - 7.5) * .185;
        block(u, .555, 1.882, .108, .046, .025, i % 4 === 0 ? nickel : copper, .005);
        block(u, .613, 1.844, i%4 ? .075 : .131, .003, .017, i%4 ? titanium : gold);
        if (i%4 === 0) block(u-.047, .615, 1.844, .024, .003, .019, index%2 ? ice : amber);
      }
      for (let i = 0; i < 16; i++) {
        const u = (i - 7.5) * .185;
        const bank = Math.floor(i / 4) - 1.5;
        // Capacitors separate in four banks along each edge.
        moveEdge(u, 1.679, .264 * bank, .669, .018 + Math.abs(bank) * .128,
          .31, .156 + .073 * Math.abs(bank));
        if (i % 4 !== 1) {
          block(u, .629, 1.679, .115, .058, .161, i%4 ? blueGlass : graphite, .011);
          signs.forEach(d => block(u, .629, 1.679 + d * .083, .122, .062, .047, nickel, .006));
          block(u, .659, 1.646, .097, .004, .016, i%4 ? rhodium : gold);
          if (i%4 === 0) block(u, .659, 1.68, .097, .004, .011, copper);
        } else {
          block(u, .608, 1.718, .105, .016, .117, bronze, .004);
          stud(u, .619, 1.718, .034, .008, gold);
          block(u, .624, 1.718, .029, .004, .029, recess, 0, quarter/2);
        }
        g.piece(0, -.94, 0);
        for (const d of signs) {
          const lead = u + d * .029;
          const start = .952 * u + d * .024;
          trace([[start, 1.502], [start, 1.548], [lead, 1.574 + .04 * Math.abs(u)], [lead, 1.68]],
            .604, .013, d < 0 ? copper : gold,
            i % 4 === 1 && d === 1 ? { phase: (i + index) / 20, speed: .88, hue: 'ice' } : null);
        }
        signs.forEach(d => block(u, .605, 1.679 + d * .083, .122, .006, .068, bronze));
      }
      // Alignment lands at the four cardinal corners of the silicon frame.
      moveEdge(1.673, 1.673, .754, .754, .098, .14, .205);
      block(1.673, .622, 1.673, .252, .051, .252, bronze, .013);
      block(1.673, .65, 1.673, .207, .017, .207, gold, .006);
      stud(1.673, .661, 1.673, .072, .012, recess, .004);
      stud(1.673, .666, 1.673, .055, .004, copper);
      stud(1.673, .668, 1.673, .031, .003, recess);
      for (const side of signs) {
        block(1.673+side*.085, .661, 1.673, .013, .005, .149, bronze);
      }
      moveEdge(1.673, 1.673, .754, .754, .393, .14, .205);
      stud(1.673, .672, 1.673, .045, .007, index === 2 ? ice : titanium);
      block(1.673, .676, 1.673, .056, .002, .012, recess, 0, quarter/2);
    });
    g.piece();

    // 4. Lapped thermal face, machined shoulder and inset monogram plate.
    // The shoulder is an octagon made of long straight sections and four
    // diagonal end pieces. Slightly proud corner shoes catch the rim light.
    layer(4);
    const { piece } = g;
    // The lapped contact face drops forward to expose the copper channels.
    // All of the micro-fins fit in the space between its bed and the cap.
    piece(.12, -.93, .54, .062, .14, -.026, 0, .718, 0, .046);
    plate(2.894, .68, .702, nickel, .008);
    plate(3.19, .698, .733, copper, .014);
    plate(3.466, .727, .742, bronze, .006);
    plate(3.34, .739, .745, graphite, .002);
    plate(1.118, .742, .748, copper, .002);
    // Diamond-lapped contact patch with a brazed copper reveal. Each pass
    // stops at the edge of the inner seat, underneath the removable combs.
    plate(1.058, .747, .7486, bronze, 0);
    plate(.991, .748, .749, copper, 0);
    const rose = metal('#f1a868', .24);
    for (let j = -11; j <= 11; j++) {
      const s = j * .04, reach = .488 - Math.abs(s);
      wire([[s - reach, s + reach], [s + reach, s - reach]], .7495, .009, rose);
    }
    edges((block, stud, trace, index) => {
      // Heat flows from the contact patch through radiating grooves to the
      // outside of the chamber. Leave clearances for the captive locating pins.
      for (let i = -3; i <= 3; i++) {
        const u = i * .142;
        const v = i * .42;
        const path = [[u, .554], [u, .639], [v, 1.407], [v, 1.562]];
        trace(path, .746, .117, recess);
        trace(path, .747, .094, copper);
        trace(path, .748, .031, i % 2 ? bronze : rose, i % 3 === 0
          ? { phase: (4 + i) / 8, speed: .77 + index * .07, hue: 'amber' } : null);
        block(v, .747, 1.56, .121, .003, .051, gold);
        block(v, .748, 1.535, .161, .004, .019, bronze);
        block(v, .748, 1.48, .103, .004, .015, nickel);
      }
      block(0, .748, 1.628, 2.956, .004, .03, copper);
      for (let j = -3; j < 3; j++) {
        const u = (j + .5) * .42;
        trace([[u, 1.614], [u, 1.397], [u * .73, 1.115]], .7465, .02, bronze);
        block(u, .747, 1.51, .074, .004, .074, bronze, 0, quarter / 2);
        block(u, .749, 1.51, .042, .002, .042, recess, 0, quarter / 2);
      }
      block(1.518, .748, 1.518, .153, .004, .153, recess, .001);
      block(1.518, .749, 1.518, .09, .003, .09, nickel);
    });

    // Four separately machined copper combs fan out. The skived fins have
    // narrow polished crowns, a continuous base and a pair of end manifolds.
    // Each bank turns about its own center, keeping the pins with the carrier.
    const finMetal = metal('#dd824c', .26);
    const crown = metal('#ffbf82', .19);
    signs.forEach(sx => signs.forEach(sz => {
      const x = sx * .829, z = sz * .829;
      const delay = .166 + (sx + 1) * .033 + (sz + 1) * .024;
      piece(.083 + sx * .268, -.328 - sz * .093, .245 + sz * .276,
        sx * sz * .101, .187 - .026 * sx, sx * .063, x, .794, z, delay);
      box(x, .759, z, 1.505, .017, 1.505, bronze, 0, .006);
      box(x, .769, z, 1.461, .008, 1.458, recess, 0, .003);
      for (let i = 0; i < 12; i++) {
        const u = x + (i - 5.5) * .116;
        const depth = 1.29 - (i === 0 || i === 11 ? .137 : 0);
        box(u, .802, z, .069, .065, depth, finMetal, 0, .009);
        // Polished lip and a narrow capillary groove cut into each crown.
        box(u, .835, z, .051, .006, depth - .022, rose, 0, .002);
        box(u - .015, .838, z, .018, .002, depth - .04, crown, 0, 0);
        box(u + .008, .838, z, .014, .002, depth - .092, bronze, 0, 0);
        for (const d of signs) {
          const v = z + d * (depth * .5 - .076);
          box(u, .837, v, .067, .005, .046, bronze, 0, 0);
          box(u, .839, v, .056, .0015, .017, crown, 0, 0);
        }
      }
      signs.forEach(d => {
        box(x, .796, z + d * .683, 1.294, .053, .086, copper, 0, .009);
        box(x, .823, z + d * .683, 1.238, .006, .033, gold, 0, .002);
        for (let i = -4; i <= 4; i++) {
          box(x + i * .127, .826, z + d * .683, .069, .004, .02, recess, 0, 0);
        }
        const pinX = x + d * .663;
        const pinZ = z + d * .663;
        box(pinX, .801, pinZ, .108, .062, .108, titanium, 0, .011);
        box(pinX, .832, pinZ, .067, .008, .067, gold, 0, .003);
        box(pinX, .836, pinZ, .032, .003, .032, recess, quarter / 2, 0);
      });
    }));

    edges((block, stud, trace, index) => {
      // Front rail drops below the copper stack, rear rail rises above it.
      // Longitudinal tilt exposes the milled edge on each of the side rails.
      const local = turns[index];
      const [dx, dz] = local(0, index % 2 ? .719 : .788);
      const [px, pz] = local(0, 1.8);
      const dy = [-1.114, .021, .947, -.131][index];
      const yaw = [.022, -.044, -.021, .049][index];
      const pitch = [.26, .106, -.22, .131][index];
      const roll = [-.02, -.355, .027, .343][index];
      const delay = .083 + index * .021;
      piece(dx, dy, dz, yaw, pitch, roll, px, .795, pz, delay);
      // Each local +x,+z corner receives one diagonal cut.
      function shoulder(radius, cut, width, bottom, top, mat, bevel) {
        const tangent = radius - cut;
        const center = radius - cut * .5 - width / (2 * Math.SQRT2);
        const h = top - bottom;
        block(0, bottom + h / 2, radius - width / 2, 2 * tangent, h, width, mat, bevel);
        block(center, bottom + h / 2 + .003, center, cut * Math.SQRT2, h, width, mat, bevel, quarter / 2);
      }
      shoulder(1.927, .286, .284, .702, .752, copper, .016);
      shoulder(1.951, .294, .292, .749, .812, recess, .013);
      shoulder(1.988, .324, .339, .806, .869, titanium, .022);
      shoulder(1.946, .307, .313, .858, .895, graphite, .013);

      // Split light pipe tucked between the copper plate and titanium cap.
      // Keep the bright core narrow so the face remains the primary light.
      const cool = index % 2 === 1;
      const lens = cool ? { ...ice, glow: .31 } : amber;
      block(0, .778, 1.959, 3.214, .035, .026, bronze, .003);
      block(0, .779, 1.977, 1.657, .019, .013, lens, .004);
      signs.forEach(d => {
        block(d * 1.147, .779, 1.977, .535, .019, .013, lens, .004);
        for (let i = 0; i < 3; i++) {
          block(d * (1.469 + i * .061), .779, 1.977, .032, .021, .013, nickel, .003);
        }
      });
      // Pinstripe around the top bevel and couplers spanning the corner joints.
      block(0, .895, 1.896, 3.15, .008, .022, gold, .003);
      block(0, .896, 1.864, 2.84, .005, .023, recess);
      for (let i = -15; i <= 15; i++) {
        const broad = i % 5 === 0;
        block(i * .088, .899, 1.864, broad ? .053 : .01, .003, .021, broad ? rose : graphite);
      }
      block(1.772, .901, 1.772, .335, .012, .053, gold, .004, quarter / 2);
      block(1.696, .903, 1.696, .257, .012, .038, recess, .004, quarter / 2);
      block(1.696, .912, 1.696, .146, .009, .018, lens, .002, quarter / 2);

      // Fine engraved registration grooves, without competing with the logo.
      signs.forEach(d => {
        trace([[d * 1.315, 1.798], [d * .974, 1.798], [d * .902, 1.726], [d * .47, 1.726]],
          .897, .022, recess);
        trace([[d * 1.315, 1.772], [d * .987, 1.772], [d * .915, 1.7], [d * .47, 1.7]],
          .898, .011, bronze);
        block(d * 1.314, .897, 1.744, .022, .009, .081, titanium, .002);
        // Tensioner recess, two captive tabs and a milled contact window.
        block(d * 1.125, .896, 1.706, .303, .006, .067, recess);
        block(d * 1.125, .899, 1.707, .189, .006, .022, bronze);
        for (const s of signs) {
          block(d * 1.125 + s * .123, .9, 1.706, .02, .008, .062, nickel, .002);
        }
        for (let i = 0; i < 5; i++) {
          block(d * (.45 + i * .085), .897, 1.8, .023, .007, .067, titanium, 0, d * .42);
        }
      });
      // One machine-readable index band at the front, vents on the flanks.
      if (index === 0) {
        let cursor = -.35;
        for (let i = 0; i < 30; i++) {
          const width = .007 + ((13 * i + 7 * i * i) % 5) * .003;
          block(cursor, .897, 1.769, width, .008, i % 6 ? .087 : .122, nickel);
          cursor += width + .011;
        }
      } else {
        block(0, .897, 1.765, .674, .01, .123, recess, .004);
        for (let i = -4; i <= 4; i++) {
          block(i * .068, .907, 1.765, .029, .013, .091, graphite, .004, .35);
        }
      }

      // Countersinks remain attached to the rail. Threaded shafts initially
      // hidden in the metal lift out with the heads about their own axes.
      signs.forEach(d => {
        const u = d * 1.473;
        stud(u, .897, 1.759, .11, .011, titanium, .004);
        stud(u, .903, 1.759, .092, .006, recess, .002);
        stud(u, .906, 1.759, .06, .003, bronze, .001);
        stud(u, .908, 1.759, .044, .003, recess, .001);
      });
      signs.forEach(d => {
        const u = d * 1.473;
        const [x, z] = local(u, 1.759);
        const rise = [.651, .558, .23, .541][index] + d * .038;
        const spin = -(2.18 + .14 * index + d * .09) * Math.PI * 2;
        // Compensate the rail's small rotation at the screw center.
        const tx = dx + yaw * (z - pz) - .109 * roll;
        const ty = dy + rise + roll * (x - px) - pitch * (z - pz);
        const tz = dz - yaw * (x - px) + .109 * pitch;
        // Split spring washer. Match the shaft's lateral motion and float
        // the washer halfway between the countersink and the turning head.
        piece(tx, ty - rise * .5, tz, spin * .17, 0, 0, x, .914, z, delay);
        const washer = [];
        for (let j = 0; j <= 24; j++) {
          const a = d * (j * .246 + index);
          washer.push([x + .061 * Math.cos(a), .913 + j * .00021, z + .061 * Math.sin(a)]);
        }
        g.tube(washer, .007, rose);
        piece(tx, ty, tz, spin, 0, 0, x, .905, z, delay);
        stud(u, .932, 1.759, .078, .014, nickel, .005);
        stud(u, .94, 1.759, .058, .006, graphite, .002);
        // Six-lobed drive sockets turn with the fasteners. Offset the
        // intersecting broach cuts slightly in height for stable rasterization.
        for (let i = 0; i < 3; i++) {
          const angle = .23 * index + d * .58 + Math.PI * i / 3;
          block(u, .943 + i * .0006, 1.759, .087, .004, .026, recess, .001, angle);
        }
        stud(u, .834, 1.759, .034, .192, titanium, .005);
        // A continuous helical thread moves rigidly with the rotating head.
        const helix=[];
        for (let k = 0; k <= 80; k++) {
          const a = Math.PI*k/8;
          helix.push([x+.036*Math.cos(a), .749+k*.0017, z+.036*Math.sin(a)]);
        }
        g.tube(helix,.007,nickel);
      });
    });

    // Two banks of bent copper heat pipes lie between the fin crowns
    // (.839) and the cover (.899). Split the evaporator down its center
    // seam to show the individual pipes and the two condenser headers.
    for (const side of signs) {
      piece(side * .492, .106, .219, -.042 * side, .116, .05 * side,
        side * .759, .869, 0, .232);
      const inner = side * .113, outer = side * 1.388;
      box(inner, .866, 0, .217, .052, 1.306, bronze, 0, .008);
      box(inner, .893, 0, .178, .006, 1.249, rose, 0, .002);
      box(inner, .896, 0, .091, .001, 1.177, graphite, 0, 0);
      box(outer, .866, 0, .167, .052, 2.781, copper, 0, .008);
      box(outer, .893, 0, .114, .006, 2.731, nickel, 0, .002);
      box(outer, .896, 0, .07, .001, 2.616, bronze, 0, 0);
      for (let i = 0; i < 8; i++) {
        const start = (i - 3.5) * .151, end = (i - 3.5) * .352;
        // Tangents at both ends lie along X so the tubes enter the
        // cylindrical ferrules squarely, even at the outermost bends.
        const path = [[side * .21, start]];
        for (let j = 0; j <= 10; j++) {
          const t = j / 10;
          path.push([side * (.342 + .851 * t), start + (end - start) * t * t * (3 - 2 * t)]);
        }
        path.push([side * 1.315, end]);
        g.tube(path.map(([u,v]) => [u, .869, v]), .025, i % 2 ? rose : finMetal);
        wire(path, .8945, .013, crown, i % 2 ? routePulse(i, side, 'amber') : null);
        for (const [u, v, dir] of [[.22, start, 1], [1.306, end, -1]]) {
          const at = d => [side * (u + d * dir), .869, v];
          g.tube([at(0), at(.083)], .029, titanium);
          g.tube([at(.022), at(.062)], .03, gold);
        }
        box(inner, .897, start, .065, .002, .036, copper, 0, 0);
        box(outer, .896, end, .051, .002, .123, graphite, 0, 0);
        box(outer, .897, end, .036, .001, .077, gold, 0, 0);
      }
    }

    // A continuous, open gasket lifts clear before the headers move.
    // Butt the short rails into the long ones at the two inner corners.
    piece(0, .501, -.142, -.083, .135, -.025, 0, .87, 0, .126);
    edges((block, stud, trace, index) => {
      const short = index % 2;
      block(0, .852, 1.561, short ? 2.998 : 3.246, .024, .124, graphite, .009);
      block(0, .877, 1.55, short ? 2.998 : 3.202, .039, .102, recess, .008);
      block(0, .897, 1.553, short ? 3.032 : 3.18, .002, .074, bronze);
      block(0, .898, 1.553, 2.951, .001, .028, rose);
      for (const d of signs) {
        for (let i = 0; i < 3; i++) {
          block(d * (1.23 + .074 * i), .88, 1.602, .043, .026, .005, nickel);
        }
      }
    });

    // The vents lift off the face first. Share the hinge and angles with
    // the cap so their housings sweep back along with the lettering.
    function cap(side = 0, end = 0) {
      const vent = side !== 0;
      piece(.04 + .413 * side, vent ? 1.249 : 1.045, -.686 + .11 * end,
        -.187, .207, -.034, 0, .891, 0, vent ? .013 : .064);
    }
    cap();
    plate(3.209, .899, .914, copper, .007);
    plate(3.164, .911, .922, gold, .004);
    plate(3.126, .916, .926, recess, .004);
    box(0, .923, 0, 3.08, .04, 3.08,
      { color: '#242b37', metal: .76, rough: .3, finish: 'logo' }, 0, .018);
    g.inlay(.942,3.08);

    // Enameled pockets stay behind when the four louver cartridges lift.
    // The recessed thermal strips show through the slits in the closed cap.
    for (const sx of signs) for (const sz of signs) {
      const x=sx*1.288, z=sz*.324;
      box(x,.946,z,.127,.01,.48,recess,0,.004);
      box(x,.952,z,.096,.004,.444,bronze,0,0);
      box(x,.955,z,.087,.004,.437,recess,0,0);
      for (const d of signs) {
        const u = x + d * .023;
        wire([[u,z-.202],[u,z+.202]],.9575,.014,rose,
          d === sx ? routePulse(sx+sz,d,'amber') : null);
      }
      cap(sx,sz);
      for (let j=-4;j<=4;j++) {
        const v=z+j*.046;
        box(x,.973,v,.118,.031,.023,graphite,sz*.18,.006);
        box(x,.989,v,.107,.004,.013,titanium,sz*.18,0);
      }
      for (const d of signs) {
        box(x+d*.063,.963,z,.026,.041,.518,graphite,0,.008);
        box(x+d*.064,.984,z,.01,.003,.481,d===sx?nickel:bronze,0,0);
        box(x,.965,z+d*.241,.112,.041,.032,titanium,0,.007);
      }

      // A stepped land follows the two right-angle turns of each engraved
      // corner. Sockets at the bend locate the polished cover strip.
      cap();
      const path=[[.302,1.313],[.576,1.313],[.77,1.119],[1.112,1.119],
        [1.201,1.03],[1.201,.764]].map(([u,v])=>[sx*u,sz*v]);
      wire(path,.945,.048,recess);
      wire(path,.946,.032,bronze);
      const conduit=path.map(([u,v])=>[u,.956,v]);
      g.tube(conduit,.0125,titanium);
      wire(path,.969,.011,gold,routePulse(sx,sz,sz > 0 ? 'amber' : 'ice'));
      for (const j of [0,3,5]) {
        const [u,v]=path[j];
        cylinder(u,.953,v,.046,.019,recess,.003);
        cylinder(u,.966,v,.034,.016,gold,.003);
        cylinder(u,.975,v,.02,.004,graphite,.001);
        box(u,.978,v,.021,.003,.005,nickel,quarter*.5*sx*sz,0);
      }
    }

    // Scribed corner brackets, pin-one fiducial, and a short status register.
    // Preserve the full central field for the renderer's engraved AK mark.
    edges((block, stud, trace, index) => {
      trace([[1.158, 1.473], [1.393, 1.473], [1.473, 1.393], [1.473, 1.158]], .945, .015, titanium);
      trace([[1.256, 1.433], [1.374, 1.433], [1.433, 1.374], [1.433, 1.256]], .945, .008, bronze);
      if (index === 3) {
        stud(1.269, .945, 1.269, .047, .006, gold, .002);
        const [x, z] = turns[index](1.269, 1.269);
        annulus(x, .946, z, .071, .018, recess);
        annulus(x, .947, z, .069, .007, titanium);
      }
      if (index === 0) {
        for (let i = 0; i < 5; i++) {
          const x = (i - 2) * .107;
          block(x, .945, 1.45, .068, .006, .022, { ...amber, glow: .53, phase: i / 5 }, .002);
        }
      }
    });
    piece();
  };
})();
