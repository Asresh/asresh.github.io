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

  function shot(p,time,aspect,pointer,mobile) {
    const ramp=(a,b)=>ease(a,b,p);
    const opening=ramp(0,.23);
    const stack=ramp(.16,.42)*(1-ramp(.57,.704));
    const detail=ramp(.56,.688)*(1-ramp(.694,.816));
    const reveal=ramp(.772,.966);
    const arc=ramp(.25,.64);
    const lift=[0];
    for (let k=1;k<=4;k++) {
      const open=ramp(.29-.027*k,.47-.015*k);
      const close=ramp(.699+.012*k,.794+.012*k);
      lift[k]=[0,.96,1.94,3.02,4.52][k]*open*(1-close);
    }
    const lid=ramp(.503,.619)*(1-ramp(.738,.826));
    lift[4]+=lid*4.8;
    const setback=lid*1.74;
    const yaw=.71-1.04*opening+.055*stack-.49*arc+1.06*ramp(.47,.72)-.64*ramp(.745,1)
      +.04*sin(time*.47)+pointer[0]*.075;
    const pitch=.57+.49*opening-.79*stack+.052*detail-.21*ramp(.712,.835)
      +.021*sin(time*.63)+pointer[1]*.04;
    const back=[sin(yaw)*cos(pitch),sin(pitch),cos(yaw)*cos(pitch)];
    const right=[cos(yaw),0,-sin(yaw)];
    const up=cross(back,right);
    const center=[0,.53+lift[3]*.82+detail*.67,0];
    const distance=13.2+3.1*stack-2.4*detail;
    const eye=back.map((v,i)=>v*distance+center[i]);
    const camera=basis(right,up,back);
    const depth=mobile?1.:ease(.89,1.58,aspect);
    // Keep the framing independent of the canvas backing resolution. The
    // 16:9 UHD sensor is cropped by CSS on displays with a different ratio.
    let span=mix(8.25,5.9,opening);
    span=mix(span,8.66,stack);
    span=mix(span,4.08,detail);
    span=mix(span,mobile?11.85:mix(12.6,8.28,depth),reveal);
    const width=mix(7.7,6.42,opening)+stack*1.35-detail*1.43;
    span=max(span,mix(width,mobile?7.48:12.85,reveal)/aspect);
    const panX=mobile?0:mix(.245,.213,depth)*reveal-.064*stack*depth;
    const panY=mix(.078,-.022,ramp(.01,.185))+.063*stack+.073*detail+
      (mobile?.27:.033)*reveal;
    const sensor=aspect>=1?16/9:9/16;
    const viewport=[min(1,aspect/sensor),min(1,sensor/aspect)];
    const focal=2*distance/span;
    const lens=[focal*viewport[0]/aspect,focal*viewport[1],distance,
      mix(1.69,3.33,stack)-.71*detail];
    const shift=[2*panX*viewport[0],2*panY*viewport[1]];
    const project=world=>{
      const v=world.map((x,i)=>x-center[i]);
      const zoom=distance/(distance-dot(v,back))/span;
      return [.5+panX+zoom*dot(v,right)/aspect,.5-panY-zoom*dot(v,up)];
    };
    return {camera,center,lens,eye,shift,lift,setback,viewport,project,
      light:[time,p,ramp(.76,.86),exp(-(((p-.837)/.019)**2))]};
  }

  function engine(canvas) {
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
      for (const name of ['camera','center','lens','shift','light','eye','viewport','minLod','setback','lift[0]','depthOnly']) {
        params[name]=gl.getUniformLocation(program,name);
      }
      uniforms.set(program,params);
      gl.uniformMatrix3fv(gl.getUniformLocation(program,'sun'),false,lighting);
      ['shadow','logo','silicon','noiseMap','image','highlights'].forEach((name,i)=>{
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
    for (const [i,art] of [[1,model.artwork()],[2,window.ChipDie(2048)]]) {
      texture(i,trilinear);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,art);
      gl.generateMipmap(gl.TEXTURE_2D);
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
      const depth=index===4?gl.createRenderbuffer():null;
      if (depth) {
        gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth);
      }
      function resize(w,h) {
        gl.activeTexture(gl.TEXTURE0+index);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        if (depth) {
          gl.bindRenderbuffer(gl.RENDERBUFFER,depth);
          gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);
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
        if (depth) gl.deleteRenderbuffer(depth);
      }
      return {fbo,resize,mipmaps,release};
    }
    let frame,bloom,w=0,h=0;
    // Keep the meshes and shaders warm but free the large render targets
    // while visitors browse the rest of the portfolio.
    function release() {
      if (!frame || gl.isContextLost()) return;
      frame.release();
      bloom.release();
      frame=bloom=null;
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
      gl.uniform1f(u.minLod,pose.minLod);
      gl.uniform1fv(u['lift[0]'],pose.lift);
      gl.uniform1f(u.setback,pose.setback);
      gl.uniform1i(u.depthOnly,program===shadow);
    }
    let oldLift='';
    function draw(pose,landscape) {
      if (gl.isContextLost()) return false;
      if (w!==(landscape?3840:2160)) {
        canvas.width=w=landscape?3840:2160;
        canvas.height=h=landscape?2160:3840;
        if (gl.drawingBufferWidth!==w || gl.drawingBufferHeight!==h) return false;
        if (!frame) {
          frame=target(4);
          bloom=target(5);
        }
        frame.resize(w,h);
        bloom.resize(w/4,h/4);
      }
      gl.enable(gl.DEPTH_TEST);
      const state=pose.lift.join(',');
      if (state!==oldLift) {
        gl.bindFramebuffer(gl.FRAMEBUFFER,cast);
        gl.viewport(0,0,2048,2048);
        gl.clear(gl.DEPTH_BUFFER_BIT);
        pass(shadow,pose);
        model.drawSolids();
        oldLift=state;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER,frame.fbo);
      gl.viewport(0,0,w,h);
      gl.clearColor(.006,.013,.029,1);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      pass(lit,pose);
      model.drawSolids();
      pass(circuit,pose);
      model.drawTraces();
      gl.disable(gl.DEPTH_TEST);
      gl.bindVertexArray(null);
      gl.bindFramebuffer(gl.FRAMEBUFFER,bloom.fbo);
      frame.mipmaps();
      gl.viewport(0,0,w/4,h/4);
      pass(glow,pose);
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      bloom.mipmaps();
      gl.viewport(0,0,w,h);
      pass(grade,pose);
      gl.drawArrays(gl.TRIANGLES,0,3);
      return true;
    }
    return {draw,release};
  }

  window.ChipShowcase = function (stage) {
    const track=stage.parentElement;
    const canvas=document.createElement('canvas');
    canvas.className='showcase-canvas';
    canvas.setAttribute('aria-hidden','true');
    stage.prepend(canvas);
    const labels=[...stage.querySelectorAll('.showcase-label')];
    const portrait=matchMedia('(max-aspect-ratio: 89/100)');
    const chapter=stage.querySelector('.showcase-chapter');
    const names=['Scroll to explore','Inside the processor','Silicon die','System online'];
    let graphics, failed=false, progress, last=null, clock=0, timer;
    function sleep() {
      last=null;
      clearTimeout(timer);
      timer=setTimeout(()=>{
        if (graphics) graphics.release();
        stage.classList.remove('has-chip');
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
    const transitions=[['layers',.242,.363],['silicon',.53,.65],['power',.758,.853]];
    function renderPosters(p) {
      poster.style.transform='scale('+mix(1,1.12,ease(.03,.36,p))+')';
      if (views.length===1) {
        for (const [name] of transitions) {
          const image=poster.cloneNode();
          image.dataset.view=name;
          image.onload=()=>renderPosters(progress??1);
          image.src='assets/chip-'+name+'.webp';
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
        image.style.transform='scale('+(1.035+.035*sin((p-a)*12))+')';
        cover=max(cover,alpha);
      }
      poster.style.opacity=1-cover;
    }
    function fallback() {
      failed=true;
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
      clearTimeout(timer);
      const travel=box.height-bounds.height;
      const active=animate && travel>1;
      const onScreen=bounds.top<innerHeight && bounds.bottom>0;
      const lead=bounds.height*.36;
      const target=active?clamp((lead-box.top)/(travel+lead)):1;
      const dt=last===null?0:min(.09,(now-last)/1000);
      if (active) clock+=dt;
      const reset=failed || !active || progress===undefined || last===null || abs(target-progress)>.38;
      progress=reset?target:mix(progress,target,1-exp(-dt*17));
      if (abs(target-progress)<.00025) progress=target;
      last=active && onScreen?now:null;
      for (let i=0;i<2;i++) pointer[i]=active?mix(pointer[i],aim[i],1-exp(-dt*5)):0;

      const part=progress<.282?0:progress<.592?1:progress<.779?2:3;
      if (chapter.textContent!==names[part]) chapter.textContent=names[part];
      const caption=ease(.815,.943,progress);
      track.style.setProperty('--showcase-progress',progress.toFixed(4));
      track.style.setProperty('--caption',caption.toFixed(4));
      track.toggleAttribute('data-scene-caption',caption>.54);
      if (failed) { renderPosters(progress); return false; }
      try {
        if (!graphics) graphics=engine(canvas);
        if (!graphics) { fallback(); return false; }
        const pose=shot(progress,clock,bounds.width/bounds.height,pointer,portrait.matches);
        // Filter the UHD sensor before the browser scales it down. This
        // prevents subpixel traces from blinking during the camera sweep.
        const filmHeight=bounds.width>=bounds.height?2160:3840;
        const ratio=filmHeight*pose.viewport[1]/(bounds.height*(window.devicePixelRatio||1));
        pose.minLod=max(.16,Math.log2(ratio)-.42);
        if (!graphics.draw(pose,bounds.width>=bounds.height)) { fallback(); return false; }
        stage.classList.add('has-chip');
        const opacity=ease(.313,.385,progress)*(1-ease(.50,.546,progress));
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
      return active && onScreen;
    }
    return {update,sleep};
  };
})();
