/* Color map only. The chip shader supplies illumination, reflections and motion. */
(function () {
  'use strict';

  window.ChipDie = function (size) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const ctx = canvas.getContext('2d', { alpha: false });
    const unit = size / 2048;
    ctx.scale(unit, unit);
    let seed = 0x55b319ef;
    const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) >>> 0) / 4294967296;
    const pick = list => list[Math.floor(random() * list.length)];
    const ink = '#050816';
    const gold = ['#341934', '#ae5338', '#ffa558', '#ffecb2'];
    const sea = ['#061a30', '#00607a', '#16d7d3', '#bcffdf'];
    const blue = ['#101036', '#362686', '#7489ff', '#cecaff'];
    const slate = ['#121a37', '#355476', '#84b3d6', '#e4f4ff'];

    function rect(x,y,w,h,color) {
      ctx.fillStyle = color;
      ctx.fillRect(x,y,w,h);
    }

    function frame(x,y,w,h,color,line=1) {
      ctx.strokeStyle = color;
      ctx.lineWidth = line;
      ctx.strokeRect(x,y,w,h);
    }

    // Print a repeating mask once, in the same units as the 2048-wide
    // floorplan. At 4096, half-width features resolve into separate traces.
    function mask(w,h,draw) {
      const tile = document.createElement('canvas');
      tile.width = w * unit;
      tile.height = h * unit;
      const g = tile.getContext('2d');
      g.scale(unit, unit);
      draw((x,y,width,height,color)=>{
        g.fillStyle = color;
        g.fillRect(x,y,width,height);
      });
      const pattern = ctx.createPattern(tile,'repeat');
      pattern.setTransform(new DOMMatrix().scale(1/unit));
      return pattern;
    }
    const palettes = [sea,blue,gold,slate];
    // Standard cells, short orthogonal interconnects, then an upper
    // power mesh with paired via stacks where the straps cross.
    const lattice = palettes.map(p=>mask(192,192,fill=>{
      fill(0,0,192,192,p[0]);
      for (let y=0; y<192; y+=8) {
        for (let x=0; x<192; ) {
          const w = 4+Math.floor(random()*19);
          fill(x,y,w,3,pick([p[1],p[2],p[2],p[3]]));
          fill(x,y+1,w-2,1,p[0]);
          fill(x,y+4,w,3,pick([ink,p[1],p[2]]));
          fill(x+1,y,1,6,p[3]);
          fill(x+w-3,y+3,1,5,p[1]);
          x+=w+1;
        }
      }
      for (let i=0; i<144; i++) {
        const x=Math.floor(random()*192), y=Math.floor(random()*192);
        const h=Math.floor(random()*56);
        fill(x,y,3,h,p[0]);
        fill(x+1,y,1,h,pick([p[1],p[2],p[3]]));
        fill(x,y,3,2,p[3]);
      }
      for (let i=0;i<192;i+=48) {
        fill(i,0,4,192,ink);
        fill(i+1,0,1.5,192,p[2]);
        fill(0,i,192,3,ink);
        fill(0,i+1,192,1,p[2]);
        for (let j=0;j<192;j+=48) {
          fill(i,j,4,4,p[3]);
          fill(i+1,j+1,2,2,p[1]);
        }
      }
    }));
    // Paired bit lines share a word line. The darker column every
    // eight pairs carries the local supply down the memory array.
    const memory = new Map(palettes.map(p=>[p,mask(32,16,fill=>{
      for (let i=0;i<32;i+=4) {
        fill(i,0,1,16,p[2]);
        fill(i+2,0,1,16,p[1]);
        fill(0,i/2,32,1,p[2]);
      }
      fill(0,0,1.5,16,p[0]);
      fill(0,0,32,1,p[3]);
      fill(0,8,32,.5,p[0]);
    })]));
    const contacts = mask(4,4,fill=>{
      fill(0,0,4,4,ink);
      fill(0,0,3,3,gold[2]);
      fill(0,0,2,1,gold[3]);
      fill(1,1,1,1,gold[0]);
    });

    // Power rails and signal bundles. Doglegs change the routing pitch where
    // a bus enters a narrower block.
    function bus(x,y,length,width,palette,turn=0,vertical=false) {
      ctx.save();
      ctx.translate(x,y);
      if (vertical) ctx.transform(0,1,1,0,0,0);
      function line(j,t,color) {
        if (!turn) return rect(0,j-t/2,length,t,color);
        // Offset the elbow by tan(22.5°) to keep the pitch constant at 45°.
        const bend = length*.35 - Math.sign(turn)*j*.4142;
        ctx.beginPath();
        ctx.moveTo(0,j);
        ctx.lineTo(bend,j);
        ctx.lineTo(bend+Math.abs(turn),j+turn);
        ctx.lineTo(length,j+turn);
        ctx.strokeStyle = color;
        ctx.lineWidth = t;
        ctx.stroke();
      }
      line(width/2,width+2,ink);
      for (let j=0; j<width; j+=3) {
        const color = j%12 ? pick([palette[1],palette[2],slate[2]]) : palette[3];
        line(j+1,1.5,color);
        line(j+2.5,.5,palette[1]);
        const tap=j%9;
        rect(tap,j,3,2,palette[3]);
        rect(length-3-tap,j+turn,3,2,palette[3]);
      }
      ctx.restore();
    }

    function ram(x,y,w,h,palette,columns,rows) {
      rect(x,y,w,h,ink);
      frame(x+1,y+1,w-2,h-2,palette[2]);
      const dx = (w-6)/columns;
      const dy = (h-6)/rows;
      for (let i=0; i<columns; i++) {
        for (let j=0; j<rows; j++) {
          const a=x+4+i*dx, b=y+4+j*dy;
          const vertical = palette === gold || dx > 1.65 * dy;
          const width = (vertical ? dy : dx)-2;
          const depth = (vertical ? dx : dy)-2;
          ctx.save();
          ctx.translate(a,b);
          if (vertical) ctx.transform(0,1,1,0,0,0);
          // Mirror adjacent arrays around a shared sense amplifier strip.
          if ((vertical ? i : j)%2) {
            ctx.translate(0,depth);
            ctx.scale(1,-1);
          }
          rect(0,0,width,depth,(i+j)%2 ? palette[0] : palette[1]);
          rect(0,0,width,depth-3,memory.get(palette));
          rect(0,depth-3,width,3,contacts);
          rect(0,depth-4,width,1,palette[3]);
          // Word line decoder between the two half arrays.
          const mid=width*.5;
          rect(mid-2,0,4,depth,ink);
          rect(mid-1,0,1,depth,palette[2]);
          rect(mid+1,0,.5,depth,palette[3]);
          if (width>36) rect(mid,depth-5,3,4,palette[3]);
          ctx.restore();
        }
      }
    }

    function logic(x,y,w,h,index) {
      rect(x,y,w,h,lattice[index]);
      // Irregular standard-cell groupings between power rails.
      for (let j=0; j<h-20; ) {
        const dy = Math.min(h-j,12+Math.floor(random()*46));
        for (let i=0; i<w-14; ) {
          const dx = Math.min(w-i,10+Math.floor(random()*64));
          const hue = pick([sea,slate,gold,blue]);
          rect(x+i,y+j,dx-1,dy-2,pick([hue[0]+'77',hue[2]+'47',ink+'40']));
          if (random()>.55) {
            rect(x+i,y+j,dx-1,1,hue[3]);
            rect(x+i,y+j,1,dy-1,hue[2]);
          }
          i+=dx;
        }
        j+=dy;
      }
    }

    // Two equal-length H-tree stages distribute a clock to 16 sinks.
    function clockTree(x,y) {
      function branch(u,v,r) {
        for (const [width,color] of [[6,ink],[3,gold[2]],[1,gold[3]]]) {
          rect(u-r,v-width/2,2*r,width,color);
          for (const side of [-r,r]) rect(u+side-width/2,v-r,width,2*r,color);
        }
        rect(u-4,v-4,8,8,contacts);
      }
      branch(x,y,28);
      for (const dx of [-28,28]) for (const dy of [-28,28]) {
        branch(x+dx,y+dy,14);
        for (const a of [-14,14]) for (const b of [-14,14]) {
          rect(x+dx+a-5,y+dy+b-5,10,10,ink);
          rect(x+dx+a-3,y+dy+b-3,6,6,sea[3]);
          rect(x+dx+a-2,y+dy+b-2,4,4,sea[1]);
        }
      }
    }

    // The two compute units per quadrant share a cache bank and a crossbar.
    function core(x,y,alt) {
      const accent = alt ? blue : sea;
      logic(x,y,600,348,alt ? 1 : 0);
      ram(x+3,y+3,167,111,gold,3,3);
      ram(x+3,y+123,74,220,accent,1,6);
      ram(x+85,y+254,91,89,slate,2,3);
      logic(x+189,y+5,156,115,3);
      logic(x+185,y+202,122,137,2);
      logic(x+423,y+198,173,145,alt ? 0 : 1);
      ram(x+354,y+3,235,70,accent,6,2);
      ram(x+483,y+81,106,108,slate,2,4);
      ram(x+318,y+243,89,100,gold,2,4);
      rect(x+85,y+123,381,74,ink+'bb');
      bus(x+85,y+128,373,21,accent,32);
      bus(x+183,y+172,293,12,gold,13);
      bus(x+104,y+147,101,21,gold,0,true);
      bus(x+412,y+84,258,10,sea,0,true);
      bus(x+214,y+110,160,6,blue,29,true);
      clockTree(x+246,y+269);
      rect(x+176,y,6,348,ink);
      rect(x+178,y,3,348,gold[3]);
      for (let i=0;i<24;i++) rect(x+173,y+3+i*14,12,5,gold[i%4 ? 2 : 3]);
      // Repeated bit slices with local register files below the array.
      bus(x+433,y+204,155,7,accent);
      for (let i=0;i<7;i++) {
        const u=x+434+i*23;
        rect(u,y+212,17,77,ink);
        rect(u+2,y+214,13,71,lattice[alt ? 1 : 0]);
        rect(u+7,y+211,2,78,accent[2]);
        for (let j=0;j<6;j++) {
          rect(u+2,y+217+j*12,13,4,ink);
          rect(u+3,y+217+j*12,11,2,j%3 ? accent[3] : gold[2]);
        }
      }
      bus(x+434,y+292,155,9,gold);
      ram(x+433,y+304,157,34,alt ? sea : blue,4,1);
      // Metal shields above the arithmetic lanes and the clock tree.
      for (let i=0;i<4;i++) {
        const a=x+197+35*i;
        rect(a,y+11,26,95,ink);
        rect(a+3,y+13,20,82,lattice[i%2 ? 3 : alt ? 0 : 1]);
        rect(a+3,y+44,20,8,contacts);
        rect(a+3,y+69,20,4,contacts);
        rect(a+2,y+97,22,6,(i%2 ? gold : accent)[3]);
      }
    }

    function quadrant() {
      // The cut planes at 896 and 1152 also delimit the active regions.
      // Leave room for the seal ring and the saw kerf on each of nine dies.
      ctx.save();
      ctx.translate(150,150);
      ctx.scale(696/798,696/760);
      ctx.translate(-154,-154);
      rect(154,154,798,760,'#17202a');
      for (let i=0; i<4; i++) {
        const y = 154+i*192;
        ram(154,y,174,161,i%2 ? blue : sea,3,4);
        // Keep the last crossbar inside the bank before the seal ring.
        bus(154,y+163,174,i===3 ? 9 : 15,gold);
        if (i!==3) rect(158,y+181,166,8,contacts);
      }
      bus(334,154,760,12,gold,0,true);
      core(352,154,false);
      core(352,566,true);
      bus(352,510,600,15,gold,23);
      bus(352,530,600,6,sea,23);
      bus(605,510,347,16,slate);
      bus(352,542,191,16,slate);
      rect(596,507,8,22,contacts);
      rect(544,540,8,20,contacts);
      for (const x of [355,917]) {
        for (let i=0;i<3;i++) {
          rect(x+11*i,507,6,54,ink);
          rect(x+11*i,508,3,52,gold[2]);
          rect(x+11*i-1,529,5,9,gold[3]);
        }
      }
      ctx.restore();
      for (let i=0;i<2;i++) {
        ctx.save();
        if (i) ctx.transform(0,1,1,0,0,0);
        bus(151,850,693,12,sea);
        for (let j=0;j<14;j++) {
          const x=152+j*50;
          rect(x,847,26,18,ink);
          rect(x+2,850,22,10,j%3 ? gold[2] : sea[3]);
        }
        ctx.restore();
      }
    }

    // An octagonal top-metal spiral on the clock recovery blocks.
    function spiral(x,y) {
      rect(x-23,y-23,46,46,ink);
      frame(x-22,y-22,44,44,slate[2]);
      rect(x-1,y,2,23,sea[2]);
      ctx.beginPath();
      ctx.moveTo(x+23,y);
      for (let i=0;i<=32;i++) {
        const a=i*Math.PI/4, r=20-i*.5;
        ctx.lineTo(x+r*Math.cos(a),y+r*Math.sin(a));
      }
      ctx.lineTo(x,y);
      ctx.strokeStyle=gold[2];
      ctx.lineWidth=2.5;
      ctx.stroke();
      ctx.strokeStyle=gold[3];
      ctx.lineWidth=1;
      ctx.stroke();
      rect(x-2,y-2,4,4,contacts);
    }

    function rim() {
      for (let i=0; i<5; i++) {
        const x = 150+i*144;
        const accent = i%3 === 1 ? gold : slate;
        logic(x,42,135,91,3);
        ram(x+54,82,81,50,i%2 ? blue : sea,4,1);
        for (let j=0;j<8;j++) {
          const a=x+17*j+1;
          rect(a,46,13,29,ink);
          rect(a+2,49,9,22,accent[2]);
          rect(a+3,52,6,13,accent[3]);
        }
        if (i%2) spiral(x+26,106);
        else {
          bus(x+5,81,48,34,gold,0,true);
          rect(x+41,81,8,48,contacts);
        }
      }
      bus(150,139,710,6,gold);
      rect(40,40,99,99,lattice[2]);
      for (let i=0;i<5;i++) for (let j=0;j<5;j++) {
        const x=44+18*i, y=44+18*j;
        rect(x,y,15,15,ink);
        rect(x+3,y+3,9,9,gold[3]);
      }
    }

    function seal(x,y,w,h) {
      for (const [s,color,thickness] of [[12,slate[2],2],[16,slate[1],2],[20,gold[3],2],
        [26,contacts,5],[31,gold[1],1],[34,sea[2],2]]) {
        frame(x+s,y+s,w-2*s,h-2*s,color,thickness);
      }
      for (const a of [x+22,x+w-22]) for (const b of [y+22,y+h-22]) {
        rect(a-10,b-10,20,20,ink);
        rect(a-7,b-7,14,14,gold[3]);
        rect(a-3,b-3,6,6,ink);
      }
    }

    function bridge() {
      logic(39,934,817,180,1);
      ram(43,940,152,168,slate,3,4);
      ram(209,939,164,32,sea,6,1);
      ram(209,1077,164,32,sea,6,1);
      ram(626,939,173,38,blue,5,1);
      ram(626,1071,173,38,blue,5,1);
      // Taper a pair of shielded bundles into the central switch.
      rect(205,976,646,96,ink+'cd');
      bus(206,998,642,15,sea,-19);
      bus(206,1035,642,15,sea,19);
      bus(206,1017,642,15,gold);
      // Repeater islands in the space opened by the diverging rails.
      for (const y of [997,1034]) {
        for (let i=0;i<8;i++) {
          const x=471+i*41;
          rect(x,y,36,17,slate[1]);
          rect(x+1,y+1,34,15,lattice[i%2 ? 1 : 0]);
          rect(x+2,y+6,32,4,contacts);
        }
      }
      bus(400,939,185,25,slate);
      bus(400,1084,185,25,slate);
      for (let i=0;i<8;i++) {
        const y=945+21*i;
        rect(811,y-2,47,18,ink);
        rect(815,y,39,12,i%2 ? sea[3] : gold[3]);
        rect(820,y+2,11,8,slate[1]);
      }
      seal(0,896,896,256);
    }

    rect(0,0,2048,2048,ink);
    for (let i=0;i<4;i++) {
      ctx.save();
      ctx.translate(1024,1024);
      ctx.rotate(i*Math.PI/2);
      ctx.translate(-1024,-1024);
      rim();
      ctx.save();
      ctx.transform(0,1,1,0,0,0);
      rim();
      ctx.restore();
      quadrant();
      seal(0,0,896,896);
      bridge();
      ctx.restore();
    }
    // Central switch fabric, separated by a narrow isolation channel.
    rect(895,895,258,258,ink);
    logic(930,930,188,188,2);
    seal(896,896,256,256);
    for (let i=0;i<4;i++) {
      const x=936+(i%2)*99, y=936+(i>>1)*99;
      const hue = i === 0 || i === 3 ? sea : blue;
      rect(x,y,77,77,lattice[3]);
      ram(x+3,y+3,71,71,hue,2,2);
    }
    bus(934,1017,180,15,gold);
    bus(1017,934,180,15,gold,0,true);
    // Pin-one orientation mark and optical registration crosses.
    for (let i=0;i<4;i++) {
      const span=74-i*18;
      rect(40,40+i*18,span,18,ink);
      rect(44,44+i*18,span-8,8,i%2 ? gold[2] : gold[3]);
    }
    for (const [x,y] of [[1024,24],[24,1024],[2024,1024],[1024,2024]]) {
      rect(x-16,y-15,32,30,ink);
      rect(x-13,y-2,26,4,gold[3]);
      rect(x-2,y-13,4,26,gold[3]);
    }
    return canvas;
  };
})();
