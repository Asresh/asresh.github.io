/* Procedural detail below the resolution of chip-die.js. All levels use
   the original die UVs, even when a bank lifts away from its carrier. */
window.ChipMicro = `
  #define CHIP_MICRO

  float microEdge(float distanceToEdge,float pixelSize) {
    return 1.-smoothstep(-.64*pixelSize,.64*pixelSize,distanceToEdge);
  }

  // Repeatable lane assignments with integer hashing so adjacent tiles of
  // a large still agree on every via and every bend.
  float microSeed(vec2 id) {
    uvec2 k=uvec2(ivec2(id));
    uint v=(k.x*1597334677u)^(k.y*3812015801u);
    v=(v^(v>>16u))*2246822519u;
    return float(v^(v>>13u))*(1./4294967296.);
  }

  // Complementary diffusion regions in a row of cells. A gate crosses
  // each pair. The two rows share alternating supply and return rails.
  vec3 microCells(vec2 p,vec2 base,float px,float t,vec3 tint) {
    vec2 id=floor(p)+base;
    vec2 q=fract(p)-.5;
    float seed=microSeed(vec2(floor(id.x*.25),id.y));
    float state=smoothstep(.06,.94,.5+.5*sin(seed*17.+t*1.85));
    vec2 a=abs(q);
    float scale=1.-smoothstep(.018,.09,px);
    float pm=step(0.,q.y);
    float side=mod(id.y+pm,2.);
    vec3 wells=mix(vec3(.014,.26,.38),vec3(.42,.107,.021),side);
    float diffusion=microEdge(abs(a.y-.22)-.137,px);
    vec3 field=vec3(.009,.024,.061)+.14*tint;
    vec3 c=mix(field,wells*(.54+state*.52)+tint*.19,diffusion);
    // Three fins run through each source, channel and drain.
    float fin=microEdge(abs(fract((a.y-.22)*12.+.5)-.5)-.21,px*12.);
    c*=1.+diffusion*(fin-.55)*.69*scale;
    float gate=microEdge(.41-a.x,px)*microEdge(a.y-.39,px);
    c=mix(c,vec3(.48,.68,.82),gate);
    float spacer=microEdge(.476-a.x,px)*microEdge(a.y-.386,px);
    c*=1.-.7*spacer;
    float contact=max(a.x-.17,abs(a.y-.22)-.08);
    float link=step(.44,microSeed(id));
    float tap=mix(.22-a.y,a.y-.22,link);
    vec3 gold=vec3(.99,.67,.34);
    c=mix(c,gold*.75,microEdge(max(tap,a.x-.078),px));
    c=mix(c,gold,microEdge(contact,px));
    c*=1.-.85*microEdge(contact+.022,px)*scale;
    c+=microEdge(contact+.048,px)*scale*mix(gold,vec3(.16,1.6,1.98),state*link);
    // Reveal individual contact plugs and the liner inside each pad.
    float fine=1.-smoothstep(.003,.014,px);
    if (fine>0.) {
      vec2 plug=vec2(abs(a.x-.075)-.0375,abs(a.y-.22));
      float radius=length(plug);
      float ring=microEdge(radius-.028,px);
      float bore=microEdge(radius-.019,px);
      vec3 lip=gold*(.66+14.*(plug.x-plug.y));
      vec3 core=mix(vec3(.04,.086,.14),vec3(.3,1.56,2.1),link*state*state);
      c=mix(c,mix(lip,core,bore),fine*ring);
      float oxide=microEdge(abs(a.x-.442)-.009,px)*microEdge(a.y-.38,px);
      c+=vec3(.21,.45,.67)*oxide*fine;
    }
    float strap=microEdge(.435-a.y,px);
    vec3 supply=mix(vec3(.98,.46,.12),vec3(.25,.67,.9),side);
    supply*=.56+.77*microEdge(abs(a.y-.451)-.011,px)*scale;
    return mix(c,supply,strap);
  }

  // A continuous copper route changes tracks in a 45-degree jog. The
  // upper metal runs across it and connects through selected via arrays.
  void microRoute(vec2 p,vec2 base,float px,float t,vec3 tint,float alpha,
                  inout vec3 col,inout vec3 emit) {
    vec2 id=floor(p)+base;
    vec2 q=fract(p)-.5;
    float row=microSeed(vec2(id.y,31.));
    float column=microSeed(vec2(81.,id.x));
    float block=p.x+floor(4.*row);
    float elbow=abs(mod(block,4.)-2.)-1.;
    float jog=step(.38,microSeed(vec2(floor(block*.25)+base.x*.25,id.y)));
    float y0=row<.5?-q.y:q.y;
    // Intersect the two horizontal half planes with the diagonal one.
    // All three traces keep a fixed pitch, even at the mitered corners.
    float y=max(y0-.16,min(y0+.16,(y0-elbow)*.7071));
    y=mix(y0-.16,y,jog);
    float gap=abs(y);
    // Collapse the two narrow guard traces into a single filtered band
    // as their separation falls below one pixel. This also keeps the
    // traveling highlight from sparkling on subpixel wires.
    float pair=1.-smoothstep(.04,.12,px);
    float bus=mix(gap-.09,min(gap-.058,abs(gap-.135)-.023),pair);
    float x=abs(q.x);
    float crossbar=x-(column>.56?.076:.03);
    float via=step(.56,column)*step(.38,microSeed(id));
    float pad=max(x,gap);
    crossbar=min(crossbar,pad+.3-.412*via);
    float rail=microEdge(bus,px);
    float strap=microEdge(crossbar,px);
    float shade=microEdge(min(bus,crossbar)-.032,px);
    float bevel=1.-smoothstep(.009,.043,px);
    float ridge=microEdge(abs(mix(bus,crossbar,strap)+.01)-.006,px)*bevel;
    vec3 copper=vec3(1.07,.495,.132);
    vec3 silver=vec3(.39,.79,1.08);
    vec3 metal=mix(copper,silver,step(.49,row));
    metal=mix(metal,tint,.24)*(1.04+.35*cos(t*.77+id.y));
    metal*=mix(.67,1.,smoothstep(.012,.055,-bus));
    metal*=1.-.76*microEdge(crossbar-.052,px);
    metal=mix(metal,mix(silver,copper,column)*(.76+.72*smoothstep(-.015,.044,q.x)),strap);
    metal+=vec3(.88,.79,.67)*ridge;
    float polish=1.-smoothstep(.0015,.006,px);
    if (polish>0.) {
      float across=mix(y,q.x,strap);
      float lining=microEdge(abs(mix(bus,crossbar,strap)+.019)-.002,px);
      float cuts=cos(across*623.)*.043+cos(across*247.)*.067;
      metal*=1.+polish*(cuts-.44*lining);
    }
    float surface=max(rail,strap);
    vec3 plate=mix(col*.24,metal,surface);
    col=mix(col,plate,alpha*shade);
    emit*=1.-alpha*shade;

    // Moving charges share the same bent centerline and disappear under
    // an overpass. A plated opening lights up as the front reaches it.
    float dir=row<.5?-1.:1.;
    float signal=fract((p.x-dir*t*(1.2+row))*.17+fract(base.x*.17)+row*11.+.5)-.5;
    float head=streak(signal,.029);
    float tail=streak(signal+dir*.083,.086);
    float charge=(head+.37*tail)*min(1.,.082/px);
    vec3 hue=mix(vec3(.01,.61,1.),vec3(1.,.24,.014),step(.5,row));
    float track=microEdge(gap-.028,px);
    float halo=streak(gap,.123);
    emit+=alpha*(1.-strap)*charge*(hue*(4.8*track+.83*rail+.6*halo)+vec3(1.3)*track);
    if (via>0. && pad<.15) {
      vec2 r=abs(vec2(q.x,y))-.052;
      float hole=max(abs(r.x),abs(r.y));
      float cutout=microEdge(hole-.037,px)*bevel;
      float fill=microEdge(hole-.023,px);
      col=mix(col,mix(vec3(.006,.013,.025),copper*1.58,fill),cutout*alpha);
      if (polish>0.) {
        float radius=length(r);
        float rim=microEdge(abs(radius-.017)-.003,px);
        float opening=microEdge(radius-.012,px);
        col=mix(col,col*(1.-.83*opening)+vec3(1.,.78,.51)*rim,polish*alpha);
      }
      emit+=alpha*hue*charge*(.6+fill*4.)*cutout;
    }
  }

  void microDie(vec2 uv,vec2 origin,vec3 pattern,float t,inout vec3 col,
                inout vec3 emit,inout float rough) {
    vec2 p=uv*2048.;
    // Each part's base is an exact multiple of 32. Apply it to the
    // integer IDs only, preserving subpixel accuracy on the local grid.
    vec2 base=origin*2048.;
    float px=max(.000125,max(length(dFdx(p)),length(dFdy(p))));
    if (px>=.6) return;
    // Open the passivation progressively. Reject higher frequencies until
    // the sampling footprint is small enough to see the next metal level.
    float outer=1.-smoothstep(.105,.6,px);
    float inner=1.-smoothstep(.013,.045,px);
    float cells=1.-smoothstep(.003,.019,px);
    vec3 tint=pattern*inversesqrt(.08+dot(pattern,pattern));
    col*=1.-outer*.34;
    emit*=1.-outer*.62;
    // Closely spaced lines of dummy metal fill show through between
    // routes until the underlying devices come into focus.
    float fill=(1.-smoothstep(.054,.22,px))*(1.-cells);
    vec2 marks=abs(fract(p*vec2(.5,3.))-.5);
    float strips=microEdge(max((marks.x-.44)*2.,(marks.y-.22)/3.),px);
    col*=1.+fill*(strips-.45)*.83;
    col+=fill*strips*vec3(.012,.039,.064);
    if (cells>0.) {
      col=mix(col,microCells(p*vec2(16.,8.),base*vec2(16.,8.),px*16.,t,tint),cells);
      emit*=1.-.9*cells;
    }
    if (inner>0.) {
      microRoute(p.yx*4.+.25,base.yx*4.,px*4.,t*.81,tint,inner,col,emit);
    }
    microRoute(p*.25,base*.25,px*.25,t,tint,outer*(1.-.86*inner),col,emit);
    rough=mix(rough,.206,outer);
  }
`;
