/* The board, package and its interconnects share an optical axis and one
   light-space depth map. Luminance is compressed for an 8-bit render target. */
(function () {
  'use strict';
  const head = `#version 300 es
    precision highp float;
    precision highp int;
  `;
  const projection = `
    uniform mat3 camera, sun;
    uniform vec3 center;
    uniform vec4 lens;
    uniform vec2 shift;
    uniform vec4 placement[5];
    uniform float opening[5];
    uniform vec2 inspection;
    // Keep the shadow texels over the moving package as the camera descends.
    vec3 shadowSpace(vec3 p) {
      vec3 q=sun*(p-vec3(0.,center.y,0.));
      return vec3(q.xy*mix(.123,.203,inspection.x),-q.z/22.);
    }
    layout(location=7) in vec4 travel;
    layout(location=8) in vec3 angles;
    layout(location=9) in vec3 pivot;
    flat out float subject;
    uniform bool depthOnly;
    vec4 project(vec3 p) {
      if (depthOnly) {
        return vec4(shadowSpace(p),1.);
      }
      vec3 q=camera*(p-center);
      float w=lens.z-q.z;
      return vec4(q.xy*lens.xy + w*shift, 1.020202*w-2.020202, w);
    }
    mat2 rotate2(float a) {
      float c=cos(a),s=sin(a);
      return mat2(c,s,-s,c);
    }
    // Local hinges are evaluated before each assembly moves on its own rail.
    // The shadow, metal, and current paths share this exact transformation.
    vec3 assemble(vec3 p, int k, inout vec3 n) {
      subject=0.;
      if (k==0) {
        // Only the socket levers and their cams move on the board.
        if (angles.x!=0.) {
          mat2 cam=rotate2(-angles.x*smoothstep(travel.w,1.,opening[0]));
          n.xz=cam*n.xz;
          p.xz=pivot.xz+cam*(p.xz-pivot.xz);
        }
        return p;
      }
      subject=1.-smoothstep(.38,1.34,abs(float(k)-inspection.y));
      float f=smoothstep(travel.w,1.,opening[k]);
      if (f>0.) {
        mat2 rx=rotate2(angles.y*f), rz=rotate2(angles.z*f), ry=rotate2(-angles.x*f);
        p-=pivot;
        p.yz=rx*p.yz; p.xy=rz*p.xy; p.xz=ry*p.xz;
        n.yz=rx*n.yz; n.xy=rz*n.xy; n.xz=ry*n.xz;
        p+=pivot+travel.xyz*f;
      }
      mat2 turn=rotate2(-placement[k].w);
      n.xz=turn*n.xz;
      p.xz=turn*p.xz;
      return p+placement[k].xyz;
    }
  `;
  const solid = head + projection + `
    layout(location=0) in vec3 vertex;
    layout(location=1) in vec3 normal;
    layout(location=2) in vec4 origin;
    layout(location=3) in vec4 scale;
    layout(location=4) in vec4 pigment;
    layout(location=5) in vec4 surface;
    layout(location=6) in vec2 rotation;
    layout(location=10) in vec4 crop;
    out vec3 P, N, materialPoint;
    out vec2 localUV;
    flat out vec2 uvBase;
    flat out vec4 paint, props;
    void main() {
      int group=int(origin.w);
      vec3 local=vertex*scale.xyz+(normal-vertex)*scale.w;
      materialPoint=local+origin.xyz;
      mat2 turn=mat2(rotation.x,-rotation.y,rotation.y,rotation.x);
      // Keep the fractional coordinates near zero during interpolation.
      // One pixel at the greatest magnification can be less than one
      // single-precision step at the far edge of the full die.
      vec2 mid=crop.zw+.5*crop.xy;
      uvBase=surface.z==2.?round(mid*64.)/64.:vec2(0.);
      localUV=(mid-uvBase)+.5*local.xz/scale.xz*crop.xy;
      local.xz=turn*local.xz;
      N=normal;
      N.xz=turn*N.xz;
      P=assemble(local+origin.xyz,group,N);
      if (surface.z==5.) {
        localUV.y=vertex.y*.5+.5;
        // Keep both ferrules seated as the layers move apart. Withdraw the
        // contacts before the first individual plate leaves the stack.
        float span=placement[group+1].y-placement[group].y;
        float reach=(1.-smoothstep(0.,.07,inspection.x))*smoothstep(0.,.13,span);
        P=origin.xyz+mix(placement[group].xyz,placement[group+1].xyz,localUV.y);
        P.xz+=local.xz*reach;
        P.y+=local.y;
        if (reach<=.001) P=vec3(0.,-.5,0.);
      }
      paint=pigment;
      props=surface;
      gl_Position=project(P);
    }
  `;
  const wire = head + projection + `
    layout(location=0) in vec4 xyz;
    layout(location=1) in vec4 pigment;
    layout(location=2) in vec4 surface;
    layout(location=3) in vec3 motion;
    layout(location=10) in float side;
    out float flank;
    out vec3 P, N;
    out vec2 st;
    flat out vec4 paint, props;
    flat out vec3 signal;
    void main() {
      N=vec3(0.,1.,0.);
      P=assemble(xyz.xyz,int(surface.z),N);
      st=vec2(xyz.w/surface.w,surface.w);
      flank=side;
      paint=pigment;
      props=surface;
      signal=motion;
      gl_Position=project(P);
    }
  `;

  const material = `
    precision highp sampler2DShadow;
    uniform sampler2DShadow shadow;
    uniform sampler2D logo, silicon, noiseMap, printMap;
    uniform mat3 sun;
    uniform vec3 eye, center;
    uniform vec4 light;
    uniform vec4 lens;
    uniform vec2 inspection;
    flat in float subject;
    in vec3 P, N;
    flat in vec4 paint, props;
    out vec4 pixel;
    #ifdef TRACK
      in vec2 st;
      flat in vec3 signal;
      in float flank;
    #else
      in vec3 materialPoint;
      in vec2 localUV;
      flat in vec2 uvBase;
    #endif

    float visibility(vec3 n) {
      vec3 q=sun*(P+n*.0045-vec3(0.,center.y,0.));
      vec3 coord=vec3(q.xy*mix(.0615,.1015,inspection.x),-q.z/44.)+.5;
      if (max(abs(coord.x-.5),abs(coord.y-.5))>.496) return 1.;
      coord.z-=.000085;
      float v=0.;
      for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) {
        v+=texture(shadow,coord+vec3(float(i),float(j),0.)*.00049);
      }
      return v/9.;
    }
    float sq(float x){return x*x;}
    float sat(float x){return clamp(x,0.,1.);}
    float streak(float x,float width) {return exp(-sq(x/width));}
    float bump(vec3 dir,vec3 source,float sharp) {
      return pow(max(dot(dir,normalize(source)),0.),sharp);
    }
    #ifndef TRACK
      ${window.ChipMicro || ''}
      // A recessed maker's mark. The two stems of the A meet a crossbar
      // and the two branches of the K share the right-hand stem.
      float stamp(vec2 q) {
        vec2 a=q+vec2(.22,0.);
        float legs=abs(abs(a.x)-.17-.34*a.y);
        float crossbar=max(abs(a.y-.17),abs(a.x)-.21);
        float k=min(abs(q.x-.14),abs(q.x-.14-.68*abs(q.y)));
        return max(abs(q.y)-.47,min(k,min(legs,crossbar))-.057);
      }
      // At close range the recessed diamond field resolves into rows of
      // microstamps and concentric cuts. Widths are in stamp coordinates.
      void engineTurned(vec2 p, inout vec3 col, inout float relief) {
        vec2 lattice=vec2(p.x+p.y,p.x-p.y)*89.;
        float px=max(length(dFdx(lattice)),length(dFdy(lattice)));
        if(px>.1) return;
        vec2 cell=fract(lattice)-.5;
        vec2 q=vec2(cell.x+cell.y,cell.x-cell.y);
        float ring=length(q)-.53;
        float groove=abs(ring)-.016;
        float fine=1.-smoothstep(.01,.085,px);
        float cut=1.-smoothstep(-px,px,groove);
        float inset=1.-smoothstep(-px,px,.44*stamp(q*2.25));
        float bevel=1.-smoothstep(.002,.013+px,abs(groove-.013));
        relief+=fine*(bevel*.15-cut*.32);
        col=mix(col,col*(1.-.65*cut)+vec3(.19,.28,.41)*bevel*.58,fine);
        col=mix(col,vec3(.58,.39,.17),inset*fine*.79);
      }
    #endif
    void main() {
      #ifndef TRACK
        vec2 st=localUV+uvBase;
      #endif
      float time=light.x, progress=light.y, ignition=light.z, burst=light.w;
      vec3 n=normalize(N);
      vec3 V=normalize(eye-P);
      vec3 col=paint.rgb;
      float metal=paint.a, rough=props.x;
      vec3 emit=vec3(0.);
      vec3 cyan=vec3(.018,.67,1.);
      vec3 orange=vec3(1.,.31,.034);
      float distanceXZ=length(P.xz);
      // The supply reaches the socket first. A moving front and its
      // reflected pulse race through the fan-out as the levers lock.
      float radius=distanceXZ-1.95-max(0.,progress-.935)*132.;
      float wave=(streak(radius,.64)+.56*streak(radius+1.36,.17))*smoothstep(.926,.946,progress);
      float t=time*.085+progress*1.74;
      float sweep=sin(t*2.5);
      float brushing=0.;
      float onBoard=0.;
      float die=0.;
      float engraving=0.;

      #ifdef TRACK
        // Rounded conductor edges and a narrow specular line are filtered
        // away together when a trace shrinks below two pixels.
        float resolved=1.-smoothstep(.4,1.35,fwidth(flank));
        float edge=streak(flank-.72,.19);
        col*=1.+resolved*(edge*.61-.64*smoothstep(.67,1.,abs(flank)));
        // Parallel striations and a plated shoulder run through bends.
        float detail=1.-smoothstep(.004,.038,fwidth(flank));
        if (detail>0.) {
          float copper=texture(noiseMap,vec2(st.x*st.y*1.3,flank*1.7)).r-.5;
          col*=1.+detail*(.26*copper+.37*streak(abs(flank)-.86,.036)
            -.42*streak(abs(flank)-.81,.016)+.06*cos(81.*flank));
        }
        rough=mix(rough,.17,edge*resolved);
        if(signal.y>0.) {
          float x=fract(st.x-time*.46*signal.y-progress*4.7-signal.x+.5)-.5;
          float width=clamp(.12/st.y,.018,.13);
          float flow=streak(x,width)+.48*streak(x+.059,.123)*(1.-smoothstep(-.024,.028,x));
          vec3 hue=mix(orange,cyan,signal.z);
          float core=1.-.76*resolved*smoothstep(.29,.96,abs(flank));
          emit+=hue*(.25+8.6*flow+.48*ignition+wave*6.)*core;
          emit+=vec3(1.,.95,.8)*streak(x,width*.48)*3.4*core;
          col=mix(col,hue,.63);
        } else {
          emit+=col*(.08+.89*wave);
        }
      #else
        int mode=int(props.z);
        if(mode==4) {
          onBoard=1.;
          // Directional satin mask on the board and a subtle contact field.
          float grain=texture(noiseMap,P.xz*vec2(.41,.6)).r;
          float weave=texture(noiseMap,P.xz*vec2(.094,.59)).r;
          col*=.54+grain*.51+weave*.23;
          // A fine woven laminate is visible between traces in a close-up.
          vec2 grid=P.xz*133.;
          vec2 cloth=cos(grid*6.28318)*(1.-smoothstep(vec2(.14),vec2(.55),fwidth(grid)));
          col*=1.+.062*cloth.x*cloth.y;
          if (max(abs(dFdx(grid.x)),abs(dFdy(grid.y)))<.14) {
            // Pick out warp and weft below the translucent solder mask.
            float over=smoothstep(-.22,.22,cloth.x-cloth.y);
            float fiber=texture(noiseMap,grid*vec2(.063,.34)).r;
            float yarn=mix(cos(grid.x*81.68),cos(grid.y*81.68),over);
            float fade=1.-smoothstep(.009,.04,length(fwidth(grid)));
            col*=1.+fade*(.16*yarn+.52*(fiber-.5));
          }
          float gap=max(abs(P.x),abs(P.z))-2.12;
          col*=.25+.75*smoothstep(0.,.5,gap);
          emit+=vec3(.14,.053,.012)*wave;
          emit+=vec3(.32,.064,.011)*streak(gap-.11,.24);
        }
        if(mode==1 || mode==3 || mode==6 || mode==7) {
          // Object-space metal grain stays attached during rotation. Two
          // lengths of machining marks plus a much finer satin texture.
          vec2 uv=materialPoint.xz+materialPoint.y*vec2(.37,.88);
          float fine=texture(noiseMap,uv*vec2(.021,.49)).r-.5;
          float coarse=texture(noiseMap,uv*vec2(.012,.088)).r-.5;
          float tooth=texture(noiseMap,uv*.46).r-.5;
          // Retain tool marks beyond the first order of brushing at macro
          // magnification. They average to neutral in the wide shot.
          float striae=texture(noiseMap,uv*vec2(.073,3.7)).r-.5;
          brushing=fine*.28+coarse*.082+tooth*.15+striae*.22;
          float footprint=length(fwidth(uv));
          if (footprint<.00067) {
            // Directional lapping passes, narrow tool scratches, and
            // isotropic pores on the exposed alloy. The mip chain filters
            // each scale before the next coarser finish takes over.
            float strut=texture(noiseMap,uv*vec2(.93,31.)).r-.5;
            float grit=texture(noiseMap,uv*64.).r-.5;
            float pore=texture(noiseMap,uv*293.).r-.5;
            float scratch=texture(noiseMap,(uv+vec2(0.,uv.x*.072))*vec2(1.7,121.)).r;
            float relief=.32*strut+.33*grit+.24*pore-.46*smoothstep(.79,.97,scratch);
            brushing+=relief*(1.-smoothstep(.00014,.00067,footprint));
          }
          col*=1.+brushing;
          rough=clamp(rough+brushing*.35,.12,.72);
          n=normalize(n+vec3(0.,0.,brushing*.144));
        } else if (mode==0) {
          vec2 uv=materialPoint.xz+materialPoint.y*vec2(.18,.7);
          col*=.88+.24*texture(noiseMap,uv*.43).r;
        }
        if(mode==7) {
          // Polished chamfers and a long travelling reflection on the
          // brushed upper face of the solid-gold monogram.
          float plane=smoothstep(.89,.99,N.y);
          float stripe=materialPoint.x+.35*materialPoint.z-1.56*sin(t*3.6);
          float sheen=streak(stripe,.088)*.82+streak(stripe-.21,.39)*.67;
          emit+=vec3(1.,.54,.126)*(.16+.15*plane+.32*ignition+1.05*sheen+1.4*burst);
          emit+=vec3(1.,.84,.51)*streak(stripe+.096,.019)*.48;
          col*=vec3(.97,.81,.56)*(.93+brushing*.34);
        }
        if(mode==6 && N.y>.95) {
          vec2 label=texture(printMap,st).rg;
          col=mix(col,vec3(.57,.65,.72),label.r);
          col=mix(col,vec3(.83,.55,.28),label.g);
        }
        if(mode==3 && N.y>.96) {
          vec3 mark=texture(logo,st).rgb;
          vec3 opposite=texture(logo,st+vec2(.001,.0013)).rgb - texture(logo,st-vec2(.001,.0013)).rgb;
          float edge=opposite.r-opposite.b*.63+opposite.g*.42;
          float glint=streak(st.x+st.y*.28-.64-sin(t*3.6)*.49,.138);
          engraving=mark.b;
          // Shallow diamond knurling in the field around the raised letters.
          vec2 facet=vec2(st.x+st.y,st.x-st.y)*89.;
          vec2 lines=cos(facet*6.28318)*(1.-smoothstep(vec2(.12),vec2(.55),fwidth(facet)));
          col*=.73+.15*lines.x*lines.y;
          float relief=0.;
          engineTurned(st,col,relief);
          n=normalize(n+vec3(.32,0.,.42)*relief);
          col=mix(col,vec3(.67,.44,.18),mark.g);
          col=mix(col,vec3(.99,.762,.48)*(1.+brushing),mark.r);
          n=normalize(n+edge*vec3(-.54,0.,-.69));
          col*=1.-.28*mark.r;
          emit+=mark.r*(vec3(.23,.117,.04)+vec3(1.,.65,.28)*(.08+.21*ignition+.71*glint+1.4*burst));
          emit+=mark.g*orange*(.26+glint*.82+ignition*.64);
          rough=mix(rough,.19,mark.r)+.14*engraving;
          metal=.84;
        }
        if(mode==2 && N.y>.94) {
          die=1.;
          vec3 pattern=texture(silicon,st).rgb;
          // Thin-film interference follows the face of each turning
          // chiplet. Signal fronts pick out the metal routing in the mask.
          float optical=dot(st,vec2(7.3,3.1))+dot(V,n)*16.+V.x*4.;
          vec3 film=.54+.46*cos(optical+vec3(.4,2.48,4.56));
          float trace=smoothstep(.31,.83,max(pattern.r,pattern.g));
          float scan=st.x+st.y*.32-.66-.84*sin(t*4.);
          float flash=streak(scan,.033)+.4*streak(scan-.08,.16);
          float lane=abs(fract((st.x+st.y)*2.5-time*.43-progress*9.)-.5);
          col=pattern*(.48+film*.76);
          emit+=pattern*(.16+.86*flash+trace*streak(lane,.048)*1.3);
          emit+=vec3(.03,.37,.76)*flash*(.08+trace*.73);
          metal=.76;
          rough=.28;
          #ifdef CHIP_MICRO
            microDie(localUV,uvBase,pattern,time+progress*8.,col,emit,rough);
          #endif
        }
        if(mode==5) {
          float x=fract(st.y*.8+props.w-time*.86-progress*4.+.5)-.5;
          float h=min(st.y,1.-st.y);
          float core=smoothstep(.116,.129,h);
          emit=col*((.13+8.8*streak(x,.085))*core+1.6*streak(h-.072,.007));
          vec3 plating=mix(vec3(.8,.47,.19),vec3(.61,.67,.76),step(.089,h));
          col=mix(plating*(1.-.71*streak(h-.043,.006)),col*.19,core);
        }
      #endif

      float lit=visibility(n);
      vec3 key=normalize(vec3(-4.,8.,3.));
      vec3 refl=reflect(-V,n);
      float fresnel=pow(1.-sat(dot(V,n)),3.);
      float diff=sat(dot(n,key))*lit;
      float soft=1.-rough;
      float horizon=pow(sat(1.-abs(refl.y)),3.);
      // Long studio luminaires: blue edge, warm key and a travelling reflection.
      vec3 keyStrip=normalize(vec3(-.65+.35*sweep,.77,-.53));
      float band=streak(dot(refl,normalize(vec3(1.,.02,.52)))-.45*sweep,.042+.18*rough);
      float panel=bump(refl,keyStrip,12.+soft*34.);
      float rim=bump(refl,vec3(.85,.28,-.58),14.+36.*soft);
      vec3 env=vec3(.091,.155,.265)*(.48+.52*n.y);
      env+=vec3(.35,.63,1.)*(panel*.92+.12*horizon);
      env+=vec3(1.,.47,.17)*(rim*1.36+.085*horizon);
      env+=vec3(.89,.93,1.)*(band*.37+1.1*bump(refl,key,44.)*lit)*sat(refl.y+.28);
      env+=vec3(.6,.25,.12)*bump(refl,vec3(-1.,.09,.57),19.);
      float local=1.-smoothstep(2.,7.,distanceXZ);
      float ao=.45+.55*lit;
      vec3 base=col*(.34+.13*n.y+.75*diff+.10*local)*(.63+.37*lit);
      vec3 tint=mix(vec3(1.),col*1.3+.11,metal);
      // Reflections from the side softboxes describe the thin cylindrical
      // contacts, rolled solder joints and the bevel of the anodized case.
      float edgeLight=streak(dot(refl,normalize(vec3(.96,.06,.26)))+.34,.035+.081*rough);
      float sideLight=streak(refl.x-.59,.061+.068*rough);
      float polished=soft*metal*(1.-die*.84);
      float bevel=1.-smoothstep(.46,1.,abs(n.y));
      env+=polished*(vec3(1.22,.89,.52)*edgeLight+vec3(.55,.86,1.36)*sideLight)*
        (.056+2.*bevel)*(.31+.69*sat(refl.y+.4));
      env+=vec3(.53,.71,.94)*streak(refl.y-.13,.052+.11*rough)*bevel*polished;
      // A narrow light behind the fixture glances off the edges of the
      // socket, threads and bond loops. An opposing warm bounce picks up
      // the rolled edges on the camera side as the package turns.
      float grazing=smoothstep(.055,.48,1.-abs(n.y));
      float rail=streak(refl.z+.76,.067+rough*.15)*sat(.86+refl.y);
      float fill=streak(refl.z-.54,.086+.15*rough)*sat(.66+refl.y);
      env+=grazing*polished*(vec3(.39,.81,1.51)*rail+vec3(1.34,.59,.16)*fill);
      #ifndef TRACK
        if (mode==3 || mode==7) {
          // The broad softbox moves across the brushed cap at a shallow
          // angle. Its edge separates the gold chamfers from the flat face.
          float pos=dot(materialPoint.xz,vec2(.92,.46))+1.1*V.x+.7*V.z;
          float u=pos-1.85*sin(.43*time+progress*16.-.42);
          float wash=streak(u,.58)+.3*streak(u-.64,.1);
          env+=vec3(.17,.54,1.)*wash*(.68+brushing*.74);
          env+=vec3(1.3,.85,.52)*streak(u+.42,.055)*grazing;
          base*=.89+.11*smoothstep(.15,1.4,abs(u));
        }
      #endif
      base+=env*tint*(.28+.82*metal+fresnel)*(.98-.66*rough)*ao*(1.-.85*onBoard)*(1.-.45*die);
      base+=vec3(.22,.38,.62)*fresnel*soft*(1.-onBoard);
      base+=vec3(.034,.105,.20)*max(0.,-n.z)*local;
      base+=vec3(.19,.062,.018)*max(0.,n.z)*local*(.81+.52*ignition);
      base+=vec3(.25,.085,.018)*burst*local;
      float flicker=.65+.35*cos(time*4.6+props.w*6.28+2.*P.x+progress*19.);
      emit+=paint.rgb*props.y*(1.08+2.46*flicker+ignition+wave*3.);
      vec3 hdr=base*(1.-.32*die)*(1.-.83*engraving)+emit;
      // Raking lights on opposite edges of the socket pick out each
      // stepped ridge. A soft reflection falls on the board behind it.
      float shoulder=max(abs(P.x),abs(P.z));
      float ring=streak(shoulder-2.02,.51);
      float backlight=sat(-.47*P.x-.35*P.z+.3);
      vec3 edgeTint=mix(vec3(1.,.285,.053),vec3(.035,.55,1.),backlight);
      hdr+=edgeTint*ring*(.053+.26*bevel+.55*fresnel)*(.48+.9*metal)*(.63+.55*lit);
      hdr+=vec3(.008,.044,.083)*streak(P.z+3.6,1.76)*streak(P.x+1.7,3.)*onBoard;
      float haze=smoothstep(4.,13.,distanceXZ);
      hdr=mix(hdr,vec3(.008,.017,.036),haze*.98);
      // Keep the moving subject crisp. Let the board fall into the blue
      // distance behind it, even looking straight down at a chiplet.
      float isolation=inspection.x*subject;
      float away=inspection.x*(1.-subject);
      // Sweep light across exposed copper contacts, alternating cool signal
      // lines with warm reflections from the heat spreader.
      float copper=smoothstep(.16,.38,paint.r-paint.b)*isolation;
      float bandPos=dot(P.xz,vec2(.88,.47))-4.6*sin(time*.87+progress*19.);
      hdr*=mix(vec3(1.),vec3(.97,.77,.52),copper);
      vec3 strip=mix(vec3(.035,.51,1.),vec3(1.,.36,.036),smoothstep(2.7,3.8,inspection.y));
      hdr+=strip*(1.87*streak(bandPos,.155)+.42*streak(bandPos,.52))*copper;
      hdr=mix(hdr,vec3(.004,.011,.028)+hdr*.09,away);
      hdr*=1.+.083*isolation;
      float focus=length(eye-P)-lens.z;
      float blur=smoothstep(lens.w+.33,lens.w+4.15,abs(focus))*(1.-isolation);
      blur=max(blur,away*.91);
      pixel=vec4(hdr/(hdr+1.),blur);
    }
  `;

  const triangle=head+`
    out vec2 uv;
    void main() {
      uv=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));
      gl_Position=vec4(uv*2.-1.,0.,1.);
    }
  `;
  const bright=head+`
    uniform sampler2D image;
    uniform highp sampler2D cameraDepth;
    uniform vec4 lens;
    in vec2 uv;
    out vec4 pixel;
    float depthAt(vec2 pos) {
      // Invert the same 1..100 perspective projection used by project().
      return 100./(100.-99.*textureLod(cameraDepth,pos,0.).r);
    }
    float horizon(float d,float radius) {
      return d*inversesqrt(d*d+radius*radius)*(1.-smoothstep(.085,.59,abs(d)));
    }
    // Opposite probes cancel on a flat inclined plane. A raised pin, a seam
    // or a recessed copper channel occludes part of the local hemisphere.
    float pairOcclusion(vec2 pos,vec2 dir,float z,float radius) {
      float d1=z-depthAt(pos+dir),d2=z-depthAt(pos-dir);
      return max(0.,horizon(d1,radius)+horizon(d2,radius)-.08);
    }
    float contact() {
      vec2 texel=1./vec2(textureSize(cameraDepth,0));
      vec2 pos=(floor(uv/texel)+.5)*texel;
      float z=depthAt(pos);
      float size=2.*z*texel.y/lens.y;
      // When adjacent samples differ by less than a 24-bit depth step,
      // the depth staircase would cast horizontal bars on a flat surface.
      float confidence=smoothstep(1.,5.,size*16777216./(z*z));
      if (confidence==0.) return 0.;
      float nearContact=pairOcclusion(pos,vec2(3.,0.)*texel,z,3.*size)
                       +pairOcclusion(pos,vec2(0.,3.)*texel,z,3.*size);
      float middle=pairOcclusion(pos,vec2(6.,6.)*texel,z,8.5*size)
                  +pairOcclusion(pos,vec2(6.,-6.)*texel,z,8.5*size);
      float farContact=pairOcclusion(pos,vec2(17.,4.)*texel,z,17.5*size)
                      +pairOcclusion(pos,vec2(-4.,17.)*texel,z,17.5*size);
      float broad=pairOcclusion(pos,vec2(27.,-18.)*texel,z,32.5*size)
                 +pairOcclusion(pos,vec2(18.,27.)*texel,z,32.5*size);
      return confidence*min(.70,.182*nearContact+.17*middle+.135*farContact+.088*broad);
    }
    void main() {
      vec3 hi=textureLod(image,uv,1.).rgb;
      vec3 energy=hi/max(vec3(.03),1.-hi);
      float strength=smoothstep(.98,1.86,max(max(energy.r,energy.g),energy.b));
      pixel=vec4(energy*strength*.36,contact());
    }
  `;
  const grade=head+`
    uniform sampler2D image, highlights;
    uniform vec4 light;
    uniform vec2 viewport;
    uniform vec4 filmWindow;
    uniform vec2 inspection;
    uniform float minLod;
    uniform bool antialiased;
    in vec2 uv;
    out vec4 pixel;
    float intensity(vec3 c) {return dot(c,vec3(.27,.64,.09));}
    vec3 resolve(vec3 data) {
      // Smooth only across a detected stair step, following its tangent.
      // Preserve the bright centers of subpixel traces and engraved type.
      vec2 stepUV=1./vec2(textureSize(image,0));
      float l=intensity(textureLod(image,uv-vec2(stepUV.x,0.),0.).rgb);
      float r=intensity(textureLod(image,uv+vec2(stepUV.x,0.),0.).rgb);
      float b=intensity(textureLod(image,uv-vec2(0.,stepUV.y),0.).rgb);
      float t=intensity(textureLod(image,uv+vec2(0.,stepUV.y),0.).rgb);
      vec2 tangent=vec2(t-b,l-r);
      float contrast=length(tangent);
      vec2 along=stepUV*1.24*tangent/max(contrast,.001);
      vec3 blend=.5*(textureLod(image,uv+along,0.).rgb+textureLod(image,uv-along,0.).rgb);
      return mix(data,blend,.52*smoothstep(.048,.212,contrast));
    }
    void main() {
      float coc=textureLod(image,uv,0.).a;
      float lod=max(minLod,coc*4.32);
      vec3 data=textureLod(image,uv,lod).rgb;
      if(!antialiased && lod<.62) data=mix(resolve(data),data,smoothstep(.05,.62,lod));
      vec3 low=textureLod(image,uv,lod+1.55).rgb;
      vec3 detail=clamp((data-low)*.205,vec3(-.032),vec3(.042));
      data=max(vec3(0.),data+detail*(1.-coc));
      vec3 hdr=data/max(vec3(.025),1.-data);
      float occlusion=textureLod(highlights,uv,.79).a;
      hdr*=1.-occlusion*.89;
      vec3 glow=textureLod(highlights,uv,1.36).rgb*.55+
                textureLod(highlights,uv,3.36).rgb*.74+
                textureLod(highlights,uv,5.12).rgb*1.04+
                textureLod(highlights,uv,6.8).rgb*1.14;
      hdr+=glow*.64;
      vec2 filmUV=uv*filmWindow.xy+filmWindow.zw;
      vec2 screen=(filmUV-.5)/viewport;
      float vignette=1.-smoothstep(.14,.78,length(screen))*.72;
      // A shaft of cool backlight gives depth to the gap above the board.
      float rising=smoothstep(.04,.12,light.y)*(1.-smoothstep(.88,.94,light.y));
      vec2 shaft=(screen-vec2(.06,.37))*vec2(2.7,3.2);
      hdr+=vec3(.012,.114,.192)*exp(-dot(shaft,shaft))*rising;
      vec2 bounce=(screen-vec2(.11,-.06))*vec2(2.8,2.3);
      hdr+=vec3(.01,.047,.068)*exp(-dot(bounce,bounce))*inspection.x;
      vec2 pool=(screen-vec2(.29,-.36))*vec2(3.3,4.3);
      hdr+=vec3(.16,.048,.012)*exp(-dot(pool,pool))*rising;
      hdr*=vignette;
      // Highlight shoulder leaves room for the live copper and optical bloom.
      vec3 mapped=hdr/(.665+hdr*.83);
      mapped=pow(max(mapped,vec3(0.)),vec3(1.21));
      mapped=mix(vec3(intensity(mapped)),mapped,1.14);
      vec2 coord=gl_FragCoord.xy+round(filmWindow.zw*vec2(textureSize(image,0))/filmWindow.xy);
      float grain=fract(52.982*fract(dot(coord,vec2(.06711,.005837))))-.5;
      pixel=vec4(mapped+grain*.006,1.);
    }
  `;

  window.ChipShaders = {
    solid, wire, triangle, bright, grade,
    shade:head+material, traces:head+'#define TRACK\n'+material,
    depth:head+'void main(){}'
  };
})();
