/* Project dioramas. Scene functions describe geometry in world units, +Y up.
   Use one GPU context for the entire gallery, even when all grids are open. */
(function () {
  'use strict';
  const scenes = window.ProjectScenes = Object.create(null);
  const guides = window.ProjectGuides = Object.create(null);
  const palettes = {
    rtl: ['#ff8639', '#48e8ff', '#403245'],
    aisystems: ['#30d8ff', '#ffb552', '#173b55'],
    verification: ['#42efbc', '#ffac55', '#15444d'],
    codesign: ['#ffc345', '#56daff', '#443343'],
    comparch: ['#bd91ff', '#5af0e1', '#342f59'],
    ai: ['#679cff', '#ff97bc', '#1c3458'],
  };
  const { sin, cos, PI, hypot, abs, min, max, sqrt } = Math;
  const loop = x => x - Math.floor(x);
  const wave = x => .5 - .5 * cos(x * PI * 2);
  const colors = new Map();
  function rgb(hex) {
    if (!colors.has(hex)) {
      const n = parseInt(hex.slice(1), 16);
      colors.set(hex, [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]);
    }
    return colors.get(hex);
  }

  const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
  const cross = (a,b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  function unit(a) {
    const len = hypot(...a) || 1;
    return a.map(x => x / len);
  }
  const X = [1,0,0], Y = [0,1,0], Z = [0,0,1];
  const BLOCK = 0, BALL = 1, DRUM = 2, RING = 3;

  function studio(section) {
    const [a, b, sky] = palettes[section] || palettes.rtl;
    const c = { a, b, sky, ink: '#10182b', dark: '#31435d', mid: '#8fa6bf', light: '#f3eee3',
      gold: '#ffc372', hot: '#ff5448', ice: '#a0f2ff', white: '#ffffff' };
    const parts = [];
    function add(type, pos, dim, color, glow, u = X, v = Y, w = Z) {
      parts.push({type, pos, dim, color: rgb(color), glow, u, v, w});
    }
    function box(x,y,z,width,height,depth,color,glow=0,yaw=0) {
      const u = yaw ? [cos(yaw),0,-sin(yaw)] : X;
      const w = yaw ? [sin(yaw),0,cos(yaw)] : Z;
      add(BLOCK,[x,y,z],[width/2,height/2,depth/2],color,glow,u,Y,w);
    }
    function ball(x,y,z,r,color,glow=0) {
      add(BALL,[x,y,z],[r,r,r],color,glow);
    }
    function cylinder(x,y,z,r,h,color,glow=0) {
      add(DRUM,[x,y,z],[r,h/2,r],color,glow);
    }
    function ring(x,y,z,r,tube,color,glow=0,tilt=0,yaw=0) {
      const u = [cos(yaw),0,-sin(yaw)];
      const v = [sin(yaw)*sin(tilt),cos(tilt),cos(yaw)*sin(tilt)];
      add(RING,[x,y,z],[r,tube,r],color,glow,u,v,cross(u,v));
    }
    function rod(a,b,r,color,glow=0) {
      const delta = b.map((x,i) => x - a[i]);
      const length = hypot(...delta);
      if (length < .0001) return;
      const v = delta.map(x => x / length);
      const u = unit(cross(v, abs(v[2]) > .95 ? X : Z));
      add(DRUM, a.map((x,i) => x + delta[i]*.5), [r,length/2,r],color,glow,u,v,cross(u,v));
    }
    function path(points,r,color,glow=0) {
      for (let i=1; i<points.length; i++) {
        rod(points[i-1],points[i],r,color,glow);
        if (i > 1) ball(...points[i-1],r,color,glow);
      }
    }
    function packet(points,phase,r,color) {
      const lengths = [];
      let distance = 0;
      for (let i=1; i<points.length; i++) {
        const a=points[i-1], b=points[i];
        const d=hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
        lengths.push(d);
        distance += d;
      }
      let travel = loop(phase)*distance;
      for (let i=0; i<lengths.length; i++) {
        if (travel < lengths[i]) {
          const f=travel/lengths[i];
          ball(...points[i].map((x,j)=>x+(points[i+1][j]-x)*f),r,color,1);
          return;
        }
        travel -= lengths[i];
      }
    }
    function chip(x,y,z,w,h,d,color,glow=0) {
      box(x,y-h*.1,z,w,h*.8,d,c.dark);
      box(x,y+h*.28,z,w*.94,h*.12,d*.94,c.mid);
      box(x,y+h*.41,z,w*.86,h*.18,d*.86,color,glow);
      box(x-w*.13,y+h*.51,z+d*.23,w*.39,.012,d*.065,c.white,.4);
    }
    function pad(x,y,z,w,d,color) {
      box(x,y-.134,z,w,.132,d,c.dark);
      box(x,y-.066,z,w*.998,.04,d*.998,color,.27);
      box(x,y-.025,z,w*.986,.054,d*.978,c.ink);
    }
    return { c, parts, loop, wave, box, ball, cylinder, ring, rod, path, packet, chip, pad };
  }

  // Automatically synced additions get a working, animated datapath before their
  // own hand-authored scene is added to the catalog.
  function datapath({box,chip,packet,path,c,t,seed}) {
    const lanes = 2 + seed%3;
    for (let i=0; i<lanes; i++) {
      const z = (i-(lanes-1)/2)*.86;
      const h = .48 + .38*wave(.38*t-i*.13);
      const route = [[-2.1,h,z],[-1,h,z],[-.35,1,0],[.35,1,0],[1,.6,z],[2.1,.6,z]];
      path(route,.042,c.mid);
      packet(route,.38*t-i*.13,.13,c.b);
      chip(-2,h,z,.86,.53,.68,c.a,.24);
      chip(2,.6,z,.86,.53,.68,c.b,.24);
    }
    for (let i=0; i<4; i++) box(0,.38+i*.36,0,1.2,.24,1.6,i%2?c.a:c.dark,.18,t*.28+i*.15);
  }

  // Project each solid's exact support onto the camera axes. This keeps even
  // tall, moving parts inside the frame without shrinking every model to a cube.
  function extent(part,axis) {
    const [x,y,z] = part.dim;
    if (part.type === BALL) return x;
    const v = abs(dot(axis,part.v));
    if (part.type === BLOCK) return abs(dot(axis,part.u))*x + v*y + abs(dot(axis,part.w))*z;
    return x*sqrt(max(0,1-v*v)) + (part.type === RING ? y : v*y);
  }
  function view(s,aspect) {
    const phase = s.seed%61;
    const yaw = s.orbit + .28 + (s.p-.5)*1.21 + .18*sin(.56*s.time+phase) + .08*sin(phase);
    const pitch = .66 + .11*cos(s.p*PI*2+.7) + .055*sin(s.time*.83+phase);
    const right = [cos(yaw),0,-sin(yaw)];
    const eye = [sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)];
    const up = cross(eye,right);
    let left=Infinity, bottom=Infinity, top=-Infinity, end=-Infinity;
    for (const part of s.parts) {
      const x=dot(part.pos,right), y=dot(part.pos,up);
      const w=extent(part,right), h=extent(part,up);
      left=min(left,x-w); end=max(end,x+w);
      bottom=min(bottom,y-h); top=max(top,y+h);
    }
    const size = max((end-left)/aspect,top-bottom,2.6);
    // Damp the effect of individual moving parts on the camera.
    const target = [(left+end)/2, (top+bottom)/2, size];
    const frame = s.frame || target;
    for (let i=0; i<3; i++) frame[i] += (target[i]-frame[i])*.09;
    s.frame = frame;
    const fit = max(frame[2]/.85, 2*max((frame[0]-left)/aspect, (end-frame[0])/aspect,
      top-frame[1], frame[1]-bottom)/.93);
    // Leave headroom for the callout without letting a connection run off-screen.
    const height = s.guide ? fit * (s.fullscreen ? 1.29 : s.uhd ? 1.15 : 1.075) : fit;
    const headroom = s.guide && !s.fullscreen ? height * (s.uhd ? .056 : .035) : 0;
    return {right,up,eye,x:frame[0],y:frame[1]+headroom,height,aspect};
  }

  // Reusable parametric meshes. The vertex shader applies the per-instance
  // dimensions before rounding the edges, so the bevel stays the same width.
  function mesh(type,detail) {
    const data = [];
    function surface(cols,rows,fn) {
      let previous;
      for (let j=0;j<=rows;j++) {
        const row = [];
        for (let i=0;i<=cols;i++) {
          row.push(fn(i,j));
          if (i && j) data.push(...previous[i-1], ...previous[i], ...row[i],
            ...previous[i-1], ...row[i], ...row[i-1]);
        }
        previous=row;
      }
    }
    if (type === BLOCK) {
      for (let axis=0;axis<3;axis++) {
        for (const side of [-1,1]) {
          surface(3,3,(i,j) => {
            const p=[side, i<2?-1:1, j<2?-1:1];
            const n=[side, [-1,0,0,1][i], [-1,0,0,1][j]];
            return [...p.slice(axis),...p.slice(0,axis),...unit([...n.slice(axis),...n.slice(0,axis)])];
          });
        }
      }
    } else if (type === DRUM) {
      const slices=detail?80:24;
      surface(slices,5,(i,j) => {
        const x=cos(i*2*PI/slices), z=sin(i*2*PI/slices);
        const r=j===0||j===5?0:1, side=j<3?-1:1;
        return [r*x,side,r*z,...(j===2||j===3?[x,0,z]:[0,side,0])];
      });
    } else {
      const segments = type===RING ? (detail?128:64) : (detail?48:20);
      const rows=detail?24:10;
      surface(segments,rows,(i,j) => {
        const a=i*PI*2/segments, b=type===RING?j*PI*2/rows:(j/rows-.5)*PI;
        const n=[cos(a)*cos(b),sin(b),sin(a)*cos(b)];
        return [...(type===RING?[cos(a),0,sin(a)]:n),...n];
      });
    }
    return new Float32Array(data);
  }

  const vertex = `#version 300 es
    layout(location=0) in vec3 point;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec3 origin;
    layout(location=3) in vec3 dim;
    layout(location=4) in mat3 basis;
    layout(location=7) in vec4 paint;
    uniform int shape;
    uniform mat3 camera;
    uniform vec4 frame;
    out vec3 world;
    out vec3 N;
    out vec4 material;
    out vec3 localColor;
    void main() {
      vec3 local = point*dim;
      if (shape == 3) {
        local = point*dim.x + normal*dim.y;
      } else if (shape != 1) {
        float bevel = min(.072, min(dim.x,min(dim.y,dim.z))*.36);
        local += (normal-point)*bevel;
      }
      world = basis*local+origin;
      N = basis*normal;
      material = paint;
      localColor = vec3(local.x,local.z,local.y);
      vec3 p = camera*world;
      gl_Position = vec4((p.xy-frame.xy)*frame.zw, -p.z*.055, 1.);
    }`;

  const fragment = `#version 300 es
    precision highp float;
    precision highp sampler2DShadow;
    uniform sampler2DShadow shadows;
    uniform mat3 sun;
    uniform vec3 sky;
    uniform vec3 eye;
    uniform vec4 focus;
    uniform vec3 accent;
    uniform float shadowScale;
    in vec3 world;
    in vec3 N;
    in vec4 material;
    in vec3 localColor;
    out vec4 pixel;

    float visibility(vec3 n) {
      vec3 uv = sun*(world+n*.016);
      uv = vec3(uv.xy*.125,-uv.z*.0275)+.5;
      if (max(abs(uv.x-.5),abs(uv.y-.5))>.49) return 1.;
      uv.xy *= shadowScale;
      uv.z -= .00035;
      float sum=0.;
      for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) {
        sum += texture(shadows,uv+vec3(float(i),float(j),0.)*.00085);
      }
      return sum/9.;
    }
    void main() {
      vec3 n = normalize(N);
      float sunlit = visibility(n);
      float emission = material.a;
      vec3 delta = world-focus.xyz;
      float beam = focus.w * exp(-1.12*dot(delta,delta));
      if (emission < 0.) {
        vec2 st=world.xz;
        float radius=dot(st,st);
        vec2 edge=abs(fract(st*1.55-.5)-.5) / max(fwidth(st*1.55),vec2(.001));
        float grid=1.-min(1.,min(edge.x,edge.y));
        float dotGrid=1.-smoothstep(.3,1.6,length(edge));
        vec3 base=mix(vec3(.028,.049,.094),sky,.91*exp(-radius*.079));
        base+=(.024*grid+.075*dotGrid)*exp(-radius*.04);
        base*=mix(.56,1.,sunlit);
        base+=accent*.116*focus.w*exp(-dot(delta.xz,delta.xz)*.83);
        // Backlight on the ground plane.
        base+=vec3(.05,.10,.16)*exp(-.19*dot(st+vec2(.3,2.),st+vec2(.3,2.)));
        base*=1.-.32*exp(-dot(st*vec2(.42,.72),st*vec2(.42,.72)));
        pixel=vec4(base,1.);
        return;
      }
      vec3 l = normalize(vec3(-3.,6.,3.));
      vec3 bounce = normalize(vec3(2.,2.,-4.));
      float diffuse = max(0.,dot(l,n))*sunlit;
      float fill = max(0.,dot(bounce,n));
      vec3 r = reflect(-eye,n);
      float gloss = pow(max(dot(r,l),0.),28.)*sunlit;
      float strip = smoothstep(.86,.985,dot(r,bounce));
      float edge = pow(1.-max(dot(eye,n),0.),3.);
      vec3 albedo = material.rgb;
      // Broad key light and narrow studio reflections along the chamfers.
      vec3 tint = mix(vec3(.75,.87,1.),albedo,.45);
      float softbox = smoothstep(.4,.82,r.y) * (1.0-smoothstep(.88,.93,r.y));
      float edgeLight = smoothstep(.97,.996,dot(r,normalize(vec3(-1.,1.,-1.))));
      float falloff = .95 + .10*cos(world.y*1.2 + world.x*.88) + .09*localColor.x;
      vec3 base = albedo*(.42+.18*n.y+.40*diffuse+.24*fill)*falloff;
      base *= (.81+.19*sunlit) * (.77+.23*smoothstep(.0,.78,world.y));
      base += tint*(.58*gloss+.32*strip+.38*edge+.105*softbox+.50*edgeLight);
      base += vec3(.046,.108,.19)*max(0.,-n.x);
      base += vec3(.065,.034,.022)*max(0.,n.z);
      vec3 glow = albedo*(1.07+.17*n.y)+vec3(.024)+pow(albedo,vec3(4.))*.16;
      base = mix(base,glow,emission*.82);
      base += vec3(.24)*pow(max(dot(r,l),0.),8.)*emission;
      // A moving practical light picks out the part currently being explained.
      base *= 1.-.10*focus.w+.24*beam;
      base += (.14+.24*edge)*beam*accent;
      float rim = smoothstep(.42,.68,r.z)*(1.-smoothstep(.68,.74,r.z));
      base += (.015+.12*edge)*rim*vec3(.89,.96,1.);
      base += vec3(.052,.086,.13)*pow(1.-max(0.,dot(eye,n)),2.);
      // Soft roll-off into white instead of clipping illuminated faces.
      base = min(base,vec3(.78)) + .22*(1.-exp(-max(base-.78,vec3(0.))*5.4));
      pixel = vec4(base,1.);
    }`;

  // Depth-tested halos keep the traveling signal legible at card size.
  const haloVertex = `#version 300 es
    layout(location=2) in vec3 origin;
    layout(location=3) in vec3 dim;
    layout(location=7) in vec4 paint;
    uniform mat3 camera;
    uniform vec4 frame;
    out vec2 uv;
    out vec3 color;
    void main(){
      uv = vec2(float(gl_VertexID%2),float(gl_VertexID/2))*2.-1.;
      color = paint.rgb * smoothstep(.32,.98,paint.a);
      vec3 p = camera*origin;
      vec2 pos = p.xy-frame.xy+uv*dim.x*3.3;
      gl_Position = vec4(pos*frame.zw, -(p.z+dim.x*1.05)*.055, 1.);
    }`;
  const haloFragment = `#version 300 es
    precision highp float;
    in vec2 uv;
    in vec3 color;
    out vec4 pixel;
    void main() {
      float d = dot(uv,uv);
      float falloff = .22*exp(-4.7*d)+.48*exp(-16.*d);
      pixel = vec4(color*falloff,0.);
    }`;

  function gpu() {
    const surface = document.createElement('canvas');
    const gl = surface.getContext('webgl2', {alpha:false,antialias:true,powerPreference:'low-power'});
    if (!gl) return null;

    function program(vs, fs) {
      const p=gl.createProgram();
      for (const [type,source] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]) {
        const shader=gl.createShader(type);
        gl.shaderSource(shader,source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(p,shader);
        gl.deleteShader(shader);
      }
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
      const u={};
      for (const name of ['camera','frame','shape','eye','sky','sun','focus','accent','shadowScale']) u[name]=gl.getUniformLocation(p,name);
      return {p,u};
    }

    const lit=program(vertex,fragment);
    const halo=program(haloVertex,haloFragment);
    const depth=program(vertex,'#version 300 es\n void main() {}');
    const buffer = gl.createBuffer();
    const stride=19;
    let instances = new Float32Array(256*stride);
    function attribute(index,count,step,offset,divisor) {
      gl.enableVertexAttribArray(index);
      gl.vertexAttribPointer(index,count,gl.FLOAT,false,step*4,offset*4);
      gl.vertexAttribDivisor(index,divisor);
    }
    const makeMeshes = detail => [BLOCK,BALL,DRUM,RING].map(type=>{
      const data = mesh(type,detail);
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);
      attribute(0,3,6,0,0);
      attribute(1,3,6,3,0);
      return {vao,count:data.length/6};
    });

    const previewMeshes = makeMeshes(false);
    let detailMeshes;
    // Directional shadow pass, shared by all miniatures.
    const light=unit([-3,6,3]);
    const lightX=unit(cross(Y,light));
    function matrix(right,up,eye) {
      return [right[0],up[0],eye[0],right[1],up[1],eye[1],right[2],up[2],eye[2]];
    }
    const sun=matrix(lightX,cross(light,lightX),light);
    const map=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,map);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,1536,1536);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    const shadowTarget=gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,shadowTarget);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,map,0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) return null;
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.SCISSOR_TEST);
    gl.clearColor(.033,.05,.098,1);

    return function draw(ctx,s,view) {
      if (gl.isContextLost()) return false;
      const {width,height}=ctx.canvas;
      // Release the UHD backing store on return to the gallery.
      if (surface.width===3840 && !s.uhd) {
        surface.width=width;
        surface.height=height;
      }
      if (s.uhd && !detailMeshes) detailMeshes = makeMeshes(true);
      const meshes = s.uhd ? detailMeshes : previewMeshes;
      const shadowSize = s.uhd ? 1536 : 512;
      if (surface.width<width) surface.width=width;
      if (surface.height<height) surface.height=height;
      if (gl.drawingBufferWidth<width || gl.drawingBufferHeight<height) return false;
      if ((s.parts.length+1)*stride>instances.length) instances=new Float32Array((s.parts.length+1)*2*stride);
      s.box(0,-.18,0,46,.10,46,s.c.ink,-1);
      let offset=0;
      for (let shape=0;shape<meshes.length;shape++) {
        const m=meshes[shape];
        gl.bindVertexArray(m.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
        for (let i=0;i<6;i++) attribute(2+i,i===5?4:3,stride,offset+3*i,1);
        m.total=0;
        for (const part of s.parts) if (part.type===shape) {
          instances.set(part.pos,offset);
          instances.set(part.dim,offset+3);
          instances.set(part.u,offset+6);
          instances.set(part.v,offset+9);
          instances.set(part.w,offset+12);
          instances.set(part.color,offset+15);
          instances[offset+18]=part.glow;
          offset+=stride;
          m.total++;
        }
      }
      gl.bufferData(gl.ARRAY_BUFFER,instances,gl.STREAM_DRAW,0,offset);
      function render(pass,target,w,h,cam,frame) {
        gl.bindFramebuffer(gl.FRAMEBUFFER,target);
        gl.viewport(0,0,w,h);
        gl.scissor(0,0,w,h);
        gl.clear(gl.DEPTH_BUFFER_BIT | (target ? 0 : gl.COLOR_BUFFER_BIT));
        gl.useProgram(pass.p);
        gl.uniformMatrix3fv(pass.u.camera,false,cam);
        gl.uniform4fv(pass.u.frame,frame);
        if (pass===lit) {
          gl.uniform3fv(lit.u.eye,view.eye);
          gl.uniform3fv(lit.u.sky,rgb(s.c.sky));
          gl.uniform4fv(lit.u.focus,s.focus);
          gl.uniform3fv(lit.u.accent,rgb(s.c.a));
          gl.uniform1f(lit.u.shadowScale,shadowSize/1536);
          gl.uniformMatrix3fv(lit.u.sun,false,sun);
        }
        for (let i=0;i<meshes.length;i++) {
          const m=meshes[i];
          const total=m.total-(target && i===BLOCK ? 1 : 0);
          if (!total) continue;
          gl.bindVertexArray(m.vao);
          gl.uniform1i(pass.u.shape,i);
          gl.drawArraysInstanced(gl.TRIANGLES,0,m.count,total);
        }
      }
      render(depth,shadowTarget,shadowSize,shadowSize,sun,[0,0,.25,.25]);
      const cam = matrix(view.right,view.up,view.eye);
      const frame = [view.x,view.y,2/(view.height*view.aspect),2/view.height];
      render(lit,null,width,height,cam,frame);
      if (meshes[BALL].total) {
        gl.useProgram(halo.p);
        gl.bindVertexArray(meshes[BALL].vao);
        gl.uniformMatrix3fv(halo.u.camera,false,cam);
        gl.uniform4fv(halo.u.frame,frame);
        gl.depthMask(false);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE,gl.ONE);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,meshes[BALL].total);
        gl.disable(gl.BLEND);
        gl.depthMask(true);
      }
      ctx.drawImage(surface,0,surface.height-height,width,height,0,0,width,height);
      return true;
    };
  }

  // Canvas fallback for devices with WebGL disabled. Project the same moving
  // solids with a painter's pass and split the tori into short segments.
  function software(ctx,s,v) {
    const {width,height}=ctx.canvas;
    const scale=height/v.height;
    const bg=ctx.createRadialGradient(width/2,height/2,0,width/2,height/2,width*.68);
    bg.addColorStop(0,s.c.sky);
    bg.addColorStop(1,'#091021');
    ctx.fillStyle=bg;
    ctx.fillRect(0,0,width,height);
    const queue=[];
    const project = point => [(dot(point,v.right)-v.x)*scale+width/2,
      height/2-(dot(point,v.up)-v.y)*scale, dot(point,v.eye)];
    const tone = (part,light) => 'rgb('+part.color.map(x=>
      Math.round(255*min(1,x*(light+part.glow*.51)+part.glow*.075))).join(',')+')';
    function line(part,a,b,r) {
      queue.push({z:(a[2]+b[2])/2,draw() {
        ctx.lineCap='round';
        ctx.beginPath();
        ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]);
        ctx.strokeStyle=tone(part,.68);
        ctx.lineWidth=r*2;
        ctx.stroke();
        ctx.strokeStyle=tone(part,1.09);
        ctx.lineWidth=r*1.41;
        ctx.stroke();
      }});
    }
    for (const part of s.parts) {
      const {pos,dim,u,v:axis,w,type}=part;
      const o=project(pos), r=scale*dim[0];
      const point=(x,y,z)=>project(pos.map((a,i)=>a+u[i]*x+axis[i]*y+w[i]*z));
      if (type===BALL) {
        queue.push({z:o[2]+dim[0]*.55,draw() {
          const fill=ctx.createRadialGradient(o[0]-r*.32,o[1]-r*.38,0,o[0],o[1],r);
          fill.addColorStop(0,'white'); fill.addColorStop(.3,tone(part,1.2));
          fill.addColorStop(1,tone(part,.58));
          ctx.fillStyle=fill;
          ctx.beginPath(); ctx.arc(o[0],o[1],r,0,PI*2); ctx.fill();
        }});
      } else if (type===RING) {
        let prev=point(dim[0],0,0);
        for (let j=1;j<=32;j++) {
          const next=point(dim[0]*cos(j*PI/16),0,dim[0]*sin(j*PI/16));
          line(part,prev,next,dim[1]*scale);
          prev=next;
        }
      } else if (type===DRUM && dim[1]>dim[0]) {
        line(part,point(0,-dim[1],0),point(0,dim[1],0),r);
      } else {
        const edges=type===DRUM ? 20 : 4;
        const top=[], low=[];
        for (let i=0;i<edges;i++) {
          const angle=i*PI*2/edges;
          const x=dim[0]*(edges===4?(i<2?-1:1):cos(angle));
          const z=dim[2]*(edges===4?(i===0||i===3?-1:1):sin(angle));
          top.push(point(x,dim[1],z));
          low.push(point(x,-dim[1],z));
        }
        function polygon(points,light) {
          queue.push({z:points.reduce((sum,p)=>sum+p[2],0)/points.length,draw() {
            ctx.fillStyle=tone(part,light);
            ctx.beginPath();
            points.forEach(p=>ctx.lineTo(p[0],p[1]));
            ctx.closePath(); ctx.fill();
            ctx.strokeStyle='rgba(208,235,255,.23)'; ctx.lineWidth=.7; ctx.stroke();
          }});
        }
        for (let j=0;j<edges;j++) {
          const k=(j+1)%edges;
          polygon([top[j],top[k],low[k],low[j]],.68+.15*cos(j*2*PI/edges));
        }
        polygon(dot(axis,v.eye)>0?top:low,1.08);
      }
    }
    queue.sort((a,b)=>a.z-b.z);
    for (const item of queue) item.draw();
  }

  let render;
  function create({section,title,seed,featured,uhd=false,guideBar}) {
    const canvas=document.createElement('canvas');
    canvas.className='portfolio-model';
    canvas.setAttribute('aria-hidden','true');
    const ctx=canvas.getContext('2d',{alpha:false});
    if (!ctx) return null;
    if (render===undefined) {
      try { render=gpu(); } catch (error) { console.warn('Using software project renderer',error); render=null; }
    }
    const s=studio(section);
    s.seed=seed;
    s.uhd=uhd;
    if (guideBar) guideBar.setAccent(s.c.a);
    s.guide=guides[section+':'+title];
    const stepTime = uhd ? 4 : 2.65;
    let start, entry;
    const scene=scenes[section+':'+title] || datapath;
    function draw(progress,seconds,width,height,orbit=0,fullscreen=false) {
      if (!width || !height) return;
      // Every expanded model renders at a native 16:9 UHD resolution. Cards
      // supersample at their own aspect ratio to keep scrolling lightweight.
      const density = min(max(1.65,window.devicePixelRatio||1),2.5,
        sqrt((featured?2200000:700000)/(width*height)));
      const w=uhd?3840:Math.round(width*density), h=uhd?2160:Math.round(height*density);
      if (canvas.width!==w || canvas.height!==h) {
        canvas.width=w; canvas.height=h;
        s.frame=null;
      }
      s.parts.length=0;
      s.p=progress;
      s.fullscreen=fullscreen;
      s.orbit=orbit;
      s.time=seconds;
      s.t=seconds+(progress-.5)*4.8+(seed%73)*.047;
      if (start === undefined) { start=seconds; entry=progress; }
      s.beat = min(2.999999, loop(((seconds-start)/stepTime+(progress-entry)*1.42)/3)*3);
      const beat = Math.floor(s.beat);
      const pulse = loop(s.beat);
      s.focus = s.guide ? [...s.guide[beat].slice(1,4), .65+.35*wave(pulse)] : [0,0,0,0];
      scene(s);
      const camera=view(s,w/h);
      if (!render || !render(ctx,s,camera)) software(ctx,s,camera);
      if (s.guide && window.SceneGuide) {
        const x = .5+(dot(s.focus,camera.right)-camera.x)/(camera.height*camera.aspect);
        const y = .5-(dot(s.focus,camera.up)-camera.y)/camera.height;
        if (guideBar) guideBar.update(beat,pulse);
        window.SceneGuide.marker(ctx,s.guide[beat][0],beat,x,y,width,s.c.a,pulse,uhd,fullscreen);
      }
    }
    function seek(index,seconds) {
      start = seconds - (index + .015)*stepTime;
      entry = .5;
    }
    return {element:canvas,draw,seek};
  }
  window.PortfolioModels={create};
})();
