/* Shared GPU meshes for the opening sequence. Distances are in package
   coordinates, with the motherboard in XZ and the package opening along Y. */
(function () {
  'use strict';
  const { sin, cos, min, max, PI, hypot } = Math;
  const finishes = ['plain','brushed','die','logo','pcb','bond','print','inlay'];
  // One outline for the cutouts on the cap and the gold fitted into them.
  // Face indices triangulate the two concave silhouettes in the same order
  // as their machined perimeter (viewed from above).
  const letters=[
    {
      outline:[[212,599],[367,307],[435,307],[590,599],[511,599],[480,537],
        [347,537],[380,471],[448,471],[400,375],[291,599]],
      face:[10,0,1, 1,2,3, 3,4,5, 5,6,7, 3,5,7, 3,7,8, 1,3,8, 1,8,9, 10,1,9]
    },{
      outline:[[516,307],[584,307],[584,405],[693,307],[790,307],[649,442],
        [800,599],[704,599],[597,490],[567,518],[516,421]],
      face:[10,0,1, 10,1,2, 2,3,4, 2,4,5, 10,2,5, 10,5,6, 6,7,8, 10,6,8, 10,8,9]
    }
  ];

  // A face is a grid with separate boundaries for the center and the rounded
  // edge. The vertex shader offsets normals after scaling to preserve the radius.
  function mesh(shape) {
    // Share vertices across the repeated faces. Keeping the normals in
    // the key preserves the sharp seams between flat and bevelled edges.
    const data = [], elements=[], known=new Map();
    function grid(nx, ny, point) {
      let prev;
      for (let j=0; j<=ny; j++) {
        const row = [];
        for (let i=0; i<=nx; i++) {
          const v=point(i,j), key=v.join();
          if (!known.has(key)) {
            known.set(key,data.length/6);
            data.push(...v);
          }
          row.push(known.get(key));
          if (i && j) {
            const a=prev[i-1], b=prev[i], c=row[i], d=row[i-1];
            if (a!==b && b!==c) elements.push(a,b,c);
            if (a!==d && d!==c) elements.push(a,c,d);
          }
        }
        prev = row;
      }
    }
    if (shape === 3) {
      // Revolve one end of a double-ended contact. The other half mirrors
      // its socket, nickel ferrule and taper down to the conductor.
      const end=[[0,1],[.026,1],[.035,.87],[.038,.73],[.088,.73],
        [.091,.8],[.106,.8],[.119,.59],[.124,.33]];
      const profile=end.concat([...end].reverse().map(([h,r])=>[1-h,r]));
      grid(10,profile.length-1,(i,j)=>{
        const x=cos(i*PI/5), z=sin(i*PI/5);
        const [h,r]=profile[j];
        const slope=j===0||j===profile.length-1?0:
          (profile[j-1][1]-profile[j+1][1])*.034/(profile[j+1][0]-profile[j-1][0]);
        const l=hypot(1,slope);
        return [r*x,2*h-1,r*z,x/l,slope/l,z/l];
      });
    } else if (shape === 2) {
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
    return {data:new Float32Array(data),elements:new Uint16Array(elements)};
  }

  const rgb = color => {
    const hex = parseInt(color.slice(1),16);
    return [(hex>>16)/255,((hex>>8)&255)/255,(hex&255)/255];
  };

  function geometry() {
    const solids = [[],[],[],[]], tracks = [];
    const vertices=[], indices=[];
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
    // Swept wires and cut metal have variable profiles. Reuse the solid
    // shader's normal, finish, pivot and travel attributes for these meshes.
    function surface(m) {
      if (typeof m==='string') m={color:m};
      const style=[0,0,0,group,...rgb(m.color),m.metal??.77,m.rough??.26,m.glow??0,
        finishes.indexOf(m.finish||'plain'),m.phase??0,...travel];
      return (p,n)=>{
        const id=vertices.length/28;
        vertices.push(...p,...n,...style);
        return id;
      };
    }
    function quad(a,b,c,d) { indices.push(a,b,c,a,c,d); }
    const unit=v=>{const l=hypot(...v);return v.map(x=>x/l);};
    const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];
    function tube(points,radius,m) {
      const vertex=surface(m);
      let axis,prev;
      points.forEach((p,i)=>{
        const a=points[max(i-1,0)],b=points[min(i+1,points.length-1)];
        const dir=unit(b.map((x,k)=>x-a[k]));
        // Transport the frame along the curve to avoid twisting at its apex.
        if (!axis) axis=Math.abs(dir[1])<.9?[0,1,0]:[1,0,0];
        const binormal=unit(cross(dir,axis));
        axis=cross(binormal,dir);
        const ring=[];
        for(let j=0;j<8;j++) {
          const angle=j*PI/4;
          const n=axis.map((x,k)=>x*cos(angle)+binormal[k]*sin(angle));
          ring.push(vertex(p.map((x,k)=>x+n[k]*radius),n));
        }
        if(prev) for(let j=0;j<8;j++) {
          const k=(j+1)%8;
          quad(prev[j],prev[k],ring[k],ring[j]);
        }
        prev=ring;
      });
    }
    function inlay(y,width) {
      const unitSize=width/1024;
      const burnished={color:'#df9647',metal:.93,rough:.21,finish:'brushed'};
      const gilt={color:'#ffd18b',metal:.94,rough:.17,finish:'inlay'};
      const crown=surface(gilt);
      for(const {outline,face} of letters) {
        const sides=outline.map(([x,z],i)=>{
          const [xx,zz]=outline[(i+1)%outline.length];
          return unit([zz-z,0,x-xx]);
        });
        // Move each corner along the miter, so the chamfer stays the same
        // width even where the arms of the letters meet at acute angles.
        const miter=sides.map(([x,,z],i)=>{
          const [a,,b]=sides.at(i-1), d=1+x*a+z*b;
          return [(x+a)/d,(z+b)/d];
        });
        function rim(height,inset) {
          return outline.map(([x,z],i)=>[
            (x-512)*unitSize-inset*miter[i][0],y+height,
            (z-512)*unitSize-inset*miter[i][1]
          ]);
        }
        let prev=rim(0,.006);
        function cut(height,inset,slope,finish) {
          const ring=rim(height,inset), vertex=surface(finish);
          sides.forEach(([x,,z],i)=>{
            const j=(i+1)%ring.length,n=unit([x,slope,z]);
            quad(vertex(prev[i],n),vertex(prev[j],n),vertex(ring[j],n),vertex(ring[i],n));
          });
          prev=ring;
        }
        cut(.012,0,-.5,burnished);
        cut(.043,0,0,burnished);
        cut(.048,.003,.6,gilt);
        cut(.057,.015,1.333,gilt);
        cut(.058,.020,5,gilt);
        const cap=prev.map(p=>crown(p,[0,1,0]));
        for(const i of face) indices.push(cap[i]);
      }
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
    const kit={box,cylinder,wire,layer,piece,uv,tube,inlay};
    box(0,-.10,0,130,.2,130,{color:'#101929',metal:.34,rough:.59,finish:'pcb'},0,0);
    window.ChipBoard(kit);
    layer(0);
    window.ChipPackage(kit);
    window.ChipSocket(kit);

    // Contact-to-contact columns inside the exploded stack. Each starts at the
    // lower layer and ends at the next, so no column protrudes after closure.
    const levels=[[.112,.252],[.322,.354],[.478,.514]];
    levels.forEach(([bottom,top],l)=>{
      layer(l);
      for (let side=0;side<4;side++) for (let i=0;i<9;i++) {
        const a=(i-4)*.31, b=1.51-.03*l, sign=side<2?1:-1;
        const x=(side%2?a:b)*sign, z=(side%2?b:a)*sign;
        const phase=(.39*i+.71*side+.25*l)%1;
        const d=i%4===0?.073:.054;
        add(3,x,(bottom+top)/2,z,d,top-bottom,d,{color:(side+i)%3?'#ff9844':'#7feaff',
          metal:.85,rough:.21,finish:'bond',phase},0,0);
      }
    });
    return {solids,tracks,vertices,indices};
  }

  // A custom cut-metal monogram. In the shader the red channel is the
  // engraving mask and the green channel carries the fine register marks.
  function artwork(resolution=2048) {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=resolution;
    const c=canvas.getContext('2d',{alpha:false});
    c.scale(resolution/1024,resolution/1024);
    // Blue records the depth of laser cuts. Mirror one quarter of the
    // machining pattern, keeping a clear field around the inlaid letters.
    function line(path,width,color) {
      c.strokeStyle=color;
      c.lineWidth=width;
      c.stroke(new Path2D(path));
    }
    // The two shoulders of the lid have mirror-cut paths with a narrow
    // gold wall and a dark recessed floor. Leave the inlay and name clear.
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
      for(let i=0;i<9;i++) {
        const x=165+8*i, y=302-5*i, last=338+15*i;
        const cut='M'+x+' '+(374-i*9)+' V'+y+' l89 -89 H'+last;
        line(cut,3.5,'#0000ad');
        line(cut,1.25,i%3?'#002b23':'#00881f');
        c.beginPath();
        c.arc(last,y-89,2.6,0,2*PI);
        c.fillStyle=i%3?'#00523a':'#00c000';
        c.fill();
      }
      c.fillStyle='#008c00';
      c.fillRect(391,139,10,6);
      c.fillRect(362,151,5,4);
      c.fillStyle='#0000e6';
      c.fillRect(77,372,14,88);
      c.fillStyle='#005f00';
      for(let i=0;i<7;i++) c.fillRect(79,376+12*i,10,4);
      c.restore();
    }
    // Close-set, interleaved loops give the perimeter the fine engraved
    // texture of a machined dial. Mip filtering blends them at a distance.
    for (const d of [-1,1]) {
      for(let i=0;i<26;i++) {
        c.beginPath();
        for (let j=-168;j<=168;j++) {
          const a=j/168;
          const y=2*i+13*sin(a*7.5+i*.19)*cos(a*1.57);
          c.lineTo(512+j*1.57,512+d*(246+y+22*a*a));
        }
        c.strokeStyle=i%6?'#00009a':'#005b07';
        c.lineWidth=1.12;
        c.stroke();
      }
    }
    const mark=new Path2D();
    for (const {outline} of letters) {
      mark.moveTo(...outline[0]);
      for (const p of outline.slice(1)) mark.lineTo(...p);
      mark.closePath();
    }
    c.fillStyle='#0000fb';
    c.lineJoin='round';
    c.strokeStyle='#0000f8';
    c.lineWidth=11;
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
    c.fillStyle='#ff0000';
    lettering('ASRESH KURICHETI',509,689,34,10);
    c.fillStyle='#00bc00';
    lettering('A K   /   0 1',512,838,13,2);
    for(const sign of [-1,1]) {
      c.fillRect(512+sign*103-33,832,66,1.5);
      for(let i=0;i<19;i++) c.fillRect(512+sign*(90+i*7),108,2,i%6?7:13);
    }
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
    const {solids,tracks,vertices,indices}=geometry();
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
      const {data,elements}=mesh(i);
      upload(data,[3,3],0,0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,elements,gl.STATIC_DRAW);
      upload(new Float32Array(arr),[4,4,4,4,2,4,3,3,4],2,1);
      return {vao,count:elements.length,instances:arr.length/32};
    });
    const wireVAO=gl.createVertexArray();
    gl.bindVertexArray(wireVAO);
    // Wires use the same piece attributes at locations 7–9 as the solids.
    upload(new Float32Array(tracks),[4,4,4,3,4,3,3,1],[0,1,2,3,7,8,9,10],0);
    const traceCount=tracks.length/26;
    const profiles=gl.createVertexArray();
    gl.bindVertexArray(profiles);
    upload(new Float32Array(vertices),[3,3,4,4,4,4,3,3],[0,1,2,4,5,7,8,9],0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(indices),gl.STATIC_DRAW);
    const indexCount=indices.length;
    gl.bindVertexArray(null);
    return {
      artwork,
      drawSolids() {
        for (const g of groups) {
          gl.bindVertexArray(g.vao);
          gl.drawElementsInstanced(gl.TRIANGLES,g.count,gl.UNSIGNED_SHORT,0,g.instances);
        }
        if (indexCount) {
          gl.bindVertexArray(profiles);
          // Profile vertices are already in package coordinates.
          gl.vertexAttrib4f(3,1,1,1,0);
          gl.vertexAttrib2f(6,1,0);
          gl.vertexAttrib4f(10,1,1,0,0);
          gl.drawElements(gl.TRIANGLES,indexCount,gl.UNSIGNED_INT,0);
        }
      },
      drawTraces() {
        gl.bindVertexArray(wireVAO);
        gl.drawArrays(gl.TRIANGLES,0,traceCount);
      }
    };
  };
})();
