// Bloodmart material extension for Blood XR. The existing material UBO carries
// cols, rows, surface type and a marker. One atlas can be instanced with a
// different tile per product, without changing the renderer or its draw ABI.
export const RETAIL_VERTEX = `
#if SHADE == LIT || SHADE == UNLIT
  if (m_params.w == 73.0) {
    v_color.rgb = pow(max(v_color.rgb, vec3(0.0)), vec3(2.2));
    v_store = world;
#ifdef NEEDS_UV
    highp vec2 grid = m_params.xy;
    highp float cell = floor(i_scale.w + 0.5);
    highp vec2 block = vec2(mod(cell, grid.x), floor(cell / grid.x));
    // Insets protect the adjacent labels at oblique viewing angles.
    vec2 gutter = grid.x > 1.0 ? vec2(0.011) : vec2(0.0);
    v_uv = (block + mix(gutter, 1.0 - gutter, vec2(a_uv.x, 1.0 - a_uv.y))) / grid;
    if (m_params.z == 19.0) {
      v_uv = vec2((world.z+world.x)/1.20, -world.y/.80);
    }
    if (m_params.z == 23.0) v_uv = vec2(world.z+world.x, -world.y)/.46;
    if (m_params.z == 22.0) v_uv = (world.xz+world.y)/2.75;
    if (m_params.z == 4.0 || m_params.z == 9.0 || m_params.z == 12.0)
      v_uv = world.xz / (m_params.z == 9.0 ? 7.0 : 3.2);
#endif
  } else { v_store = world; }
#endif`;

