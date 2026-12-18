/* Cinematic processor cutaway. A single scroll position drives both the
   assembly and the camera, so reversing the scroll retraces the same path. */
(function () {
  'use strict';
  const {sin,cos,min,max,abs,exp}=Math;
  const unit=v=>v.map(x=>x/Math.hypot(...v));
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const mix=(a,b,t)=>a+(b-a)*t;
  const clamp=x=>min(1,max(0,x));
  function ease(a,b,x) {
    const f=clamp((x-a)/(b-a));
    return f*f*(3-2*f);
  }
  function basis(right,up,back) {
    return [right[0],up[0],back[0],right[1],up[1],back[1],right[2],up[2],back[2]];
  }

  // The first and last poses belong to the full processor. Between them
  // each assembly has its own viewing angle and time to separate and turn.
  const chapters=[
    {at:.228, title:'Heat spreader', line:'Copper spreads heat from the die across the lid.',
      yaw:-.37, pitch:.59, span:7.02, width:8.42, sign:1},
    {at:.388, title:'Silicon die', line:'An on-chip network links the compute blocks and memory banks.',
      yaw:.21, pitch:1.08, span:6.78, width:7.53, sign:-1},
    {at:.548, title:'Interposer', line:'Fine copper paths carry signals between chiplets.',
      yaw:-.28, pitch:.72, span:6.45, width:8.16, sign:1},
    {at:.708, title:'Substrate', line:'Traces fan out from the chip to the larger contacts on the board.',
      yaw:.34, pitch:.50, span:6.36, width:8.23, sign:-1}
  ];
  const sweep=(at,p)=>ease(at-.054,at+.004,p);
  const titles=['Scroll to explore','Inside the processor',...chapters.map(s=>s.title),'Reassembly','System online'];
  function shot(p,time,aspect,pointer,mobile) {
    const ramp=(a,b)=>ease(a,b,p);
    const start=ramp(.003,.055);
    const stack=ramp(.026,.117)*(1-ramp(.899,.947));
    const reveal=ramp(.94,1);
    const inspection=ramp(.168,.238)*(1-ramp(.818,.883));
    const depth=ease(.89,1.58,aspect);
    const side=aspect>=1.28;
    const lift=[0], opening=[0,0,0,0,0], placement=[0,0,0,0];
    const levels=[0,.275,.42,.606,.813];
    // Clear the carrier before the first pins lift. On the return trip,
    // the opposing levers turn back as the cap comes to rest.
    opening[0]=ramp(.001,.044)*(1-ramp(.931,.961));
    let cursor=4;
    // Ease from a low pass over the pins into a three-quarter view. On
    // re-entry approach the socket from the other side in one continuous arc.
    const dolly=exp(-time*1.18)*(1-start);
    const returning=ramp(.788,.884);
    let yaw=mix(-.44+.62*dolly,-.88,start)+.47*ramp(.066,.166);
    yaw=mix(yaw,.62-.81*ramp(.882,.967)-.23*reveal,returning);
    let pitch=mix(.745-.31*dolly+.177*start,.293,stack)-.19*reveal;
    let span=mix(6.28-.92*start+.25*dolly,8.85,stack);
    let width=mix(6.32-.18*start,7.81,stack);
    let distance=mix(11.8,16.6,stack);
    let panX=mobile?0:-.064*stack*depth;
    let panY=mix(.038,.046,stack);

    // Follow the selected layer with a small continuous orbit. Neighboring
    // layers enter from below and clear the frame above along the camera's up
    // axis, keeping a direct sightline even during the near-overhead die shot.
    let azimuth=0,angle=0,height=0,extent=0,spin=0;
    chapters.forEach((scene,index)=>{
      const k=4-index, age=p-scene.at;
      const enter=index?sweep(scene.at,p):1;
      if (index) cursor-=enter;
      const orbit=ease(-.042,.145,age);
      const turn=scene.sign*(orbit-.59);
      const open=clamp((age-(k===3?.018:-.003))/(k===3?.065:.082));
      opening[k]=open*(1-ramp(scene.at+.119,scene.at+.17));
      azimuth=mix(azimuth,scene.yaw+.54*turn,enter);
      angle=mix(angle,scene.pitch+.33*(.58-orbit),enter);
      height=mix(height,scene.span-(1-open)*1.28,enter);
      extent=mix(extent,scene.width-(1-open)*1.82,enter);
      spin=mix(spin,-.56*turn,enter);
    });
    // Dive toward the die before the chiplets part. The tilt and the
    // focal length follow scroll, so the same details return on rewind.
    const macro=ramp(.377,.411)*(1-ramp(.411,.459));
    yaw=mix(yaw,azimuth,inspection)+.047*sin(time*.57)+pointer[0]*.105;
    pitch=mix(pitch,angle,inspection)+.023*sin(time*.72)+pointer[1]*.061-.21*macro;
    const back=[sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)];
    const right=[cos(yaw),0,-sin(yaw)];
    const up=cross(back,right);
    const stageY=6.9+.58*(cursor-1);
    for (let k=1;k<=4;k++) {
      const explode=ramp(.068-.011*k,.147-.006*k);
      const close=ramp(.88+.005*k,.925+.005*k);
      const base=[0,.99,2.05,3.23,4.75][k]*explode*(1-close);
      const delta=k-cursor;
      // A tall display shows more above and below the subject. Extend the
      // rails at their ends so the parked layer clears the text in portrait.
      const clearance=side?0:max(1,4.6/aspect-2.2);
      const parked=.75*max(0,abs(delta)-1.15);
      const offset=min(7.2,max(-7.2,delta*5.24))+
        Math.sign(delta)*(clearance*ease(.56,1,abs(delta))+parked);
      const hover=.039*sin(time*1.34+k)*opening[k];
      lift[k]=mix(base,stageY-levels[k]+offset*up[1]+hover,inspection);
      placement.push(inspection*offset*up[0],lift[k],inspection*offset*up[2],
        inspection*(spin+delta*.068+.082*sin(time*.79+k*.37)));
    }
    const center=[0,mix(.53+2.65*stack,stageY,inspection),0];
    // On tall screens the long exit path of a lower layer can meet the
    // socket. Raise the whole assembly together with its optical center,
    // preserving the framing and keeping the substrate above the board.
    if (inspection && lift[1]<.99) {
      const gap=.99-lift[1];
      const rise=gap<.48 ? gap*gap/.96 : gap-.24;
      center[1]+=rise;
      for(let k=1;k<=4;k++) {
        lift[k]+=rise;
        placement[4*k+1]+=rise;
      }
    }
    distance=mix(distance,12.4,inspection)-3.9*macro;
    span=mix(span,height*(side?1.06:1.52),inspection);
    width=mix(width,extent*(side?1.57:1.05),inspection);
    panX=mix(panX,side?.155+.14*macro:0,inspection);
    panY=mix(panY,side?.023:-.085,inspection);
    // Hold the wide framing until the top plate clears the die on return.
    span+=.67*ramp(.88,.915)*(1-ramp(.915,.952));
    span=mix(span,mobile?11.85:mix(12.6,8.28,depth),reveal);
    span=max(span,mix(width,mobile?7.48:12.85,reveal)/aspect)*(1.-.35*macro);
    panX=mix(panX,mobile?0:mix(.245,.213,depth),reveal);
    panY=mix(panY,mobile?.247:.013,reveal);
    const eye=back.map((v,i)=>v*distance+center[i]);
    const camera=basis(right,up,back);
    const sensor=aspect>=1?16/9:9/16;
    const viewport=[min(1,aspect/sensor),min(1,sensor/aspect)];
    const focal=2*distance/span;
    const lens=[focal*viewport[0]/aspect,focal*viewport[1],distance,
      mix(1.29,3.48,stack)];
    const shift=[2*panX*viewport[0],2*panY*viewport[1]];
    const project=world=>{
      const v=world.map((x,i)=>x-center[i]);
      const zoom=distance/(distance-dot(v,back))/span;
      return [.5+panX+zoom*dot(v,right)/aspect,.5-panY-zoom*dot(v,up)];
    };
    return {camera,center,lens,eye,shift,lift,placement,opening,inspection:[inspection,cursor],viewport,project,
      light:[time,p,ramp(.918,.951),exp(-(((p-.945)/.011)**2))]};
  }

  function engine(canvas,exporting=false) {
    const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false});
    if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE)<3840) return null;
    const source=window.ChipShaders;
    function program(vs,fs) {
      const id=gl.createProgram();
      for (const [kind,code] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]) {
        const shader=gl.createShader(kind);
        gl.shaderSource(shader,code);
        gl.compileShader(shader);
        gl.attachShader(id,shader);
        gl.deleteShader(shader);
      }
      gl.linkProgram(id);
      return id;
    }
    const shadow=program(source.solid,source.depth);
    const lit=program(source.solid,source.shade);
    const circuit=program(source.wire,source.traces);
    const glow=program(source.triangle,source.bright);
    const grade=program(source.triangle,source.grade);
    const model=window.ChipMesh(gl);
    const sun=unit([-4,8,3]), horizontal=unit(cross([0,1,0],sun));
    const lighting=basis(horizontal,cross(sun,horizontal),sun);
    const uniforms=new Map();
    for (const program of [shadow,lit,circuit,glow,grade]) {
      if (!gl.getProgramParameter(program,gl.LINK_STATUS)) {
        throw Error(gl.getAttachedShaders(program).map(s=>gl.getShaderInfoLog(s)).join(' ') + gl.getProgramInfoLog(program));
      }
      const params={};
      gl.useProgram(program);
      for (const name of ['camera','center','lens','shift','light','eye','viewport','filmWindow','minLod','placement[0]','opening[0]','inspection','depthOnly','antialiased']) {
        params[name]=gl.getUniformLocation(program,name);
      }
      uniforms.set(program,params);
      gl.uniformMatrix3fv(gl.getUniformLocation(program,'sun'),false,lighting);
      ['shadow','logo','silicon','noiseMap','image','highlights','cameraDepth','printMap'].forEach((name,i)=>{
        gl.uniform1i(gl.getUniformLocation(program,name),i);
      });
    }
    function texture(slot,filter,repeat=false) {
      const tex=gl.createTexture();
      gl.activeTexture(gl.TEXTURE0+slot);
      gl.bindTexture(gl.TEXTURE_2D,tex);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,filter);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      const wrap=repeat?gl.REPEAT:gl.CLAMP_TO_EDGE;
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
      return tex;
    }
    const trilinear=gl.LINEAR_MIPMAP_LINEAR;
    // The lettering and copper lines are often viewed at a grazing angle.
    const anisotropy=gl.getExtension('EXT_texture_filter_anisotropic');
    function detailFilter() {
      if (anisotropy) gl.texParameterf(gl.TEXTURE_2D,anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,
        min(8,gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
    }
    const desktop=matchMedia('(pointer: fine)').matches && (navigator.deviceMemory||8)>=6;
    const size=(exporting||desktop) && gl.getParameter(gl.MAX_TEXTURE_SIZE)>=4096?4096:2048;
    for (const [i,art] of [[1,model.artwork(size)],[2,window.ChipDie(size)],[7,window.ChipMarkings()]]) {
      texture(i,trilinear);
      detailFilter();
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,art);
      gl.generateMipmap(gl.TEXTURE_2D);
      art.width=art.height=1;
    }
    const noise=new Uint8Array(512*512);
    let random=157;
    for (let i=0;i<noise.length;i++) {
      random=(Math.imul(random,1664525)+1013904223)>>>0;
      noise[i]=random>>>24;
    }
    texture(3,trilinear,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,512,512,0,gl.RED,gl.UNSIGNED_BYTE,noise);
    gl.generateMipmap(gl.TEXTURE_2D);

    function checkTarget() {
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) {
        throw Error('Opening scene framebuffer unavailable');
      }
    }
    const map=texture(0,gl.LINEAR);
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,2048,2048);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
    const cast=gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,cast);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,map,0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    checkTarget();

    function target(index) {
      const fbo=gl.createFramebuffer();
      const tex=texture(index,trilinear);
      gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0);
      // Sample this same depth image in the lighting pass. No extra geometry
      // pass is needed for the contact shadows under the pins and fins.
      const depth=index===4?texture(6,gl.NEAREST):null;
      if (depth) {
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);
      }
      function resize(w,h) {
        gl.activeTexture(gl.TEXTURE0+index);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        if (depth) {
          gl.activeTexture(gl.TEXTURE6);
          gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,w,h,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
        checkTarget();
      }
      function mipmaps() {
        gl.activeTexture(gl.TEXTURE0+index);
        gl.generateMipmap(gl.TEXTURE_2D);
      }
      function release() {
        gl.deleteFramebuffer(fbo);
        gl.deleteTexture(tex);
        if (depth) gl.deleteTexture(depth);
      }
      return {fbo,resize,mipmaps,release};
    }
    // Small displays already get several UHD pixels per display pixel. On
    // high-density desktop displays, resolve subpixel geometry before grading.
    // Use only sample counts supported by both render attachments.
    const samplesFor=format=>gl.getInternalformatParameter(gl.RENDERBUFFER,format,gl.SAMPLES);
    const colorSamples=samplesFor(gl.RGBA8), depthSamples=samplesFor(gl.DEPTH_COMPONENT24);
    const samples=[4,2].find(n=>colorSamples.includes(n) && depthSamples.includes(n));
    let frame,bloom,multi,w=0,h=0;
    function multisample() {
      const fbo=gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
      function attach(attachment,format) {
        const id=gl.createRenderbuffer();
        gl.bindRenderbuffer(gl.RENDERBUFFER,id);
        gl.renderbufferStorageMultisample(gl.RENDERBUFFER,samples,format,w,h);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER,attachment,gl.RENDERBUFFER,id);
        return id;
      }
      const color=attach(gl.COLOR_ATTACHMENT0,gl.RGBA8);
      const depth=attach(gl.DEPTH_ATTACHMENT,gl.DEPTH_COMPONENT24);
      function release() {
        gl.deleteFramebuffer(fbo);
        gl.deleteRenderbuffer(color);
        gl.deleteRenderbuffer(depth);
      }
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) {
        release();
        return null;
      }
      function resolve() {
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,frame.fbo);
        gl.blitFramebuffer(0,0,w,h,0,0,w,h,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST);
        gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT]);
      }
      return {fbo,resolve,release};
    }
    // Keep the meshes and shaders warm but free the large render targets
    // while visitors browse the rest of the portfolio.
    function release() {
      if (!frame || gl.isContextLost()) return;
      frame.release();
      bloom.release();
      if (multi) multi.release();
      frame=bloom=multi=null;
      w=h=0;
      canvas.width=canvas.height=1;
    }
    function pass(program,pose) {
      const u=uniforms.get(program);
      gl.useProgram(program);
      gl.uniformMatrix3fv(u.camera,false,pose.camera);
      gl.uniform3fv(u.center,pose.center);
      gl.uniform4fv(u.lens,pose.lens);
      gl.uniform4fv(u.light,pose.light);
      gl.uniform3fv(u.eye,pose.eye);
      gl.uniform2fv(u.shift,pose.shift);
      gl.uniform2fv(u.viewport,pose.viewport);
      gl.uniform4fv(u.filmWindow,pose.filmWindow||[1,1,0,0]);
      gl.uniform1f(u.minLod,pose.minLod);
      gl.uniform4fv(u['placement[0]'],pose.placement);
      gl.uniform1fv(u['opening[0]'],pose.opening);
      gl.uniform2fv(u.inspection,pose.inspection);
      gl.uniform1i(u.depthOnly,program===shadow);
      gl.uniform1i(u.antialiased,!!multi);
    }
    let oldLift='',useSamples=false;
    function draw(pose,tile) {
      if (gl.isContextLost()) return false;
      // Reproject the original geometry through a smaller off-axis window.
      // Keep the world, time and shadow map identical across all tiles.
      if (tile) {
        const {x,y,width,height,fullWidth,fullHeight}=tile;
        const sx=width/fullWidth, sy=height/fullHeight;
        const left=x/fullWidth, bottom=1-(y+height)/fullHeight;
        const [fx,fy,distance,focus]=pose.lens;
        pose={...pose,minLod:0,filmWindow:[sx,sy,left,bottom],
          lens:[fx/sx,fy/sy,distance,focus],
          shift:[(pose.shift[0]+1-2*left)/sx-1,(pose.shift[1]+1-2*bottom)/sy-1]};
      }
      const highDensity=!tile && desktop && !!samples && pose.minLod<.26 && pose.quality===0;
      const width=tile?.width??pose.filmWidth;
      const height=tile?.height??pose.filmHeight;
      if (w!==width || h!==height || highDensity!==useSamples) {
        if (multi) multi.release();
        useSamples=highDensity;
        if (w!==width || h!==height) {
          canvas.width=w=width;
          canvas.height=h=height;
        }
        if (gl.drawingBufferWidth!==w || gl.drawingBufferHeight!==h) return false;
        if (!frame) {
          frame=target(4);
          bloom=target(5);
        }
        frame.resize(w,h);
        bloom.resize(w/2,h/2);
        multi=useSamples?multisample():null;
      }
      gl.enable(gl.DEPTH_TEST);
      const state=pose.placement.concat(pose.opening,pose.center[1],pose.inspection[0]).join(',');
      if (state!==oldLift) {
        gl.bindFramebuffer(gl.FRAMEBUFFER,cast);
        gl.viewport(0,0,2048,2048);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        pass(shadow,pose);
        model.drawSolids();
        oldLift=state;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER,multi?multi.fbo:frame.fbo);
      gl.viewport(0,0,w,h);
      gl.clearColor(.006,.013,.029,1);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      pass(lit,pose);
      model.drawSolids();
      pass(circuit,pose);
      model.drawTraces();
      gl.disable(gl.DEPTH_TEST);
      gl.bindVertexArray(null);
      if (multi) multi.resolve();
      gl.bindFramebuffer(gl.FRAMEBUFFER,bloom.fbo);
      frame.mipmaps();
      gl.viewport(0,0,w/2,h/2);
      pass(glow,pose);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      bloom.mipmaps();
      gl.viewport(0,0,w,h);
      pass(grade,pose);
      gl.drawArrays(gl.TRIANGLES,0,3);
      // Never add a blank tile to the archive after a failed GPU allocation.
      return !tile || (!gl.isContextLost() && gl.getError()===gl.NO_ERROR);
    }
    function dispose() {
      release();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    return {draw,release,dispose};
  }

  window.ChipShowcase = function (stage,requestFrame=()=>{}) {
    const track=stage.parentElement;
    const canvas=document.createElement('canvas');
    canvas.className='showcase-canvas';
    canvas.setAttribute('aria-hidden','true');
    stage.prepend(canvas);
    const labels=[...stage.querySelectorAll('.showcase-label')];
    const portrait=matchMedia('(max-aspect-ratio: 89/100)');
    const chapter=stage.querySelector('.showcase-chapter');
    const panel=stage.querySelector('.chip-detail');
    let graphics, failed=false, progress, last=null, clock=0, timer, framePose;
    let missed=0, quality=0;
    const dialog=stage.querySelector('.chip-export');
    window.ChipExport?.(stage,()=>({
      pose:framePose,landscape:canvas.width>=canvas.height,create:target=>engine(target,true)
    }),requestFrame);

    // Seeking changes the real scroll position. Wheel, keyboard and touch
    // all resume from the same pose and the browser keeps its normal history.
    const rail=stage.querySelector('.chip-chapters');
    const stops=[0,.148,...chapters.map(c=>c.at+.083),.892,1];
    const buttons=stops.map((position,i)=>{
      const button=document.createElement('button');
      button.type='button';
      button.setAttribute('aria-label',i?titles[i]:'Processor');
      button.addEventListener('click',()=>{
        const box=track.getBoundingClientRect();
        const travel=box.height-stage.getBoundingClientRect().height;
        window.scrollBy({top:box.top+travel*position,behavior:'smooth'});
      });
      rail.append(button);
      return button;
    });
    // A close-up changes the camera's focal length and optical center.
    // No upscaled screenshot or extra WebGL context is involved.
    const zoomButton=stage.querySelector('.chip-zoom');
    const scaleInput=stage.querySelector('#chip-scale');
    const readout=stage.querySelector('.chip-loupe output');
    let inspecting=false, zoom=0, picked, zoomScroll=0, drag, moved=false;
    scaleInput.addEventListener('input',()=>{
      readout.value=scaleInput.value+'×';
      requestFrame();
    });
    function inspect(enabled,point,redraw=true) {
      inspecting=enabled;
      drag=null;
      if (enabled) {
        picked=point||framePose.shift.map((v,i)=>.5+v/(framePose.viewport[i]*(i?-2:2)));
        zoomScroll=window.scrollY;
      }
      stage.classList.toggle('is-zoomed',enabled);
      zoomButton.setAttribute('aria-pressed',String(enabled));
      zoomButton.title=enabled?'Zoom out':'Zoom in on the chip';
      zoomButton.setAttribute('aria-label',zoomButton.title);
      if (redraw) requestFrame();
    }
    zoomButton.addEventListener('click',e=>{
      inspect(!inspecting);
      if (inspecting && !e.detail) scaleInput.focus({preventScroll:true});
    });
    canvas.addEventListener('pointerdown',e=>{
      if (!e.isPrimary) return;
      moved=false;
      if (!inspecting) return;
      canvas.setPointerCapture(e.pointerId);
      drag={x:e.clientX,y:e.clientY,origin:picked};
    });
    canvas.addEventListener('pointermove',e=>{
      if (!drag || !e.isPrimary) return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if (Math.hypot(dx,dy)<4 && !moved) return;
      moved=true;
      const scale=scaleInput.valueAsNumber;
      picked=[clamp(drag.origin[0]-dx/(canvas.clientWidth*scale)),
        clamp(drag.origin[1]-dy/(canvas.clientHeight*scale))];
      requestFrame();
    });
    canvas.addEventListener('lostpointercapture',()=>{ drag=null; });
    canvas.addEventListener('click',e=>{
      if (moved) return;
      const r=canvas.getBoundingClientRect();
      inspect(!inspecting,[(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height]);
    });
    window.addEventListener('keydown',e=>{
      if (e.key==='Escape' && inspecting && !dialog.open) {
        if (document.activeElement===scaleInput) zoomButton.focus({preventScroll:true});
        inspect(false);
      }
    });
    function closeUp(pose) {
      const scale=scaleInput.valueAsNumber;
      for (let i=0;i<2;i++) {
        const point=(picked[i]-.5)*(i===0?2:-2)*pose.viewport[i];
        pose.shift[i]=mix(pose.shift[i],(pose.shift[i]-point)*scale,zoom);
        pose.lens[i]*=mix(1,scale,zoom);
      }
    }
    function sleep() {
      last=null;
      if (inspecting) inspect(false,null,false);
      zoom=0;
      clearTimeout(timer);
      timer=setTimeout(()=>{
        if (graphics) graphics.release();
        stage.classList.remove('has-chip');
        timer=null;
      },1400);
    }
    const aim=[0,0], pointer=[0,0];
    stage.addEventListener('pointermove',e=>{
      if (e.pointerType!=='mouse') return;
      aim[0]=e.clientX/innerWidth-.5;
      aim[1]=e.clientY/innerHeight-.5;
    },{passive:true});
    stage.addEventListener('pointerleave',()=>aim.fill(0));
    // Rendered views of the same model. Only fetch the additional images
    // if WebGL is unavailable or the browser loses the graphics context.
    const poster=stage.querySelector('.showcase-board');
    const views=[poster];
    const transitions=[['layers',.04,.12],['lid',.177,.257],['silicon',.337,.409],
      ['interposer',.497,.569],['substrate',.657,.729],['layers',.82,.884],['power',.9,.956]];
    function renderPosters(p) {
      poster.style.transform='scale('+mix(1,1.10,ease(0,.1,p))+')';
      if (views.length===1) {
        for (const [name] of transitions) {
          const image=poster.cloneNode();
          image.dataset.view=name;
          image.onload=()=>renderPosters(progress??1);
          image.src='assets/chip-'+name+'.webp?v=5';
          views.at(-1).after(image);
          views.push(image);
        }
      }
      let cover=0;
      for (let i=views.length-1;i>0;i--) {
        const image=views[i];
        const [,a,b]=transitions[i-1];
        const alpha=image.naturalWidth?ease(a,b,p):0;
        image.style.opacity=alpha*(1-cover);
        const turn=i>1&&i<6?sin((p-b)*21-.55)*(i%2?1:-1):0;
        image.style.transform='scale('+(1.036+.03*sin((p-b)*22))+') rotate('+(turn*1.32)+'deg)';
        cover=max(cover,alpha);
      }
      poster.style.opacity=1-cover;
    }
    function fallback() {
      failed=true;
      if (inspecting) inspect(false,null,false);
      zoom=0;
      stage.classList.remove('has-chip');
      renderPosters(progress??1);
    }
    canvas.addEventListener('webglcontextlost',event=>{
      event.preventDefault();
      fallback();
    });
    canvas.addEventListener('webglcontextrestored',()=>{
      failed=false;
      graphics=null;
      window.dispatchEvent(new Event('resize'));
    });

    function update(now,box,bounds,animate) {
      if (dialog.open) { last=null; return false; }
      const travel=box.height-bounds.height;
      const active=animate && travel>1;
      const onScreen=bounds.top<innerHeight && bounds.bottom>0;
      // The shared observer preloads a strip outside the viewport. A skip
      // to the bio can leave the entire scene inside that strip indefinitely.
      if (!onScreen && animate) {
        if (!timer && stage.classList.contains('has-chip')) sleep();
        return false;
      }
      clearTimeout(timer);
      timer=null;
      const paused=!animate && document.documentElement.classList.contains('project-motion-paused');
      const target=active?clamp(-box.top/travel):paused?(progress??0):1;
      const dt=last===null?0:min(.09,(now-last)/1000);
      if (inspecting && abs(window.scrollY-zoomScroll)>2) inspect(false,null,false);
      // A tiny amount of drift at 1× becomes a large displacement at 20×.
      // Hold the lens and the pivots still while the viewer inspects them.
      if (active && !inspecting) clock+=dt;
      const reset=failed || !active || progress===undefined || last===null || abs(target-progress)>.38;
      if (!inspecting) progress=reset?target:mix(progress,target,1-exp(-dt*17));
      if (abs(target-progress)<.00025) progress=target;
      last=active && onScreen?now:null;
      if (active && !inspecting) for (let i=0;i<2;i++) pointer[i]=mix(pointer[i],aim[i],1-exp(-dt*5));
      const goal=inspecting?1:0;
      zoom=active?mix(zoom,goal,1-exp(-dt*14)):goal;
      if (abs(zoom-goal)<.001) zoom=goal;
      const overlays=1.-ease(.015,.41,zoom);

      const index=chapters.filter(item=>progress>item.at-.021).length-1;
      const part=progress<.093?0:progress>=.945?7:progress>=.847?6:index+2;
      if (rail.dataset.step!==String(part)) {
        chapter.textContent=titles[part];
        rail.dataset.step=part;
        buttons.forEach((b,i)=>{
          if (i===part) b.setAttribute('aria-current','step');
          else b.removeAttribute('aria-current');
        });
      }
      const info=chapters[index];
      const age=info?progress-info.at:-1;
      const visibility=ease(-.018,.007,age)*(1-ease(.101,.128,age));
      if (info && panel.dataset.section!==String(index)) {
        panel.dataset.section=index;
        panel.querySelector('span').textContent='0'+(index+1)+' / 04';
        panel.querySelector('strong').textContent=info.title;
        panel.querySelector('p').textContent=info.line;
      }
      panel.style.setProperty('--focus',(visibility*overlays).toFixed(3));
      const caption=ease(.948,.99,progress)*overlays;
      track.style.setProperty('--showcase-progress',progress.toFixed(4));
      track.style.setProperty('--caption',caption.toFixed(4));
      track.toggleAttribute('data-scene-caption',caption>.54);
      if (failed) { renderPosters(progress); return false; }
      try {
        if (!graphics) graphics=engine(canvas);
        if (!graphics) { fallback(); return false; }
        const pose=shot(progress,clock,bounds.width/bounds.height,pointer,portrait.matches);
        if (zoom) closeUp(pose);
        // Ignore isolated stalls. Under sustained load first drop MSAA,
        // then step down the live buffers. A still always gets full detail.
        if (active && !inspecting && quality<3) {
          missed=max(0,missed+(dt>.038?1:-2));
          if (missed>=14) {
            quality++;
            missed=0;
          }
        }
        pose.quality=active && !inspecting?quality:0;
        const landscape=bounds.width>=bounds.height;
        const longEdge=[3840,3840,2560,1920][pose.quality];
        pose.filmWidth=landscape?longEdge:longEdge*9/16;
        pose.filmHeight=landscape?longEdge*9/16:longEdge;
        const ratio=pose.filmHeight*pose.viewport[1]/(bounds.height*(window.devicePixelRatio||1));
        pose.minLod=max(0,Math.log2(ratio)-.52);
        if (!graphics.draw(pose)) { fallback(); return false; }
        framePose=pose;
        stage.classList.add('has-chip');
        const opacity=ease(.102,.132,progress)*(1-ease(.168,.193,progress))*overlays;
        stage.style.setProperty('--annotation',opacity.toFixed(3));
        if (opacity>0 && bounds.width>840 && bounds.width/bounds.height>1.21) {
          labels.forEach((label,i)=>{
            const k=4-i;
            const half=[0,2.10,1.96,1.81,1.90][k];
            const y=[0,.284,.395,.586,.826][k];
            const [u,v]=pose.project([half,y+pose.lift[k],half*.76]);
            const x=u*bounds.width;
            const end=min(bounds.width*.878,max(bounds.width*.725,x+44));
            label.style.transform='translate3d('+x+'px,'+v*bounds.height+'px,0)';
            label.style.setProperty('--leader',max(28,end-x)+'px');
          });
        }
      } catch (error) {
        console.warn('Using the static chip poster.',error);
        fallback();
        return false;
      }
      return active && onScreen && !(inspecting && zoom===1);
    }
    return {update,sleep};
  };
})();
