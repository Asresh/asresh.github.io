/* Shared GPU meshes for the opening sequence. Distances are in package
   coordinates, with the motherboard in XZ and the package opening along Y. */
(function () {
  'use strict';
  const { sin, cos, min, max, PI, hypot } = Math;
  const finishes = ['plain','brushed','die','logo','pcb','bond','print'];

  // A face is a grid with separate boundaries for the center and the rounded
  // edge. The vertex shader offsets normals after scaling to preserve the radius.
  function mesh(shape) {
    const data = [];
    function grid(nx, ny, point) {
      let prev;
      for (let j=0; j<=ny; j++) {
        const row = [];
        for (let i=0; i<=nx; i++) {
          row.push(point(i,j));
          if (i && j) {
            data.push(...prev[i-1],...prev[i],...row[i],...prev[i-1],...row[i],...row[i-1]);
          }
        }
        prev = row;
      }
    }
    if (shape === 2) {
      grid(32,5,(i,j)=>{
        const x=cos(PI*i/16), z=sin(PI*i/16), r=j===0||j===5?0:1, side=j<3?-1:1;
        return [r*x,side,r*z,...(j===2||j===3?[x,0,z]:[0,side,0])];
      });
    } else {
      for (let axis=0;axis<3;axis++) for (const d of [-1,1]) {
        const count=shape===0?1:3;
        grid(count,count,(i,j)=>{
          const p=[d,i<count/2?-1:1,j<count/2?-1:1];
          const n=[d,count===1?0:[-1,0,0,1][i],count===1?0:[-1,0,0,1][j]];
          const l=hypot(...n);
          return [...p.slice(axis),...p.slice(0,axis),...[...n.slice(axis),...n.slice(0,axis)].map(k=>k/l)];
        });
      }
    }
    return new Float32Array(data);
  }

  const rgb = color => {
    const hex = parseInt(color.slice(1),16);
    return [(hex>>16)/255,((hex>>8)&255)/255,(hex&255)/255];
  };

  function geometry() {
    const solids = [[],[],[]], tracks = [];
    // Every solid and every point along its wiring receive the same rigid
    // transform. The four sections can break down independently on the GPU.
    let group, travel, crop;
    function piece(dx=0,dy=0,dz=0,yaw=0,pitch=0,roll=0,px=0,py=0,pz=0,delay=0) {
      travel=[dx,dy,dz,delay,yaw,pitch,roll,px,py,pz];
    }
    function uv(sx=1,sy=1,ox=0,oy=0) { crop=[sx,sy,ox,oy]; }
    function layer(index) { group=index; piece(); uv(); }
    layer(0);
    function add(shape,x,y,z,w,h,d,m,yaw,bevel) {
      if (typeof m === 'string') m = {color:m};
      const {color,metal=.55,rough=.36,glow=0,finish='plain',phase=0}=m;
      solids[shape].push(x,y,z,group,w*.5,h*.5,d*.5,bevel,...rgb(color),metal,
        rough,glow,finishes.indexOf(finish),phase,cos(yaw),sin(yaw),...travel,...crop);
    }
    function box(x,y,z,w,h,d,m,yaw=0,bevel=min(.045,.18*min(w,h,d))) {
      add(bevel?1:0,x,y,z,w,h,d,m,yaw,min(.48*min(w,h,d),bevel));
    }
    function cylinder(x,y,z,r,h,m,bevel=min(.018,.15*min(r,h))) {
      add(2,x,y,z,r*2,h,r*2,m,0,min(bevel,h*.45,r*.45));
    }
    // Joined strip with arc length interpolated per fragment. A pulse travels
    // at constant speed through the turns, regardless of the segment lengths.
    function wire(points,y,width,m,signal) {
      if (typeof m === 'string') m = {color:m};
      const tint=rgb(m.color);
      const nodes=[];
      let length=0;
      for (const [x,z] of points) {
        const last=nodes.at(-1);
        if (last) {
          const l=hypot(x-last.x,z-last.z);
          if (l<.00001) continue;
          last.dir=[(last.z-z)/l,(x-last.x)/l];
          length+=l;
        }
        nodes.push({x,z,length});
      }
      if (nodes.length<2) return;
      const {phase=0,speed=1,hue='amber'}=signal||{};
      const info=[...tint,m.metal??.65,m.rough??.31,m.glow??0,group,length,phase,signal?speed:0,hue==='ice'?1:0,...travel];
      let prev;
      nodes.forEach(({x,z,length,dir},i)=>{
        const a=nodes[i-1]?.dir||dir, b=dir||a;
        const k=.5*width/max(.33,1+a[0]*b[0]+a[1]*b[1]);
        const dx=k*(a[0]+b[0]), dz=k*(a[1]+b[1]);
        const pair=[[x-dx,y,z-dz,length,...info,-1],[x+dx,y,z+dz,length,...info,1]];
        if (prev) tracks.push(...prev[0],...prev[1],...pair[1],...prev[0],...pair[1],...pair[0]);
        prev=pair;
      });
    }
    const kit={box,cylinder,wire,layer,piece,uv};
    box(0,-.10,0,130,.2,130,{color:'#101929',metal:.34,rough:.59,finish:'pcb'},0,0);
    window.ChipBoard(kit);
    layer(0);
    window.ChipPackage(kit);

    // Contact-to-contact columns inside the exploded stack. Each starts at the
    // lower layer and ends at the next, so no column protrudes after closure.
    const levels=[.16,.35,.51];
    levels.forEach((y,l)=>{
      layer(l);
      for (let side=0;side<4;side++) for (let i=0;i<9;i++) {
        const a=(i-4)*.31, b=1.51-.03*l, sign=side<2?1:-1;
        const x=(side%2?a:b)*sign, z=(side%2?b:a)*sign;
        const phase=(.39*i+.71*side+.25*l)%1;
        box(x,y,z,.014,.001,.014,{color:(side+i)%3?'#ff9844':'#7feaff',finish:'bond',phase},0,0);
      }
    });
    return {solids,tracks};
  }

  // A custom cut-metal monogram. In the shader the red channel is the
  // engraving mask and the green channel carries the fine register marks.
  function artwork() {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=2048;
    const c=canvas.getContext('2d',{alpha:false});
    c.scale(2,2);
    // Blue records the depth of laser cuts. Mirror one quarter of the
    // machining pattern, keeping a clear field around the inlaid letters.
    function line(path,width,color) {
      c.strokeStyle=color;
      c.lineWidth=width;
      c.stroke(new Path2D(path));
    }
    for (const a of [-1,1]) for (const b of [-1,1]) {
      c.save();
      c.translate(a<0?1024:0,b<0?1024:0);
      c.scale(a,b);
      line('M120 33 H298 L317 52 H419 L428 61',6,'#0000d9');
      line('M120 38 H296 L315 57 H416',2,'#006200');
      line('M33 120 V303 L57 327 V434 L67 444',6,'#0000d9');
      line('M38 120 V301 L62 325 V431',2,'#006200');
      // Narrow milling passes flow into a row of small plated ends.
      for(let i=0;i<5;i++){
        const x=62+10*i,y=150+6*i;
        const tip=x+64, end=411-11*i;
        line('M'+x+' '+y+' V'+(276-i*3)+' l64 64 V'+end,3,'#00009e');
        c.fillStyle=i===0?'#00aa00':'#006100';
        c.fillRect(tip-2,end,4,8);
      }
      // Short angled grooves echo the angle of the monogram.
      for(let i=0;i<16;i++){
        const x=137+i*9;
        line('M'+x+' 67 l-9 18',4.5,i%5?'#0000c6':'#007a00');
      }
      line('M141 104 H283 L321 142 H392',3,'#00008d');
      line('M192 115 H275 L313 153 H362',2,'#00009f');
      c.fillStyle='#008c00';
      c.fillRect(391,139,10,6);
      c.fillRect(362,151,5,4);
      c.fillStyle='#0000e6';
      c.fillRect(77,372,14,88);
      c.fillStyle='#005f00';
      for(let i=0;i<7;i++) c.fillRect(79,376+12*i,10,4);
      c.restore();
    }
    c.fillStyle='#ff0000';
    const mark=new Path2D('M212 599 L367 307 H435 L590 599 H511 L480 537 H347 L380 471 H448 L400 375 L291 599 Z M516 307 H584 V405 L693 307 H790 L649 442 L800 599 H704 L597 490 L567 518 L516 421 Z');
    c.lineJoin='round';
    c.strokeStyle='#0000bd';
    c.lineWidth=9;
    c.stroke(mark);
    c.fill(mark);
    function lettering(text,x,y,size,tracking) {
      c.font='600 '+size+'px -apple-system, BlinkMacSystemFont, Arial, sans-serif';
      let total=c.measureText(text).width+(text.length-1)*tracking;
      let start=x-total*.5;
      for (const ch of text) {
        c.fillText(ch,start,y);
        start+=c.measureText(ch).width+tracking;
      }
    }
    lettering('ASRESH KURICHETI',509,689,34,10);
    c.fillStyle='#00ff00';
    c.beginPath();
    c.moveTo(53,54); c.lineTo(100,54); c.lineTo(53,101); c.closePath(); c.fill();
    for (const d of [-1,1]) {
      for (let i=-4;i<=4;i++) {
        c.fillRect(512+i*14-1,512+d*452,2,i%4===0?15:7);
      }
      c.fillRect(512+d*449,496,2,32);
      c.fillRect(512+d*449-9,511,20,2);
    }
    return canvas;
  }

  window.ChipMesh = function (gl) {
    const {solids,tracks}=geometry();
    function upload(data,sizes,offset,divisor) {
      const stride=sizes.reduce((a,b)=>a+b);
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
      let cursor=0;
      sizes.forEach((size,index)=>{
        const id=Array.isArray(offset)?offset[index]:offset+index;
        gl.enableVertexAttribArray(id);
        gl.vertexAttribPointer(id,size,gl.FLOAT,false,stride*4,cursor*4);
        gl.vertexAttribDivisor(id,divisor);
        cursor+=size;
      });
    }
    const groups=solids.map((arr,i)=>{
      const vao=gl.createVertexArray();
      gl.bindVertexArray(vao);
      const data=mesh(i);
      upload(data,[3,3],0,0);
      upload(new Float32Array(arr),[4,4,4,4,2,4,3,3,4],2,1);
      return {vao,vertices:data.length/6,instances:arr.length/32};
    });
    const wireVAO=gl.createVertexArray();
    gl.bindVertexArray(wireVAO);
    // Wires use the same piece attributes at locations 7–9 as the solids.
    upload(new Float32Array(tracks),[4,4,4,3,4,3,3,1],[0,1,2,3,7,8,9,10],0);
    const traceCount=tracks.length/26;
    gl.bindVertexArray(null);
    return {
      artwork,
      drawSolids() {
        for (const g of groups) {
          gl.bindVertexArray(g.vao);
          gl.drawArraysInstanced(gl.TRIANGLES,0,g.vertices,g.instances);
        }
      },
      drawTraces() {
        gl.bindVertexArray(wireVAO);
        gl.drawArrays(gl.TRIANGLES,0,traceCount);
      }
    };
  };
})();
