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

    // 1. Laminated carrier, plated post grid and exposed fanout.
    layer(1);
    contacts((x, z, row, col) => {
      box(x, .2, z, .074, .08, .074, (row + col) % 5 ? gold : copper, 0, 0);
    });
    plate(4.15, .237, .251, gold, .005);
    plate(4.22, .25, .284, mask, .013);
    plate(4.208, .282, .293, copper, .004);
    plate(4.223, .292, .317, mask, .009);
    plate(3.82, .315, .321, graphite, .002);
    plate(3.75, .32, .324, ceramic, 0);
    for (let i = 0; i < 12; i++) {
      for (let j = 0; j < 12; j++) {
        box((i - 5.5) * .221, .336, (j - 5.5) * .221, .129, .027, .129, (i + j) % 4 ? gold : nickel, 0, 0);
      }
    }
    edges((block, stud, trace, index) => {
      for (let i = 0; i < 24; i++) {
        const u = (i - 11.5) * .107;
        const out = u * 1.26;
        const offset = .016 * (i % 3);
        const current = (i + index) % 6 === 2
          ? { phase: (i + index) / 28, speed: .79, hue: index % 2 ? 'ice' : 'amber' }
          : null;
        trace([[u, 1.309], [u, 1.423 + offset], [out, 1.423 + offset + Math.abs(out - u)],
          [out, 1.876]], .326, .019, i % 4 ? copper : gold, current);
        block(out, .33, 1.92, .081, .017, .141, gold);
        block(out, .292, 2.108, .057, .043, .022, i % 3 ? gold : copper);
      }
      // Corner fiducials and two offset rings in the exposed routing margin.
      stud(1.865, .33, 1.865, .085, .024, gold, .005);
      stud(1.865, .343, 1.865, .045, .004, recess);
      trace([[1.24, 1.373], [1.373, 1.373], [1.743, 1.743], [1.743, 1.807]], .328, .021, gold);
      trace([[1.334, 1.22], [1.473, 1.22], [1.824, 1.571], [1.824, 1.723]], .329, .017, copper);
    });

    // 2. Interposer. Alternate banks in the finer-pitch array have nickel
    // witness rows, so pitch and alignment remain legible at a shallow angle.
    layer(2);
    plate(3.86, .35, .372, bronze, .007);
    plate(3.92, .369, .405, graphite, .012);
    plate(3.93, .403, .425, gold, .008);
    plate(3.899, .423, .455, ceramic, .012);
    plate(3.61, .453, .469, copper, .006);
    plate(3.556, .468, .48, recess, .005);
    for (let i = -7; i <= 7; i++) {
      for (let j = -7; j <= 7; j++) {
        const x = i * .183, z = j * .183;
        const witness = (i + 7) % 5 === 2 && (j + 7) % 5 === 2;
        box(x, .482, z, .138, .007, .138, witness ? nickel : bronze, 0, 0);
        cylinder(x, .497, z, .045, .025, witness ? nickel : gold, .004);
      }
    }
    edges((block, stud, trace, index) => {
      block(0, .47, 1.866, 3.26, .029, .092, titanium, .008);
      block(0, .486, 1.866, 3.14, .006, .056, recess);
      for (let j = -12; j <= 12; j++) {
        const u = j * .124;
        const major = j % 6 === 0;
        block(u, .491, 1.866, major ? .049 : .021, .006, major ? .052 : .029, major ? gold : nickel);
        const start = u * .884;
        trace([[start, 1.371], [start, 1.47], [u, 1.47 + Math.abs(u - start) + .012], [u, 1.746]],
          .483, major ? .022 : .014, major ? gold : copper,
          major ? { phase: .5 + j / 30, speed: .72, hue: 'amber' } : null);
      }
      for (let i = 0; i < 4; i++) {
        const u = 1.502 + (i % 2) * .145, v = 1.502 + Math.floor(i / 2) * .145;
        stud(u, .49, v, .045, .021, i === index ? gold : titanium, .003);
      }
      block(1.811, .467, 1.811, .171, .025, .171, graphite, .006, quarter / 2);
      stud(1.811, .483, 1.811, .056, .011, gold, .004);
    });

    // 3. Silicon package. Copper edge spreaders surround a recessed die.
    // Parallel groups of passives and bond traces sit outside the seal ring.
    layer(3);
    plate(3.68, .51, .53, gold, .008);
    plate(3.762, .528, .582, ceramic, .018);
    plate(3.72, .579, .59, copper, .004);
    plate(3.674, .589, .601, graphite, .005);
    plate(2.996, .599, .626, copper, .011);
    plate(2.909, .625, .647, gold, .008);
    plate(2.842, .646, .659, recess, .005);
    plate(2.76, .653, .679, { color: '#31475c', metal: .76, rough: .22, finish: 'die' }, .006);
    edges((block, stud, trace, index) => {
      block(0, .595, 1.844, 3.19, .03, .052, copper, .009);
      for (let i = 0; i < 16; i++) {
        const u = (i - 7.5) * .185;
        // The copper stack is visible below the raised edge of the lid.
        block(u, .555, 1.882, .108, .046, .025, i % 4 === 0 ? nickel : copper, .005);
        // Terminated ceramic capacitors. Leave a gap in each bank for routing.
        if (i % 4 !== 1) {
          block(u, .629, 1.679, .115, .058, .161, i % 5 === 0 ? titanium : recess, .011);
          signs.forEach(d => block(u, .629, 1.679 + d * .083, .122, .062, .047, nickel, .006));
        } else {
          block(u, .608, 1.718, .105, .016, .117, bronze, .004);
          stud(u, .619, 1.718, .034, .008, gold);
        }
        for (const d of signs) {
          const lead = u + d * .029;
          const start = .952 * u + d * .024;
          trace([[start, 1.502], [start, 1.548], [lead, 1.574 + .04 * Math.abs(u)], [lead, 1.68]],
            .604, .013, d < 0 ? copper : gold,
            i % 4 === 1 && d === 1 ? { phase: (i + index) / 20, speed: .88, hue: 'ice' } : null);
        }
      }
      // Alignment lands at the four cardinal corners of the silicon frame.
      block(1.673, .622, 1.673, .252, .051, .252, bronze, .013);
      block(1.673, .65, 1.673, .207, .017, .207, gold, .006);
      stud(1.673, .661, 1.673, .072, .012, recess, .004);
      stud(1.673, .669, 1.673, .045, .006, index === 2 ? ice : titanium);
    });

    // 4. Lapped thermal face, machined shoulder and inset monogram plate.
    // The shoulder is an octagon made of long straight sections and four
    // diagonal end pieces. Slightly proud corner shoes catch the rim light.
    layer(4);
    plate(2.894, .68, .702, nickel, .008);
    plate(3.19, .698, .733, copper, .014);
    plate(3.466, .727, .795, bronze, .021);
    plate(3.419, .793, .865, graphite, .026);
    edges((block, stud, trace, index) => {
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
      block(1.772, .901, 1.772, .335, .012, .053, gold, .004, quarter / 2);
      block(1.696, .903, 1.696, .257, .012, .038, recess, .004, quarter / 2);
      block(1.696, .912, 1.696, .146, .009, .018, lens, .002, quarter / 2);

      // Fasteners are shouldered into the octagonal frame. A milled drive
      // recess and countersink retain readable scale in extreme close-up.
      signs.forEach(d => {
        const u = d * 1.473;
        stud(u, .897, 1.759, .1, .011, recess, .004);
        stud(u, .906, 1.759, .078, .014, nickel, .005);
        stud(u, .914, 1.759, .052, .006, graphite, .002);
        const slot = .23 * index + d * .58;
        block(u, .917, 1.759, .084, .004, .018, recess, .001, slot);
      });

      // Fine engraved registration grooves, without competing with the logo.
      signs.forEach(d => {
        trace([[d * 1.315, 1.798], [d * .974, 1.798], [d * .902, 1.726], [d * .47, 1.726]],
          .897, .022, recess);
        trace([[d * 1.315, 1.772], [d * .987, 1.772], [d * .915, 1.7], [d * .47, 1.7]],
          .898, .011, bronze);
        block(d * 1.314, .897, 1.744, .022, .009, .081, titanium, .002);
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
    });

    // A polished metal reveal separates the engraved face from a dark gasket.
    plate(3.282, .849, .899, recess, .018);
    plate(3.209, .895, .914, copper, .007);
    plate(3.164, .911, .922, gold, .004);
    plate(3.126, .916, .926, recess, .004);
    box(0, .901, 0, 3.08, .084, 3.08,
      { color: '#242b37', metal: .76, rough: .3, finish: 'logo' }, 0, .032);

    // Scribed corner brackets, pin-one fiducial, and a short status register.
    // Preserve the full central field for the renderer's engraved AK mark.
    edges((block, stud, trace, index) => {
      trace([[1.158, 1.473], [1.393, 1.473], [1.473, 1.393], [1.473, 1.158]], .945, .015, titanium);
      trace([[1.256, 1.433], [1.374, 1.433], [1.433, 1.374], [1.433, 1.256]], .945, .008, bronze);
      if (index === 3) stud(1.269, .945, 1.269, .047, .006, gold, .002);
      if (index === 0) {
        for (let i = 0; i < 5; i++) {
          const x = (i - 2) * .107;
          block(x, .945, 1.45, .068, .006, .022, { ...amber, glow: .53, phase: i / 5 }, .002);
        }
      }
    });
  };
})();
