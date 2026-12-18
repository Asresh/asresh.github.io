/* Carrier board for the opening processor. Coordinates within one circuit
   quadrant are u along a socket edge and v away from the die. Rotating the
   routes keeps the pin field registered to the package on all four sides. */
(function () {
  'use strict';

  const { PI } = Math;
  const sides = [-1, 1];
  const ceramic = { color: '#171d29', metal: .15, rough: .39 };
  const epoxy = { color: '#262e3c', metal: .17, rough: .54 };
  const shadow = { color: '#080d19', metal: .09, rough: .69 };
  const mask = { color: '#141e2a', metal: .34, rough: .43 };
  const solder = { color: '#a6a6a6', metal: .83, rough: .27 };
  const copper = { color: '#c67745', metal: .8, rough: .27 };
  const aged = { color: '#85503a', metal: .71, rough: .37 };
  const bronzeBore = { color:'#583827', metal:.79, rough:.43 };
  const buried = { color: '#374252', metal: .66, rough: .46 };
  const contact = { color: '#eab677', metal: .85, rough: .27 };
  const tin = { color: '#cec7ba', metal: .72, rough: .29 };
  const ferrite = { color: '#38404b', metal: .38, rough: .45 };
  const silk = { color: '#8491a1', metal: .09, rough: .57 };
  const brushed = { color: '#7b8189', metal: .73, rough: .34, finish: 'brushed' };
  const capTop = { color: '#b0ac9f', metal: .87, rough: .32, finish: 'brushed' };
  const inscription = { color: '#202937', metal: .22, rough: .52, finish: 'print' };
  const stamp = { color:'#536279', metal:.38, rough:.49 };
  const tinned = { color:'#a58465', metal:.86, rough:.29, finish:'brushed' };
  const legendInk = { color:'#0c1321', metal:.12, rough:.73, finish:'print' };
  const enamel = { ...ceramic, finish:'print' };
  const resistorCodes = ['102', '472', '103', '221'];
  const typeface = 'Menlo, Consolas, "Liberation Mono", monospace';

  // The first two columns hold the memory packages. Three narrow columns
  // share the same texture and sampler for board silk and component values.
  const legends = new Map();
  function reserve(text) {
    const i = legends.size;
    legends.set(text, [1024 + (i % 3) * 170, Math.floor(i / 3) * 64]);
  }
  for (const prefix of ['U0','U1','D0','C0','C1','R0','TP0','TP1','L0','PM0']) {
    for (let i = 1; i <= 8; i++) reserve(prefix + i);
  }
  for (const value of [...resistorCodes, 'R47', '1R0', '2R2', 'GND']) reserve(value);
  for (let i = 1; i <= 4; i++) {
    reserve('J0' + i);
    reserve('H0' + i);
  }
  const atlasWidth = 1536, atlasHeight = Math.max(2048, Math.ceil(legends.size/3)*64);

  window.ChipMarkings = function () {
    const art=document.createElement('canvas');
    art.width=atlasWidth;
    art.height=atlasHeight;
    const c=art.getContext('2d',{alpha:false});
    for (let i=0;i<8;i++) {
      c.save();
      c.translate(512*(i%2),512*Math.floor(i/2));
      c.scale(1,2/3);
      c.fillStyle='#ac0000';
      c.font='600 68px '+typeface;
      c.fillText('AKM–0'+(i+1),59,345);
      c.fillStyle='#700000';
      c.font='500 35px '+typeface;
      c.fillText('B'+(1+(i>>1))+'   DQ'+(i%2?'8–15':'0–07'),60,409);
      c.fillStyle='#006900';
      c.fillRect(60,232,79,11);
      c.fillRect(146,232,17,11);
      c.fillStyle='#8d0000';
      for (let j=0;j<36;j++) {
        const w=(j*7+i*3+j*j)%6;
        c.fillRect(61+j*7,503,2+w*.67,j%6===0?58:47);
      }
      // Matrix of inspection dots, with two solid locating edges.
      for (let r=0;r<9;r++) for (let s=0;s<9;s++) {
        if(s===0 || r===8 || ((s*17+r*11+i*7+r*s)%13)<6)
          c.fillRect(348+11*s,466+11*r,9.5,9.5);
      }
      c.fillStyle='#500000';
      for (let j=0;j<11;j++) c.fillRect(51+40*j,682,15,j%5===0?29:16);
      // Position dots over the twenty gull-wing pins and number pin one.
      c.fillStyle='#940000';
      c.font='600 20px '+typeface;
      for (let j=0;j<10;j++) {
        const x=75+j*40.28;
        c.fillRect(x-3,39,6,13);
        c.fillRect(x-3,732,6,13);
      }
      c.fillText('1', 101, 78);
      c.fillText('10', 425, 78);
      c.fillText('20', 62, 674);
      c.fillText('11', 425, 674);
      c.fillStyle='#006400';
      c.fillRect(60,594,391,2);
      c.fillStyle='#770000';
      c.font='500 22px '+typeface;
      c.fillText('AKM  /  BANK '+(1+(i>>1))+'  /  '+(i%2?'HIGH BYTE':'LOW BYTE'),59,631);
      c.restore();
    }
    c.font='600 51px '+typeface;
    c.textAlign='center';
    c.textBaseline='middle';
    c.fillStyle='#ee0000';
    for (const [text, [x,y]] of legends) c.fillText(text,x+85,y+32,148);
    return art;
  };

  function light(hue, phase, glow = .74) {
    return {
      color: hue === 'ice' ? '#5cdaff' : '#ff8d37',
      metal: .17, rough: .25, glow, phase: phase % 1
    };
  }

  function quadrant(g, q) {
    const yaw = q * PI / 2;
    const points = [
      (u, v) => [u, v], (u, v) => [v, -u],
      (u, v) => [-u, -v], (u, v) => [-v, u]
    ];
    const world = points[q];
    const phase = q * .213;
    const hue = q % 2 ? 'ice' : 'amber';
    const other = q % 2 ? 'amber' : 'ice';

    // Heights in this module are measured up from the board surface.
    function rect(u, v, base, w, d, h, material, bevel = 0, angle = 0) {
      const [x, z] = world(u, v);
      g.box(x, base + h / 2, z, w, h, d, material, yaw + angle, bevel);
    }
    function printed(text, ...body) {
      const [x,z] = legends.get(text);
      g.uv(170/atlasWidth, 64/atlasHeight, x/atlasWidth, z/atlasHeight);
      rect(...body);
      g.uv();
    }
    function silkLabel(text, u, v, h = .094, angle = 0) {
      printed(text, u, v, .001, h * 170/64, h, .001, legendInk, 0, angle);
    }
    function disc(u, v, base, r, h, material, bevel = .003) {
      const [x, z] = world(u, v);
      g.cylinder(x, base + h / 2, z, r, h, material, bevel);
    }
    function line(path, height, width, material, signal = null) {
      g.wire(path.map(([u, v]) => world(u, v)), height, width, material, signal);
    }

    // A recessed channel and a narrower conductor share the same centerline.
    // Every diagonal jog is 45 degrees. The bends are staggered to maintain
    // the gap between neighbors even on the inside of each bend.
    function trace(path, width, material, current) {
      line(path, .003, width + .024, shadow);
      line(path, .006, width, material, current);
    }
    function pulse(offset, speed, color) {
      return { phase: (phase + offset) % 1, speed, hue: color };
    }
    const bank = side => q * 2 + (side > 0 ? 2 : 1);

    function via(u, v, radius = .051, plating = contact) {
      disc(u, v, .002, radius*1.06, .009, aged);
      disc(u, v, .011, radius, .007, plating, .002);
      disc(u, v, .018, radius * .69, .002, bronzeBore, 0);
      disc(u, v, .020, radius * .54, .002, shadow, 0);
    }
    // Square lands keep these small blind vias on the low-poly mesh.
    function blindVia(u, v, width, metal) {
      rect(u,v,.006,width,width,.005,metal,0,PI/4);
      rect(u,v,.011,width*.54,width*.54,.002,bronzeBore,0,PI/4);
    }
    function toe(u, v, wide = .047) {
      rect(u, v, .007, wide, .129, .009, contact);
      rect(u, v + .018, .016, wide * .64, .049, .004, aged);
      rect(u, v - .024, .016, wide * .84, .021, .007, tinned, .002);
    }
    function bracket(u, v, w, d, length = .109, ink = silk) {
      for (const du of sides) for (const dv of sides) {
        const x = u + du * w / 2;
        const z = v + dv * d / 2;
        line([[x - du * length, z], [x, z], [x, z - dv * length]], .009, .015, ink);
      }
    }
    function passive(u, v, longAxis, face, body = .232, d = .109) {
      // Copper lands, exposed ends of solder fillets and enamel body.
      const w = longAxis ? d : body;
      const depth = longAxis ? body : d;
      const h = d * .76;
      rect(u, v, .013, w, depth, h, face, .014);
      if (face===ceramic && !longAxis && body>.23) {
        const value=resistorCodes[(q+Math.round(v*12))%4];
        printed(value,u,v,h+.0131,body*.53,d*.6,.001,enamel);
      } else {
        const mark = face===aged ? tinned : stamp;
        const shift = .15*body;
        rect(u+(longAxis?0:shift), v+(longAxis?shift:0), h+.0131,
          longAxis?d*.72:.019, longAxis?.019:d*.72, .001, mark);
        if (body>.23) {
          rect(u-(longAxis?0:shift), v-(longAxis?shift:0), h+.0131,
            longAxis?d*.68:.009, longAxis?.009:d*.68, .001, mark);
        }
      }
      for (const end of sides) {
        const shift = end * body * .41;
        const x = longAxis ? u : u + shift;
        const z = longAxis ? v + shift : v;
        rect(x, z, .002, longAxis ? d * 1.26 : body * .38,
          longAxis ? body * .38 : d * 1.26, .011, aged);
        rect(x, z, .012, longAxis ? d * 1.07 : body * .244,
          longAxis ? body * .244 : d * 1.07, h + .005, solder, .006);
        // Thin exposed copper reveal where the end cap meets the ceramic.
        rect(u+((x-u)*.676), v+((z-v)*.676), .012,
          longAxis ? d*1.025 : .012, longAxis ? .012 : d*1.025, h+.003, tinned);
      }
    }
    function reservoir(u, v, r, height, jacket) {
      // A rolled can, crimped foot, recessed vent and polarity mark.
      rect(u, v, .002, r * 2.12, r * 2.12, .065, ceramic, .032);
      disc(u, v, .056, r, height - .056, jacket, .021);
      disc(u, v, .092, r * 1.025, .037, brushed, .008);
      disc(u, v, height - .053, r * 1.02, .059, solder, .013);
      disc(u, v, height, r * .883, .016, capTop, .006);
      disc(u, v, height+.016, r*.695, .002, ferrite, 0);
      disc(u, v, height+.018, r*.666, .003, capTop, .001);
      rect(u, v, height + .021, 1.2 * r, .015, .003, ferrite, 0, -.72);
      rect(u, v, height + .022, 1.2 * r, .015, .004, ferrite, 0, .72);
      rect(u + .72 * r, v, height + .016, r * .13, r * .67, .005, ceramic);
    }
    function choke(u, v) {
      rect(u, v, .006, .632, .706, .109, solder, .022);
      rect(u, v, .047, .681, .573, .368, ceramic, .043);
      for (let j = -2; j <= 2; j++) {
        rect(u + j * .119, v, .113, .082, .619, .33, aged, .021);
      }
      rect(u, v, .423, .657, .626, .099, ferrite, .025);
      rect(u - .176, v - .195, .522, .156, .021, .003, silk);
      printed(['R47','1R0','2R2'][Math.floor(v)%3],u,v,.522,.5,.184,.002,
        { ...ferrite, finish:'print' });
    }

    // Five independent bundles emerge from each edge. The center bus has a
    // negative-space island inside its split, occupied by termination parts.
    function innerBus(side) {
      for (let j = 0; j < 6; j++) {
        const a = .036 + .072 * j;
        const spread = .223;
        const b = a + spread;
        const bend = 2.78 - j * .045;
        const join = 4.62 + j * .045;
        const flare = 6.35 - j * .049;
        const path = [
          [a, 2.08], [a, bend], [b, bend + spread],
          [b, join], [a, join + spread], [a, flare],
          [b, flare + spread], [b, 7.97]
        ].map(([u, v]) => [u * side, v]);
        const live = j === 1 || j === 4;
        const signal = live ? pulse(j * .027 + (side === 1 ? .29 : 0), .92, hue) : null;
        if (side === -1) path.reverse();
        trace(path, j === 0 || j === 5 ? .029 : .023, live ? copper : aged, signal);
        toe(a * side, 2.254);
      }
    }

    function memoryBus(side, center, halfDepth) {
      // Ten exposed gull-wing leads on each end of a ceramic memory device.
      const start = center - halfDepth;
      const finish = center + halfDepth;
      const middle = 1.5465 * side;
      const flipped = (q + (side === 1 ? 1 : 0)) % 2 === 1;
      const active = flipped ? other : hue;
      for (let i = 0; i < 10; i++) {
        const a = .688 + i * .073;
        const b = a + .53;
        const first = 3.065 - .042 * i;
        const path = [[a, 2.08], [a, first], [b, first + .53], [b, start + .1]];
        const turn = finish + .633 - i * .043;
        const returnAt = 9.39 + .044 * i;
        const tail = [[b, finish - .1], [b, turn], [b + .368, turn + .368],
          [b + .368, returnAt], [b, returnAt + .368], [b, 11.97]];
        if (flipped) {
          path.reverse();
          tail.reverse();
        }
        const live = i === 3 || i === 4 || i === 8;
        const shift = i * .036 + (side === -1 ? .42 : 0);
        trace(path.map(([u, v]) => [side * u, v]), .024, live ? copper : aged,
          live ? pulse(shift, .81, active) : null);
        trace(tail.map(([u, v]) => [side * u, v]), .025, i % 3 ? buried : aged,
          i === 4 ? pulse(shift + .13, .73, active) : null);
        toe(side * a, 2.254);

        for (const end of sides) {
          const v = center + end * halfDepth;
          const u = side * b;
          rect(u, v + end * .112, .008, .052, .189, .012, contact);
          // The tinned heel overlaps a rolled solder fillet and leaves a
          // gold rim around the foot of each gull-wing lead.
          rect(u, v + end * .107, .02, .046, .143, .026, solder, .006);
          rect(u, v + end * .182, .02, .044, .018, .007, tinned);
          rect(u, v + end * .061, .044, .039, .042, .091, tin);
          rect(u, v + end * .014, .118, .041, .128, .03, solder);
        }
      }

      bracket(middle, center, 1.177, 2 * halfDepth + .502);
      rect(middle, center, .011, 1.033, 2 * halfDepth, .127, shadow, .019);
      rect(middle, center, .128, 1.047, 2 * halfDepth + .01, .155, ceramic, .028);
      g.uv(512/atlasWidth,512/atlasHeight,side>0?512/atlasWidth:0,q*512/atlasHeight);
      rect(middle, center, .28, .928, 2 * halfDepth - .112, .014, inscription, .005);
      g.uv();
      disc(middle - .329, start + .175, .293, .032, .006, solder, .001);
      for (const d of sides) {
        rect(middle + d*.487, center, .253, .028, halfDepth*1.64, .032, shadow,.003);
        for(let j=-5;j<=5;j++) {
          rect(middle+d*.486, center+j*.1, .284, .023, .028, .003, j===-5?aged:buried);
        }
      }
      rect(middle - .416, start - .182, .009, .077, .074, .004, silk);
      silkLabel('U0'+bank(side),side*2.155,center,.106,-PI/2);
    }

    function outsideBus(side) {
      for (let j = 0; j < 8; j++) {
        const a = 1.529 + .072 * j;
        const b = a + 1.201;
        const c = b + 1.13;
        const bend = 2.78 - .049 * j;
        const flare = 5.21 - .046 * j;
        const join = 7.47 + .046 * j;
        const last = 9.42 - .046 * j;
        const path = [[a, 2.08], [a, bend], [b, bend + 1.201], [b, flare],
          [c, flare + 1.13], [c, join], [c - .8, join + .8],
          [c - .8, last], [c + .93, last + 1.73], [c + .93, 11.97]]
          .map(([u, v]) => [side * u, v]);
        const live = j === 0 || j === 3 || j === 6;
        const glow = live ? pulse(.31 + j * .047 + (side > 0 ? .273 : 0), .76, other) : null;
        if (side === 1) path.reverse();
        trace(path, j % 3 ? .022 : .031, live ? copper : aged, glow);
        toe(a * side, 2.254);
      }
    }

    // Sparse copper fences, divided reference marks, bypass capacitors and
    // plated vias between the tightly packed signal corridors.
    function nearField(side, center, halfDepth) {
      for (let i = 0; i < 2; i++) {
        const u = side * (.54 + i * .074);
        line([[u, 2.139], [u, 2.405 + .081 * i]], .007, .015, i === 0 ? contact : buried);
      }
      passive(.54 * side, 2.495, true, ceramic, .184, .087);
      passive(1.462 * side, 2.462, true, ferrite, .188, .084);
      const count = q % 2 ? 5 : 4;
      const id = bank(side);
      silkLabel('R0'+id, side*.91, 3.463, .081);
      // Shared return on the inside, individual taps on the outside.
      // Keep the registration ticks clear of the resistor lands.
      line([[side*.748,3.245],[side*.773,3.27],[side*.773,3.637+.199*(count-1)]],
        .005,.013,aged);
      for (let i = 0; i < count; i++) {
        const v = 3.637 + .199 * i;
        passive(.939 * side, v, false, (i + q) % 3 ? ceramic : aged, .257, .124);
        line([[side*.773,v],[side*.825,v]],.006,.015,copper);
        line([[side*1.056,v],[side*1.12,v],[side*1.158,v+.038]],.005,.014,aged);
        blindVia(side*1.158,v+.038,.034,contact);
      }
      for (let i = 0; i < 6; i++) {
        const v = 3.369 + i * .22;
        rect(.724 * side, v, .004, .029, i % 3 ? .077 : .126, .004, silk);
      }
      via(.748 * side, 3.245, .053, copper);
      via(1.993 * side, 3.347, .054, copper);
      via(2.139 * side, 3.493, .054, copper);
      line([[side * 1.993, 3.347], [side * 2.139, 3.493], [side * 2.139, 4.016]],
        .005,.023,aged,pulse(.038*id,.71,hue));

      // A bank of tiny status lights in the gap between the outer buses.
      // Alternate populated footprints with unlit sensor pads.
      const populated = side === (q % 2 ? 1 : -1);
      const x = side * 2.139;
      silkLabel('D0'+id,x,4.183,.084);
      rect(x, 3.841, .006, .176, .527, .028, brushed, .006);
      rect(x, 3.841, .034, .154, .459, .043, ceramic, .01);
      for (let i = -1; i <= 1; i++) {
        const color = populated && i !== 0 ? light(hue, phase + .22 * (i + 1), .56) : ferrite;
        const v=3.841+i*.134;
        rect(x, v, .077, .115, .097, .006, brushed, .002);
        rect(x, v, .083, .101, .089, .003, shadow);
        rect(x, v, .086, .083, .071, .018, color, .007);
        for (const d of sides) rect(x+d*.08, v, .021, .019, .046, .038, tinned);
      }
      for (let i = 0; i < 6; i++) {
        const z = 3.982 + i * .246;
        if (i === 1 || i === 4) via(side * 2.422, z, .061, solder);
        else passive(side * 2.422, z, false, i % 2 ? mask : ferrite, .267, .127);
      }
      // Return each pair to a plated via on the inside. Keep a separate
      // supply rail on the outside, clear of the diagonal signal bundle.
      line([[side*2.539,3.982],[side*2.539,5.212]],.005,.017,aged);
      for (const i of [1,4]) {
        const v = 3.982 + i * .246;
        for (const d of sides) {
          const u = side * 2.305;
          line([[u,v+d*.246],[u,v+d*.117],[side*2.422,v]],.006,.016,buried);
        }
      }
      silkLabel('C1'+id,side*2.422,5.363,.087);
      silkLabel('C0'+id,side*.728,center-.527,.084);
      for (let i = 0; i < 3; i++) {
        const v = center - .301 + i * .302;
        passive(.738 * side, v, false, (i + q) % 2 ? aged : epoxy, .248, .137);
      }
      via(.726 * side, center + .611, .061);
      // Ground fence beside the memory part. Terminate it at the two
      // corners of the pin field rather than running through the package.
      const edge = center - halfDepth;
      line([[side*2.236,edge],[side*2.236,center+halfDepth],
        [side*2.318,center+halfDepth+.082]],.005,.016,buried);
      for (let i = 0; i <= 8; i++) {
        const v = edge + i * halfDepth * .25;
        rect(side*2.236,v,.005,.035,.035,.003,i%4 ? aged : contact);
        rect(side*2.236,v,.008,.02,.02,.002,shadow);
      }
    }

    function corners() {
      // Only the clockwise boundary belongs to this quadrant.
      line([[2.117, 2.294], [2.294, 2.294], [2.294, 2.117]], .009, .022, silk);
      line([[2.115, 2.358], [2.358, 2.358], [2.358, 2.115]], .009, .014, aged);
      via(2.507, 2.507, .083);
      silkLabel('TP0'+bank(-1),2.629,2.629,.069,-PI/4);
      for (const edge of sides) {
        const path = [[2.737, 2.54], [3.755, 3.558], [4.048, 3.558]];
        line(edge === 1 ? path : path.map(([x, z]) => [z, x]), .005, .018, buried);
        const guard = [[2.638,2.498],[2.768,2.498],[3.767,3.497],[4.048,3.497]];
        line(edge === 1 ? guard : guard.map(([x,z])=>[z,x]), .005,.013,aged,
          edge===1 ? pulse(.11,.63,other) : null);
        for (const v of [3.497,3.558]) {
          blindVia(edge===1?4.048:v,edge===1?v:4.048,.033,contact);
        }
      }
      for (let i = 0; i < 5; i++) {
        const u = 2.746 + i * .174;
        rect(u, u, .009, .093, .056, .008, i === 0 ? contact : aged, 0, -PI / 4);
        rect(u, u, .017, .052, .035, .003, i === 0 ? tin : tinned, 0, -PI / 4);
        for (const d of sides) {
          const at=u+d*.079;
          rect(u+d*.035,u-d*.035,.005,.088,.013,.002,buried,0,-PI/4);
          rect(at,u-d*.079,.005,.016,.017,.002,stamp);
        }
      }
      via(3.681, 3.681, .085, solder);
      silkLabel('TP0'+bank(1),3.803,3.803,.068,-PI/4);
      for (let i = 0; i < 3; i++) {
        const u = 3.948 + i * .234;
        passive(u, u, false, i === 1 ? ceramic : ferrite, .289, .138);
      }
      // Machined board mount with a recessed cross drive.
      const pos = 5.069;
      silkLabel('H0'+(q+1),pos+.427,pos+.427,.105,-PI/4);
      // Four pairs of short centering marks surround the plated mount.
      for (let i = 0; i < 4; i++) {
        const a=i*PI/2, x=Math.sin(a), z=Math.cos(a);
        rect(pos+x*.538,pos+z*.538,.005,.017,.083,.003,silk,0,a);
        rect(pos+x*.589,pos+z*.589,.005,.103,.013,.003,silk,0,a);
      }
      disc(pos, pos, .001, .478, .028, aged, .006);
      disc(pos, pos, .023, .426, .057, shadow, .013);
      disc(pos, pos, .065, .364, .149, brushed, .034);
      for (let i=0; i<32; i++) {
        const a=i*PI/16;
        rect(pos+.278*Math.sin(a),pos+.278*Math.cos(a),.214,
          .012,i%4?.057:.097,.003,i%4?ferrite:tin,0,a);
      }
      disc(pos, pos, .211, .215, .009, ferrite, .004);
      for (let i = 0; i < 2; i++) {
        rect(pos, pos, .22 + .001 * i, .361, .081, .006, shadow, 0, .22 + i * PI / 2);
      }
    }

    function centerField() {
      silkLabel('GND',0,4.613,.09);
      for (let i = 0; i < 4; i++) {
        passive(0, 3.268 + i * .294, false, i === 1 ? aged : ceramic, .298, .134);
      }
      for (const side of sides) {
        via(side * .102, 4.415, .047, solder);
        line([[side*.204,3.268],[side*.204,4.313],[side*.102,4.415]],
          .005,.015,aged);
        for (let i = 0; i < 4; i++) {
          const v=3.268+i*.294;
          line([[side*.154,v],[side*.204,v]],.005,.013,copper);
        }
      }
      // A shielded link with a row of gold edge contacts and status lamps.
      rect(0, 8.243, .013, 1.732, .79, .226, ceramic, .031);
      silkLabel('J0'+(q+1),0,7.778,.087);
      rect(0, 8.243, .226, 1.758, .823, .056, brushed, .012);
      rect(0, 8.243, .282, 1.592, .591, .118, epoxy, .025);
      for (let i = 0; i < 12; i++) {
        const u = (i - 5.5) * .121;
        rect(u, 8.185, .4, .058, .339, .022, contact);
        rect(u, 8.533, .087, .057, .473, .119, solder);
        line([[u, 8.609], [u, 9.5], [1.56 * u, 9.5 + .56 * Math.abs(u)], [1.56 * u, 11.97]],
          .006, .038, buried);
      }
      for (const edge of sides) {
        rect(edge * .749, 7.892, .235, .078, .068, .104, light(hue, phase + (edge > 0 ? .4 : 0)));
        for (let j = 0; j < 4; j++) passive(edge * .14, 7.019 + j * .21, false, ceramic, .187, .097);
      }
    }

    // A twelve-lead power controller in each wedge between the outer buses
    // and the diagonal mounting point. One bank escapes into blind vias.
    // The other bank bends around the mount towards the power components.
    function driver(side) {
      const id=bank(side), u=side*3.69, v=4.532;
      silkLabel('U1'+id,u,4.133,.089);
      bracket(u,v,.635,.647,.061);
      rect(u,v,.012,.397,.566,.041,shadow,.009);
      rect(u,v,.049,.41,.565,.104,ceramic,.017);
      printed('PM0'+id,u,v,.153,.303,.116,.001,enamel);
      rect(u-.126,v-.209,.153,.045,.045,.003,stamp,0,PI/4);
      rect(u+.012,v+.184,.153,.232,.01,.002,stamp);
      rect(u+.15,v+.184,.153,.019,.01,.002,contact);
      for (let i=0;i<6;i++) {
        const pin=v+(i-2.5)*.091;
        for (const d of sides) {
          const x=u+d*.256;
          rect(x,pin,.005,.099,.058,.013,contact);
          rect(x,pin,.018,.087,.046,.021,solder);
          rect(u+d*.218,pin,.032,.038,.042,.062,brushed);
          rect(u+d*.202,pin,.089,.062,.042,.009,tin);
        }
        line([[side*3.41,pin],[side*3.325,pin]],.006,.016,aged);
        blindVia(side*3.325,pin,.045,copper);
        const x=4.467-i*.06, bend=5.249+i*.038, end=5.254-i*.088;
        const path=[[3.961,pin],[x,pin+x-3.961],[x,bend],
          [end,bend+end-x],[end,6.312]];
        line(path.map(([a,b])=>[side*a,b]),.006,.018,i%3 ? buried : aged,
          i===2 ? pulse(id*.072,.76,hue) : null);
        rect(side*end,6.321,.006,.058,.119,.007,aged);
        rect(side*end,6.321,.013,.042,.093,.004,tin);
      }
      silkLabel('TP1'+id,side*5.034,6.465,.09);
    }

    function outerField(side) {
      // Component populations differ on the four edges. The repeated footprint
      // is intentional, but only the rear edge carries tall power components.
      const height = [.46, .624, .931, .718][q];
      const variant = (q + (side > 0 ? 1 : 0)) % 4;
      driver(side);
      for (let i = 0; i < 3; i++) {
        const u = (i === 2 ? 2.834 : 2.98) * side;
        const v = 6.303 + i * .711;
        if (i === 0 && variant % 2) choke(u, v);
        else if (i === 2 && variant < 2) {
          for (let j = -1; j <= 1; j++) passive(u, v + j * .244, false, epoxy, .48, .164);
        } else reservoir(u, v, .31, height, variant ? mask : brushed);
      }
      for (let j = 0; j < 6; j++) {
        const v = 8.246 + .249 * j;
        passive(side * 2.616, v, false, j % 3 ? ceramic : ferrite, .357, .157);
      }

      const axis = 5.687 * side;
      if (variant !== 2) silkLabel('L0'+bank(side),axis,6.457,.105);
      for (let i = 0; i < 3; i++) {
        const v = 6.941 + i * 1.113;
        if (variant === 2) reservoir(axis, v, .431, height + .14, ceramic);
        else choke(axis, v);
        for (let j = -1; j <= 1; j++) {
          passive(4.967 * side, v + j * .231, false, j ? ferrite : ceramic, .302, .147);
        }
      }

      // A second bank of fan-out, at the edge of the lens.
      for (let i = 0; i < 12; i++) {
        const u = 6.52 + .102 * i;
        const v = 8.737 - .049 * i;
        const path = [[u, 7.986], [u, v], [u + .94, v + .94], [u + .94, 11.989]];
        trace(path.map(([x, z]) => [side * x, z]), .039, i % 2 ? aged : buried,
          i % 6 ? null : pulse(.12 * i, .54, hue));
        rect(side * u, 8.051, .008, .071, .344, .037, solder);
      }
      rect(7.09 * side, 8.067, .047, 1.49, .31, .181, ceramic, .025);
      for (let j = 0; j < 4; j++) {
        rect(side * 6.332, 9.9 + j * .437, .013, .891, .336, .264, epoxy, .022);
        rect(side * 6.332, 9.9 + j * .437, .278, .72, .11, .004, ferrite);
      }
    }

    for (const side of sides) {
      const center = 5.48 + (q % 2) * .18 + side * .047;
      const halfDepth = q % 2 ? .811 : .736;
      innerBus(side);
      memoryBus(side, center, halfDepth);
      outsideBus(side);
      nearField(side, center, halfDepth);
      outerField(side);
    }
    centerField();
    corners();
  }

  window.ChipBoard = function (g) {
    for (let q = 0; q < 4; q++) quadrant(g, q);
  };
})();