export const RETAIL_FRAGMENT = `
#if SHADE == LIT
uniform highp sampler3D u_room;
uniform highp sampler3D u_counter;
uniform highp sampler2D u_facade;
layout(std140) uniform Outside {
  highp vec4 shopFront; // glass x, facade length, surface wetness, daylight
  highp vec4 colors;    // sign tint, store id
};

// Project the eye's reflected ray onto the fascia and windows. Only the
// reflection chart is baked. Parallax is independent per eye.
vec3 wetRoad(highp vec3 p, vec3 ray, vec3 surface, float edge) {
  float wet=shopFront.z;
  float sun=shopFront.w;
  float coarse=dot(surface,vec3(.29,.42,.29));
  float track=smoothstep(.045,.18,coarse);
  highp float puddle=.48+.24*sin(1.73*p.x+sin(p.z*4.27))+.28*cos(4.8*p.z+sin(3.03*p.x));
  float water=mix(.11,1.0,wet)*smoothstep(.05,.67,puddle+.37*track);
  float ripple=(track-.47)*.086+sin(p.z*95.+p.x*21.)*.009;
  highp float t=max(0.,shopFront.x-.65-p.x)/max(.09,ray.x);
  highp vec2 uv=vec2(1.-(2.46-p.z-t*ray.z)/(shopFront.y+.42),1.-(p.y+t*ray.y)/4.0);
  float along=smoothstep(-.16,.03,uv.x)*(1.-smoothstep(.97,1.1,uv.x));
  float bay=smoothstep(.02,.31,ray.x)*along*(1.-smoothstep(.9,1.13,uv.y))*smoothstep(-.11,.11,uv.y);
  vec2 offset=vec2(.18*ripple,ripple+.027*sin(p.z*37.)+.019*cos(41.*p.x));
  vec3 facade=textureLod(u_facade,clamp(uv+offset,.003,.997),1.5+(1.-water)*3.4).rgb;
  float flash=max(0.,e_top.r-.02);
  vec3 sky=mix(vec3(.052,.07,.19),vec3(.73,.74,.86),sun)+flash*vec3(.7,.8,1.1);
  vec3 asphalt=surface*(.165+.47*sun+flash*.8)*(.62+.56*(1.-water));
  float lane=abs(p.x-shopFront.x+9.64);
  float street=1.-smoothstep(2.3,3.1,lane);
  asphalt*=1.-.58*street;
  float mark=1.-smoothstep(.027,.068,abs(p.x-shopFront.x+10.16));
  asphalt+=mark*vec3(.64,.41,.055)*step(.44,fract(p.z*.28))*(.22+.7*sun);
  vec3 image=mix(sky,facade*vec3(1.41,1.15,1.07),bay);
  vec3 color=asphalt+image*(.15+.59*edge)*(.08+water*.85);
  float lamp=max(0.,cos((p.z+2.72)*.76));
  color+=vec3(.078,.042,.02)*lamp*lamp*smoothstep(2.0,5.0,lane);
  // Long streaks under the lamps across the lot, and red under the pole sign.
  vec2 heading=normalize(ray.xz+vec2(ripple*.5,ripple));
  float grazing=water*(1.-.75*sun)*(1.-smoothstep(.1,.75,ray.y));
  for(int i=0;i<3;i++) {
    highp vec2 to=vec2(shopFront.x-(i==2?7.05:8.66),i==0?-10.29:i==1?3.99:-8.62)-p.xz;
    highp float gone=length(to);
    float aim=max(0.,dot(heading,vec2(to/gone)));
    vec3 tint=i==2?vec3(.95,.07,.06):vec3(1.,.68,.30);
    float width=i==2?130.:700.;
    color+=tint*pow(aim,width)*grazing*(1.-smoothstep(.0,.9,abs(ray.y-(i==2?3.8:5.3)/gone)))*1.9;
    // And a pool on the ground itself.
    if(i<2) color+=surface*vec3(1.,.70,.36)*1.5*(1.-sun)/(1.+.32*gone*gone);
  }
  return color;
}

// The near sample anchors a machine to the worktop. The wider samples account
// for neighbouring fixtures and light arriving at an angle through their gaps.
float shopOcclusion(highp vec3 p, vec3 normal) {
  highp vec3 n = vec3(normal);
  highp vec3 cell = (p+vec3(2.0,-0.75,1.25))*vec3(.25,1.0,2.0/3.0);
  highp vec3 room = (p+vec3(10.0,.375,13.0))*vec3(.05,.25,.0625);
  vec3 center = abs(cell-.5);
  float nearZone = max(center.x,max(center.y,center.z));
  float ao;
  vec3 up = vec3(-.26,.84,.13);
  if(nearZone<.5) {
    highp vec3 dn = n*vec3(.00390625,.015625,1.0/96.0);
    highp vec3 du = up*vec3(.00390625,.015625,1.0/96.0);
    ao = textureLod(u_counter,cell+dn*1.14,1.0).r * .49;
    ao += textureLod(u_counter,cell+dn*2.68+du*1.1,2.0).r * .62;
    ao += textureLod(u_counter,cell+dn*3.75+du*4.48,3.0).r * .68;
    ao += textureLod(u_counter,cell+dn*5.72+du*10.2,4.0).r * .47;
  } else {
    highp vec3 dn = n*vec3(.00625,.03125,.0078125);
    highp vec3 du = up*vec3(.00625,.03125,.0078125);
    ao = textureLod(u_room,room+dn*1.02,1.0).r * .68;
    ao += textureLod(u_room,room+dn*1.4+du*1.65,2.0).r * .92;
    ao += textureLod(u_room,room+dn*3.14+du*4.72,3.0).r * .68;
  }
  return clamp(ao,0.0,.84);
}
// The ceiling fittings sit every 2.9 by 2.7 metres. An even number of columns
// straddles the middle of the room. Nothing hangs over the back wall.
highp vec2 underLamps(highp vec2 xz) {
  highp float columns=floor(-shopFront.x*.68966+.001);
  return vec2(xz.x+1.45*(1.-mod(columns,2.)),min(xz.y,1.35));
}
// Reflections of the tubes. The calculation is analytic, avoiding
// render-to-texture per eye on mobile GPUs.
float shopLamps(highp vec3 at, vec3 ray, float rough) {
  highp vec2 hit = underLamps(at.xz + ray.xz * ((3.18 - at.y) / max(0.07,ray.y)));
  highp vec2 q = abs(fract((hit + vec2(1.45,1.35)) / vec2(2.9,2.7)) - 0.5);
  vec2 f = vec2(0.06,0.055)*rough + 0.009;
  vec2 mask = 1.0 - smoothstep(vec2(0.25,0.055)-f,vec2(0.25,0.055)+f,q);
  return mask.x * mask.y * smoothstep(0.07,0.34,ray.y);
}
// Rain on the inside of nothing: beads that cling and drops that run, each a
// tiny lens with the neon on one side and the street lamps on the other.
// Returns the light in rgb and how much of the pane is water in a.
float speck(highp vec2 id) { return float(fract(sin(dot(mod(id,vec2(289.,211.)),vec2(12.9898,78.233)))*43758.5453)); }
vec4 rainPane(highp vec2 at, float wet) {
  highp vec2 g=vec2(at.x*19.,at.y*3.4);
  highp float column=floor(g.x);
  float a=speck(vec2(column,7.));
  // Runs come and go: a drop waits, then slides.
  highp float slide=e_lamp_color.w*(.08+.34*a);
  g.y+=a*9.+slide+.16*sin(6.283*slide);
  highp vec2 id=vec2(column,floor(g.y));
  float b=speck(id+vec2(3.,41.));
  vec2 q=vec2(fract(g))-.5;
  q.x+=.05*sin(at.y*31.+b*6.);
  vec2 off=q-vec2((b-.5)*.5,-.18);
  float shown=step(1.-.62*wet,b);
  float size=.10+.09*a;
  float body=(1.-smoothstep(size*.75,size,length(off*vec2(1.,4.6))))*shown;
  float tail=(1.-smoothstep(.02,.055,abs(off.x)))*smoothstep(0.,.05,off.y)*(1.-smoothstep(.1,.62,off.y))*shown*.34;
  highp vec2 fine=at*62.;
  float k=speck(floor(fine)+vec2(17.,5.));
  vec2 bead=vec2(fract(fine))-.5-vec2(k-.5,fract(k*7.3)-.5)*.5;
  float dot2=(1.-smoothstep(.09+.12*k,.15+.12*k,length(bead)))*step(1.-.42*wet,k);
  float keep=1.-smoothstep(.18,.62,fwidth(g.x));
  float keepFine=1.-smoothstep(.2,.7,fwidth(fine.x));
  vec2 lens=body>.02?off*vec2(1.,4.6)/size:bead*4.5;
  float glint=smoothstep(.15,.9,dot(lens,vec2(-.55,.75)));
  float under=smoothstep(.1,.95,dot(lens,vec2(.5,-.8)));
  vec3 light=vec3(.05,.07,.13)+max(0.,e_top.r-.02)*vec3(.8,.9,1.)+vec3(1.,.93,.82)*glint*1.1+vec3(1.,.42,.22)*under*.55;
  return vec4(light,clamp(max(body*keep,dot2*keepFine*.8),0.,1.)+tail*keep*.6);
}
// What polished vinyl sees along the ray: glowing cases with dark uprights,
// the lit soffit, and night behind the front glass. The coarse occupancy grid
// stands in for whatever is in the way.
vec3 shopMirror(highp vec3 p, vec3 ray) {
  highp float back=2.25-shopFront.y+1.08;
  highp float t=(back-p.z)/min(-.04,ray.z);
  highp vec2 hit=p.xy+ray.xy*t;
  float soft=.05+.05*min(t,6.);
  float ahead=smoothstep(.03,.2,-ray.z)*step(0.,t);
  float inside=1.-smoothstep(-.1,.35,abs(hit.x)+shopFront.x+.7);
  float glass=smoothstep(.12-soft,.12+soft,hit.y)*(1.-smoothstep(2.1-soft,2.1+soft,hit.y));
  float post=smoothstep(.37-soft,.5,abs(fract(hit.x*.9804)-.5));
  float soffit=smoothstep(2.4-soft,2.4+soft,hit.y)*(1.-smoothstep(2.98-soft,2.98+soft,hit.y));
  vec3 c=(vec3(.40,.78,1.)*glass*(1.-.8*post)*2.7+vec3(.72,.08,.06)*soffit*1.2)*inside*ahead;
  // Front windows, on the left as you stand at the till.
  highp float s=(shopFront.x-p.x)/min(-.04,ray.x);
  highp vec2 pane=vec2(p.z,p.y)+vec2(ray.z,ray.y)*s;
  float side=smoothstep(.05,.3,-ray.x)*step(0.,s);
  float open=smoothstep(.9,1.05,pane.y)*(1.-smoothstep(2.3,2.45,pane.y));
  c+=side*open*((mix(vec3(.05,.08,.21),vec3(.95,.97,1.),shopFront.w)+max(0.,e_top.r-.02)*vec3(.9,1.,1.3))+vec3(.8,.04,.07)*exp(-3.*(pane.x+2.56)*(pane.x+2.56)));
  highp vec3 cell=(p+ray*1.15+vec3(10.0,.375,13.0))*vec3(.05,.25,.0625);
  highp vec3 far=(p+ray*2.5+vec3(10.0,.375,13.0))*vec3(.05,.25,.0625);
  float clear=1.-clamp(2.2*max(textureLod(u_room,cell,2.).r,textureLod(u_room,far,2.).r),0.,1.);
  return c*clear;
}
vec3 retail(vec3 base, vec3 n, vec3 v, inout float alpha) {
  highp vec3 p = v_store;
  float style = m_params.z;
  float rough = m_info.w;
  vec3 bounce = reflect(-v,n);
  float facing = max(0.0,dot(n,v));
  float edge = (1.0-facing)*(1.0-facing);
  float power = max(0.035, e_sun_color.r * 0.5);
  float shadow = shopOcclusion(p,n);
  float day = shopFront.w;
  highp vec2 under = underLamps(p.xz)*vec2(2.16662,2.32711);
  vec2 across = sin(under), along = cos(under)*.5+.5;
  float pool = along.x*along.y;
  highp float back = p.z-(2.25-shopFront.y);
  vec3 cool = vec3(0.30,0.66,1.0);
  vec3 warm = vec3(1.0,0.81,0.61);
  vec3 rose = vec3(1.0,0.055,0.025);
  float center = 1.0 / (1.0 + 0.58*dot(p.xz+vec2(0.0,0.67),p.xz+vec2(0.0,0.67)));
  // Fridge light reaches about three metres into the room.
  float cooler = 1.-smoothstep(1.0,4.8,back);
  cooler *= cooler;
  float hemi = n.y * 0.5 + 0.5;
  // The nearest fitting overhead, leaning towards it between two.
  vec3 rig = normalize(vec3(-.62*across.x,1.0,-.62*across.y));
  float over = max(dot(rig,n)*.84+.16,0.0);
  vec3 key = mix(vec3(.085,.055,.085),vec3(.17,.18,.29),hemi);
  key += vec3(1.0,.87,.68)*over*(.42+1.5*pool);
  float flash = max(0.,e_top.r-.02);
  key += flash*vec3(.62,.75,1.05)*(.18+1.5*max(-n.x,0.))/(1.+.05*(p.x-shopFront.x)*(p.x-shopFront.x));
  key += day*vec3(.55,.6,.68)*(.3+.7*max(-n.x,0.))*(1.-smoothstep(0.,8.,p.x-shopFront.x));
  // A pendant over the till. It is what puts light on the customer's face.
  highp vec3 till = vec3(0.05,2.2,-.28)-p;
  highp float reach = dot(till,till);
  key += vec3(1.0,.80,.58)*(max(dot(n,normalize(till))*.8+.2,0.)*1.9/(1.+.95*reach));
  // Open cases throw cold light forward, and up under a chin.
  key += cool*cooler*(max(-n.z,0.)*2.1+max(n.y,0.)*.62+.34);
  // Red neon in the front window, amber heat lamps along the right-hand wall.
  highp float front = p.x-shopFront.x;
  highp vec2 neon = vec2(front,p.z+2.56);
  key += rose*(max(-n.x,0.)*1.7+.3)/(1.+.62*dot(neon,neon));
  highp vec2 deli = vec2(p.x+shopFront.x+.4,(p.z+2.6)*.62);
  key += vec3(1.,.52,.18)*(1.25*max(n.x*.7+n.y*.3+.2,0.))/(1.+1.2*dot(deli,deli));
  // The picture light over the regulars.
  highp vec2 board = vec2(p.x-.78,(p.y-1.85)*1.3);
  key += vec3(1.,.83,.58)*2.3*exp(-1.3*dot(board,board))*smoothstep(1.6,2.1,p.z)*max(.25,-n.z);
  if (style == 2.0 || style == 16.0) {
    // Skin and cloth have a wide key, soft warm scatter and a cool edge.
    // Light bleeds red through skin where it turns away from the lamp.
    float turn = dot(n,rig);
    key += vec3(.24,.115,.075)*(1.0-hemi) + vec3(.2,.43,.8)*edge*(.7+.8*cooler);
    key += vec3(.26,.075,.03)*exp(-7.*turn*turn);
    if (style == 16.0) key += (vec3(.13,.105,.095)+vec3(1.,.83,.64)*max(dot(n,normalize(till+vec3(0.,-.55,.2))),0.)*.75)/(.55+.4*reach);
  }
  float nearFloor = smoothstep(-0.1,0.60,p.y);
  vec3 c = base * key * mix(0.59,1.0,nearFloor);
  vec3 halfEye = normalize(rig+v);
  float gloss = pow(max(0.0,dot(halfEye,n)),mix(86.0,6.0,rough));
  float highlight = gloss * (1.0-rough)*(1.0-rough);
  c += warm * highlight * 0.52;
  if (style == 16.0) {
    // The cases behind them pick people out of a busy shop, and the pendant
    // leaves a soft sheen on foreheads, cheekbones and leather.
    float behind = smoothstep(-.45,.55,-n.z);
    c += (vec3(.10,.30,.50)*behind*(.45+.8*cooler)+rose*max(-n.x,0.)*.10)*edge*(.5+edge)*(base*2.+.18);
    float lit = max(0.0,dot(normalize(normalize(till)+v),n));
    c += warm*(pow(lit,22.0)*.085+pow(lit,90.0)*.09)/(.45+.6*reach);
  }
  if (rough < 0.5 && style != 4.0 || style == 5.0) {
    float strips = shopLamps(p,bounce,rough);
    float shiny = (1.0-rough)*0.55;
    c += vec3(1.0,0.97,0.84) * strips * (0.13+edge*0.58+0.71*m_emissive.w) * shiny;
    float glint = pow(max(0.0,dot(normalize(vec3(.76,.42,.24)+v),n)),89.0);
    c += rose*glint*.42*shiny;
    c += (cool*max(0.0,-bounce.x)+rose*max(0.0,bounce.x))*(0.12*edge + 0.08*m_emissive.w);
  }
  if (style == 4.0) {
    // Polished vinyl. Wear shows in the tiles, never in the grout, and rain
    // comes in on people's shoes.
    float polish = smoothstep(.10,.42,dot(base,vec3(.3,.5,.2)));
    float damp = shopFront.z*exp(-.9*front)*(1.-smoothstep(.6,3.2,abs(p.z+.72)));
    vec3 ray = normalize(bounce+vec3(sin(p.x*13.+p.z*3.),0.,cos(p.z*11.7-p.x*5.))*.011*(1.-damp));
    float sheen = (.085+.80*edge+.25*damp)*(.35+.65*polish);
    c *= 1.-.28*damp;
    c = c*(1.-.45*edge)+shopMirror(p,ray)*sheen;
    c += vec3(1.,.93,.78)*shopLamps(p,ray,1.1)*sheen*2.4;
  }
  if (style == 9.0) c = wetRoad(p,bounce,base,edge);
  if (style == 5.0) {
    highp float streak = abs(fract((p.x+p.z+0.48*p.y+v.x*0.15)*0.72)-0.5);
    float stripe = 1.0-smoothstep(0.04,0.09,streak);
    c = c*.45+cool*(0.07+edge*0.62)+vec3(stripe*0.40);
    alpha = min(0.58,alpha+0.10*stripe+0.23*edge);
    if (abs(front)<.3 && shopFront.z>.2) {
      vec4 rain = rainPane(p.zy,shopFront.z);
      c = mix(c,rain.rgb,min(1.,rain.a*1.3));
      alpha = max(alpha,rain.a*.78);
    }
  }
  if(style==21.0){
    highp float rib=(p.z+.6*p.x)*9.4;
    float detail=1.-smoothstep(.13,.58,fwidth(rib));
    float fold=smoothstep(.34,.497,abs(fract(rib)-.5))*detail;
    float lip=pow(1.-min(1.,abs(p.y-2.81)),8.);
    float center=1.-smoothstep(.075,.47,abs(p.y-3.22));
    c=base*vec3(1.57,1.25,1.23)*(.66+center*.78+.5*lip)*(1.-fold*.44);
    c+=base*(.14*detail*cos(6.283*rib));
    c+=vec3(.83,.156,.024)*lip;
  }
  if(style==19.0||style==22.0){
    float lamp=max(.0,cos(3.217*(p.z+1.017)));
    float spill=1.-smoothstep(.22,1.4,abs(shopFront.x-p.x-.75));
    c*=vec3(1.14,.89,.7)*(.54+.83*lamp+.37*shopFront.w)+vec3(.15,.17,.32);
    c+=warm*spill*lamp*.067;
    c+=rose*edge*.09;
  }
  if (style == 12.0) {
    // Light that came back up off the floor, and a halo round each fitting.
    c = base*(vec3(.085,.08,.125)+vec3(1.,.80,.55)*(pool*pool*.95)+cool*cooler*.5+vec3(.32,.035,.03)/(1.+.8*dot(neon,neon)));
  }
  if (style == 6.0) c *= 1.10;
  if (style == 7.0) {
    c += base*(.34+1.75*(1.-smoothstep(.9,1.3,back)));
    c += vec3(0.03,0.035,0.055)*pow(edge,3.0);
  }
  if (m_emissive.w > 0.5) {
    float horizon = smoothstep(0.1,0.22,abs(bounce.y));
    vec3 brushed = vec3(.077,.083,.13)*(.23+horizon*1.85);
    c = c*0.51 + brushed + 0.87*highlight;
  }
  if (style==24.0) {
    // Satin stainless. Anisotropic bands of room light follow the reflected
    // vector around the urns, hardware and nickel-plated rollers.
    float top=smoothstep(.14,.36,bounce.y);
    float floorLight=1.-smoothstep(-.69,-.065,bounce.y);
    float door=exp(-9.6*abs(bounce.z+.42))*smoothstep(.016,.44,-bounce.x);
    float ceiling=exp(-17.8*abs(bounce.y-.33));
    float rim=exp(-18.8*abs(bounce.y+.34));
    vec3 room=mix(vec3(.059,.043,.06),vec3(.41,.413,.442),top);
    room+=floorLight*vec3(.38,.29,.237)+door*cool*.37+warm*ceiling*1.02+warm*rim*.45;
    room+=vec3(.21,.17,.14)*pow(abs(sin(6.13*bounce.z)),6.);
    float grain=sin(1902.*p.y+35.*(p.x+p.z))*(1.-smoothstep(.001,.003,fwidth(p.y)));
    c=base*room*(1.04+grain*.054)+c*.30+highlight*.36;
  }
  if (style==25.0) c+=base*vec3(.79,.34,.06)+vec3(.15,.036,.003)*(1.-edge);
  if (style==26.0) {
    // Apertures fade into the smoky screen instead of aliasing at a distance.
    highp vec2 uv=p.zy*158.;
    float d=length(fract(uv)-.5);
    float net=1.-smoothstep(.19,.6,fwidth(uv.y));
    alpha=mix(.46,mix(.077,.879,smoothstep(.272,.397,d)),net);
  }
  if (style==27.0) {
    float crystal=sin(372.*p.x+491.*p.y)*sin(307.*p.z+498.*p.y);
    c+=base*(.65+.23*crystal)+vec3(.18,.111,.123)*edge;
    alpha=.62+.22*edge;
  }
  if (style==17.0 || style==18.0) {
    // A clear coat catches the sky, the light bars and neon across the road.
    float horizon=smoothstep(-.036,.71,bounce.y);
    vec3 street=mix(vec3(.012,.008,.015),vec3(.039,.078,.149)+vec3(.34,.48,.59)*shopFront.w,horizon);
    float stripe=exp(-25.0*abs(bounce.y-.18))*smoothstep(.25,.93,bounce.x);
    street+=rose*stripe*1.6+warm*exp(-48.0*abs(bounce.y-.25))*max(0.,bounce.x);
    street+=cool*.24*exp(-44.0*abs(bounce.y-.06));
    float window=style==18.0?1.0:0.0;
    float fresnel=(.06+.72*edge)*(.85+window);
    c=base*key*.91*(1.0-.58*window)+street*(.08+fresnel+.53*window);
    if(window>.0) {
      highp float t=abs(shopFront.x-p.x)/max(.09,abs(bounce.x));
      highp vec2 uv=vec2(1.-(2.46-p.z-t*bounce.z)/(shopFront.y+.42),1.-(p.y+t*bounce.y)/4.0);
      float bay=smoothstep(.09,.56,bounce.x)*step(.0,uv.y)*step(uv.y,1.)*step(.0,uv.x)*step(uv.x,1.);
      vec3 facade=textureLod(u_facade,clamp(uv,.003,.997),1.63).rgb;
      c=c*.67+facade*((.128+.183*edge)*bay)+.016*vec3(.44,.56,.75)*abs(sin(62.*p.y));
    }
    c+=warm*highlight*.52;
  }
  c *= power * (1.0-shadow*vec3(1.0,1.02,.94));
  // A photographic toe. Blacks settle and colours deepen without dimming labels.
  c *= (c+.012)/(c+(style==16.0?.026:.062));
  // A little reflected skyline on horizontal polished surfaces.
  if (style==1.0 && rough<.5) c+=cool*.026*edge;
  if (style==7.0) c+=warm*.021*edge;
  // The red light in the scanner is also a moving light for held items.
  highp vec3 d = e_lamp.xyz - p;
  float falloff = max(0.0,1.0-dot(d,d)*e_lamp.w);
  c += e_lamp_color.rgb * falloff*falloff * (base+0.035)*max(0.12,dot(n,normalize(d+vec3(0.0001))));
  return c;
}
#endif
`;
