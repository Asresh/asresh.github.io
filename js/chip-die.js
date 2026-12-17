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
    const ink = '#090e1b';
    const gold = ['#40232a', '#9e5539', '#de8d47', '#ffd689'];
    const sea = ['#09283b', '#08556a', '#14a3a9', '#8bd5c8'];
    const blue = ['#151b40', '#283975', '#5666b5', '#adabef'];
    const slate = ['#142333', '#375269', '#719397', '#d5d6b3'];

    function rect(x,y,w,h,color) {
      ctx.fillStyle = color;
      ctx.fillRect(x,y,w,h);
    }

    function frame(x,y,w,h,color,line=1) {
      ctx.strokeStyle = color;
      ctx.lineWidth = line;
      ctx.strokeRect(x,y,w,h);
    }

    // A small reticle of standard cells and vias, reused inside the logic blocks.
    // The high-frequency features stay aligned to texels at both 2K and 4K.
    function cells(palette) {
      const tile = document.createElement('canvas');
      tile.width = tile.height = 192 * unit;
      const g = tile.getContext('2d');
      g.scale(unit, unit);
      g.fillStyle = palette[0];
      g.fillRect(0,0,192,192);
      for (let y=0; y<192; y+=6) {
        let x=0;
        while (x<192) {
          const w = 3 + Math.floor(random()*22);
          g.fillStyle = pick([palette[1],palette[2],palette[2],palette[3]]);
          g.fillRect(x,y,w,2);
          g.fillStyle = pick([ink,palette[1],palette[2]]);
          g.fillRect(x,y+3,w,2);
          g.fillStyle = palette[3];
          g.fillRect(x,y,1,4);
          x += w+1;
        }
      }
      for (let i=0; i<150; i++) {
        const x = Math.floor(random()*192);
        const y = Math.floor(random()*192);
        g.fillStyle = pick([ink,palette[1],palette[2],palette[3]]);
        g.fillRect(x,y,1,Math.floor(random()*68));
      }
      const pattern = ctx.createPattern(tile,'repeat');
      pattern.setTransform(new DOMMatrix().scale(1/unit));
      return pattern;
    }
    const lattice = [sea,blue,gold,slate].map(cells);

    // Power rails and signal bundles. Doglegs change the routing pitch where
    // a bus enters a narrower block.
    function bus(x,y,length,width,palette,turn=0,vertical=false) {
      ctx.save();
      ctx.translate(x,y);
      if (vertical) ctx.transform(0,1,1,0,0,0);
      const colors = [palette[1],palette[2],palette[2],palette[3],slate[2]];
      for (let j=0; j<width; j+=3) {
        const color = pick(colors);
        if (!turn) rect(0,j,length,j%12 ? 1 : 2,color);
        else {
          // Offset the elbow by tan(22.5°) to keep the pitch constant at 45°.
          const bend = length*.35 - Math.sign(turn)*j*.4142;
          ctx.beginPath();
          ctx.moveTo(0,j);
          ctx.lineTo(bend,j);
          ctx.lineTo(bend+Math.abs(turn),j+turn);
          ctx.lineTo(length,j+turn);
          ctx.strokeStyle = color;
          ctx.lineWidth = j%12 ? 1 : 2;
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    function ram(x,y,w,h,palette,columns,rows) {
      rect(x,y,w,h,palette[0]);
      frame(x+1,y+1,w-2,h-2,palette[2]);
      const dx = (w-8)/columns;
      const dy = (h-8)/rows;
      for (let i=0; i<columns; i++) {
        for (let j=0; j<rows; j++) {
          const a=x+4+i*dx, b=y+4+j*dy;
          const vertical = palette === gold || dx > 1.65 * dy;
          const width = vertical ? dy-4 : dx-3;
          const depth = vertical ? dx-3 : dy-4;
          ctx.save();
          ctx.translate(a,b);
          if (vertical) ctx.transform(0,1,1,0,0,0);
          rect(0,0,width,depth,palette[1]);
          for (let k=0;k<depth-1;k+=3) rect(0,k,width,1.5,palette[2]);
          rect(0,depth-2,width,1,palette[3]);
          rect(width*.5,0,1,depth,palette[0]);
          rect(width*.5+1,0,.5,depth,palette[3]);
          if (width>30) {
            rect(width*.23,0,.5,depth,palette[0]);
            rect(width*.77,0,.5,depth,palette[0]);
          }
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
      bus(x+85,y+128,373,15,slate,36);
      bus(x+183,y+175,293,9,gold,13);
      bus(x+104,y+147,101,21,gold,0,true);
      bus(x+412,y+84,258,10,sea,0,true);
      bus(x+237,y+23,282,6,blue,29,true);
      rect(x+178,y,2,348,gold[3]);
      for (let i=0;i<24;i++) rect(x+175,y+3+i*14,8,3,gold[i%4 ? 2 : 3]);
      for (let i=0;i<7;i++) {
        rect(x+434+i*23,y+212,17,71,ink);
        rect(x+436+i*23,y+214,13,67,lattice[alt ? 1 : 0]);
      }
    }

    function quadrant() {
      rect(154,154,798,760,'#17202a');
      for (let i=0; i<4; i++) {
        const y = 154+i*192;
        ram(154,y,174,161,i%2 ? blue : sea,3,4);
        bus(154,y+165,174,15,gold);
      }
      bus(334,154,760,12,gold,0,true);
      core(352,154,false);
      core(352,566,true);
      bus(352,510,600,15,gold,23);
      bus(352,530,600,6,sea,23);
      bus(768,512,184,12,slate);
      bus(352,543,184,11,slate);
      for (const x of [355,917]) {
        for (let i=0;i<3;i++) {
          rect(x+11*i,507,6,54,ink);
          rect(x+11*i,508,3,52,gold[2]);
          rect(x+11*i-1,529,5,9,gold[3]);
        }
      }
      logic(962,154,56,757,2);
      bus(967,154,760,13,gold,0,true);
      bus(985,154,760,19,slate,0,true);
      for (let i=0; i<7; i++) {
        const y=198+i*106;
        ram(944,y,51,38,slate,2,2);
      }
    }

    function rim() {
      // Repeated I/O cells and pin landing pads.
      for (let i=0; i<11; i++) {
        const x = 159+i*158;
        const accent = i%3 === 1 ? gold : slate;
        logic(x,42,149,95,3);
        ram(x+57,82,89,50,i%2 ? blue : sea,4,1);
        for (let j=0;j<8;j++) {
          const a=x+18*j+4;
          rect(a,46,13,29,ink);
          rect(a+2,49,9,22,accent[2]);
          rect(a+3,52,6,13,accent[3]);
        }
        bus(x+5,81,53,34,gold,0,true);
      }
      bus(154,139,1740,9,gold);
      rect(40,40,99,99,lattice[2]);
      for (let i=0;i<5;i++) for (let j=0;j<5;j++) {
        const x=44+18*i, y=44+18*j;
        rect(x,y,15,15,ink);
        rect(x+3,y+3,9,9,gold[3]);
      }
    }

    rect(0,0,2048,2048,ink);
    for (let i=0;i<4;i++) {
      ctx.save();
      ctx.translate(1024,1024);
      ctx.rotate(i*Math.PI/2);
      ctx.translate(-1024,-1024);
      rim();
      ctx.restore();

      ctx.save();
      if (i&1) ctx.transform(-1,0,0,1,2048,0);
      if (i&2) ctx.transform(1,0,0,-1,0,2048);
      quadrant();
      ctx.restore();
    }
    for (let i=0; i<2; i++) {
      ctx.save();
      if (i) ctx.transform(-1,0,0,1,2048,0);
      logic(154,925,744,198,0);
      ram(158,932,180,182,slate,3,5);
      bus(349,931,543,27,gold,37);
      bus(349,969,543,14,sea,37);
      bus(349,1072,543,33,gold,-39);
      bus(349,1059,543,12,blue,-39);
      ram(359,998,180,38,blue,6,1);
      ram(685,1071,197,45,sea,5,1);
      ram(685,930,197,32,sea,5,1);
      ctx.restore();
    }
    // Central switch fabric, separated by a narrow isolation channel.
    rect(895,895,258,258,ink);
    frame(900,900,248,248,gold[2],3);
    logic(908,908,232,232,2);
    for (let i=0;i<4;i++) {
      const x=922+(i%2)*110, y=922+(i>>1)*110;
      const hue = i === 0 || i === 3 ? sea : blue;
      rect(x,y,94,94,lattice[3]);
      ram(x+7,y+7,80,80,hue,3,3);
      const d = 901 + 246*(i%2), e = 901 + 246*(i>>1);
      rect(d-6,e-6,12,12,gold[3]);
      rect(d-3,e-3,6,6,ink);
    }
    bus(873,1018,302,14,gold);
    bus(1018,873,302,14,gold,0,true);
    for (let j=0; j<6; j++) {
      const r=6+j*5;
      frame(r,r,2048-r*2,2048-r*2,[gold[3],gold[1],slate[1],gold[2],slate[2],gold[1]][j],j===0?5:2);
    }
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
