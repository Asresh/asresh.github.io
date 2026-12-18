/* Socket hardware. The two cam levers on each side pivot over the
   board's fan-out, outside the moving carrier and its bank of gold pins. */
(function () {
  'use strict';
  const { PI, cos, sin } = Math;
  const metal = (color, rough = .28) => ({ color, rough, metal:.82, finish:'brushed' });
  const steel = metal('#515e71', .34);
  const nickel = metal('#a3acb5', .24);
  const gunmetal = metal('#2d3746', .36);
  const gold = metal('#d7a257', .25);
  const bronze = metal('#885338', .32);
  const enamel = { color:'#141c29', metal:.25, rough:.43 };
  const recess = { color:'#070c15', metal:.18, rough:.48 };
  const latched = { color:'#ff963b', metal:.22, rough:.24, glow:.46 };
  const released = { color:'#55d4fa', metal:.24, rough:.26, glow:.64 };

  window.ChipSocket = function (g) {
    g.layer(0);
    for (let q=0; q<4; q++) {
      const yaw = q*PI/2;
      const c = cos(yaw), s = sin(yaw);
      function block(u,v,base,w,d,h,m,r=0,angle=0) {
        g.box(c*u+s*v,base+h/2,c*v-s*u,w,h,d,m,yaw+angle,r);
      }
      function stud(u,v,base,r,h,m,b=0) {
        g.cylinder(c*u+s*v,base+h/2,c*v-s*u,r,h,m,b);
      }
      function point(u,y,v) {
        return [c*u+s*v,y,c*v-s*u];
      }

      // A bridge over the twelve central traces, with a scalloped ceramic
      // comb and gold fingers on the same pitch as the exposed board toes.
      block(0,2.259,.032,.927,.118,.075,enamel,.011);
      block(0,2.187,.105,.921,.067,.045,steel,.008);
      block(0,2.298,.106,.9,.035,.022,gunmetal,.005);
      for (let j=-5.5; j<6; j++) {
        const u=j*.072;
        block(u,2.251,.107,.043,.091,.015,bronze);
        block(u,2.233,.122,.038,.075,.017,gold);
        block(u,2.317,.045,.036,.012,.051,steel);
      }
      for (const side of [-1,1]) {
        const axis = side*1.856;
        // The fixed rail clears the passives at 0.54 and 1.462, and bears
        // against the socket wall. The latch spans the opening above them.
        block(side*.447,2.245,.105,.053,.14,.051,steel,.009);
        block(side*1.327,2.23,.039,1.43,.06,.123,gunmetal,.013);
        block(side*1.353,2.187,.128,1.368,.059,.057,steel,.009);
        block(axis,2.348,.028,.386,.296,.12,enamel,.028);
        block(axis,2.346,.13,.368,.293,.054,steel,.018);
        block(axis,2.495,.058,.313,.009,.044,recess);
        for (let j=-3; j<=3; j++) {
          block(axis+j*.043,2.501,.066,.027,.009,.028,j%3?gunmetal:bronze);
        }
        // The jaw covers the blue witness strip when locked. As it swings
        // clear, expose the plated keeper and its two countersunk tabs.
        block(side*.755,2.317,.031,.257,.226,.123,gunmetal,.018);
        block(side*.755,2.317,.151,.202,.184,.018,steel,.006);
        block(side*.755,2.317,.168,.111,.15,.006,recess);
        block(side*.755,2.317,.174,.043,.121,.003,released);
        for (const d of [-1,1]) {
          block(side*.755+d*.078,2.317,.168,.033,.118,.008,gold);
          block(side*.755+d*.078,2.317,.176,.019,.03,.002,recess);
        }
        block(side*1.284,2.325,.135,.787,.114,.045,bronze,.009);

        // Each spring-loaded jaw turns about the fixed bearing. The slot
        // in the lock turns first, then the opposing arms swing clear.
        const v=2.343;
        const pivot=point(axis,.218,v);
        const delay=(q%2)*.08;
        g.piece(0,0,0,side*.326,0,0,...pivot,.21+delay);
        block(side*1.269,2.327,.18,1.178,.161,.055,nickel,.013);
        block(side*1.268,2.327,.211,1.115,.164,.041,gunmetal,.01);
        block(side*1.371,2.328,.252,.612,.09,.003,recess);
        block(side*1.399,2.33,.255,.519,.043,.009,bronze);
        block(side*1.42,2.335,.264,.45,.017,.004,gold);
        block(side*.82,2.367,.183,.348,.243,.084,steel,.022);
        block(side*.82,2.203,.188,.205,.122,.057,nickel,.009);
        block(side*.82,2.177,.245,.14,.035,.005,gold);
        block(side*.82,2.488,.207,.274,.014,.033,bronze);
        for (let j=0; j<5; j++) {
          block(side*(.709+j*.055),2.368,.265,.032,.179,.021,gunmetal,.005,-side*.215);
        }
        for (let j=0; j<4; j++) {
          block(side*(.741+j*.054),2.491,.218,.022,.012,.019,gold);
        }

        // The spring rides on a straight guide pin between the grip and
        // the bearing block. Leave room below it for the bypass capacitor.
        for (const u of [.992,1.671]) {
          block(side*u,2.448,.129,.069,.112,.096,gunmetal,.012);
          block(side*u,2.449,.225,.031,.082,.004,nickel);
        }
        const guide = u => point(side*u,.175,2.46);
        g.tube([guide(.996),guide(1.665)],.021,steel);
        const coil = [];
        for (let j=0; j<=100; j++) {
          const a=PI*j/5;
          coil.push(point(side*(1.013+j*.00638),.175+.035*cos(a),2.46+.035*sin(a)));
        }
        g.tube(coil,.011,gold);

        // A captive pivot has a copper bearing, indexed collar and slotted
        // drive. Each opposing pair has mirrored lock positions.
        g.piece();
        stud(axis,v,.184,.152,.056,bronze,.011);
        // Fixed index stops sit exactly one quarter turn apart. Offset
        // the first stop towards the outside to clear the moving lever.
        const start = side*.18;
        for (let i=0; i<2; i++) {
          const a=start+i*side*PI*.5;
          const u=axis+.175*sin(a), z=v+.175*cos(a);
          block(u,z,.137,.086,.047,.124,gunmetal,.007,a);
          block(u,z,.26,.062,.031,.006,i?released:latched,0,a);
        }
        g.piece(0,0,0,side*PI*.5,0,0,...pivot,delay);
        stud(axis,v,.237,.146,.036,steel,.008);
        stud(axis,v,.272,.097,.018,nickel,.006);
        block(axis,v,.29,.143,.031,.004,recess,0,side*.55);
        for (let j=0; j<16; j++) {
          const a=j*PI/8, u=axis+.121*sin(a), z=v+.121*cos(a);
          block(u,z,.273,j%4?.011:.019,j%4?.021:.034,.003,j%4?recess:gold,0,a);
          block(axis+.146*sin(a),v+.146*cos(a),.243,.017,.007,.021,j%4?gunmetal:gold,0,a);
        }
        block(axis+.117*sin(start),v+.117*cos(start),.273,.026,.052,.005,nickel,0,start);
        block(axis+.117*sin(start),v+.117*cos(start),.278,.011,.043,.002,recess,0,start);
        g.piece();
      }
    }
  };
})();
