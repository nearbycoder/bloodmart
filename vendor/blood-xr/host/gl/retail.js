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
  vec3 sky=mix(vec3(.052,.07,.19),vec3(.73,.74,.86),sun);
  vec3 asphalt=surface*(.165+.47*sun)*(.62+.56*(1.-water));
  float lane=abs(p.x-shopFront.x+9.64);
  float street=1.-smoothstep(2.3,3.1,lane);
  asphalt*=1.-.58*street;
  float mark=1.-smoothstep(.027,.068,abs(p.x-shopFront.x+10.16));
  asphalt+=mark*vec3(.64,.41,.055)*step(.44,fract(p.z*.28))*(.22+.7*sun);
  vec3 image=mix(sky,facade*vec3(1.41,1.15,1.07),bay);
  vec3 color=asphalt+image*(.15+.59*edge)*(.08+water*.85);
  float lamp=max(0.,cos((p.z+2.72)*.76));
  color+=vec3(.078,.042,.02)*lamp*lamp*smoothstep(2.0,5.0,lane);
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
// Reflections of the fluorescent strips in a grid over the sales floor. The
// calculation is analytic, avoiding render-to-texture per eye on mobile GPUs.
float shopLamps(highp vec3 at, vec3 ray, float rough) {
  highp vec2 hit = at.xz + ray.xz * ((3.18 - at.y) / max(0.07,ray.y));
  highp vec2 q = abs(fract((hit + vec2(1.45,1.35)) / vec2(2.9,2.7)) - 0.5);
  vec2 f = vec2(0.06,0.035)*rough + 0.009;
  vec2 mask = 1.0 - smoothstep(vec2(0.22,0.026)-f,vec2(0.22,0.026)+f,q);
  return mask.x * mask.y * smoothstep(0.07,0.34,ray.y);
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
  float pool = max(0.0,cos(2.167*p.x)*.45+cos(2.327*p.z)*.55);
  float sides = smoothstep(1.36,4.6,abs(p.x));
  vec3 cool = vec3(0.26,0.58,1.0);
  vec3 warm = vec3(1.0,0.81,0.61);
  vec3 rose = vec3(1.0,0.055,0.025);
  // One small warm key at the register, blue case lights, red signage and
  // a row of ceiling lights. Light falloff stays local even after a teleport.
  float center = 1.0 / (1.0 + 0.58*dot(p.xz+vec2(0.0,0.67),p.xz+vec2(0.0,0.67)));
  float cooler = smoothstep(3.8,7.5,-p.z);
  vec3 rig = normalize(vec3(-0.42,0.88,0.52));
  float hemi = n.y * 0.5 + 0.5;
  vec3 key = mix(vec3(0.085,0.068,0.107),vec3(0.67,0.62,0.67),hemi);
  key += warm * (max(dot(rig,n)*0.88+0.12,0.0)*(1.08+pool*.57) + center*0.27);
  key += vec3(.11,.14,.24)*max(0.0,-n.x)*sides;
  key += warm*max(n.y,0.0)*pool*.47;
  key *= .82+center*.11+.17*pool;
  key += cool*cooler*.28;
  key += cool * (0.16+0.55*cooler) * max(dot(n,vec3(-0.72,0.18,-0.60)),0.0);
  key += (0.16 + edge*0.48)*rose*max(n.x,0.0);
  if (style == 2.0 || style == 16.0) {
    // Skin and cloth have a wide key, soft warm scatter and a cool edge.
    key += vec3(0.34,0.16,0.1) * (1.0-hemi) + vec3(0.2,0.43,0.8) * edge;
    key += vec3(.48,.14,.019)*pow(max(n.x,0.0),2.0);
  }
  float nearFloor = smoothstep(-0.1,0.60,p.y);
  vec3 c = base * key * mix(0.59,1.0,nearFloor);
  vec3 halfEye = normalize(rig+v);
  float gloss = pow(max(0.0,dot(halfEye,n)),mix(86.0,6.0,rough));
  float highlight = gloss * (1.0-rough)*(1.0-rough);
  c += warm * highlight * 0.52;
  if (style == 16.0) {
    float rim = edge * max(-n.x,0.0);
    c += vec3(.065,.21,.4)*rim+rose*edge*max(n.x,0.0)*.14;
    c += warm*pow(max(0.0,dot(halfEye,n)),65.0)*.049;
  }
  if (rough < 0.5 || style == 4.0 || style == 5.0) {
    float strips = shopLamps(p,bounce,rough);
    float shiny = (1.0-rough)*0.55;
    c += vec3(1.0,0.97,0.84) * strips * (0.13+edge*0.58+0.71*m_emissive.w) * shiny;
    float glint = pow(max(0.0,dot(normalize(vec3(.76,.42,.24)+v),n)),89.0);
    c += rose*glint*.42*shiny;
    c += (cool*max(0.0,-bounce.x)+rose*max(0.0,bounce.x))*(0.12*edge + 0.08*m_emissive.w);
  }
  if (style == 4.0) {
    // Polished vinyl. Glazing at shallow angles picks up the coolers.
    c *= 0.90 + 0.17*cos(p.x*2.17)*cos(p.z*2.327);
    c += cool*edge*0.19 + rose*0.06*smoothstep(0.55,0.94,edge);
  }
  if (style == 9.0) c = wetRoad(p,bounce,base,edge);
  if (style == 5.0) {
    highp float streak = abs(fract((p.x+p.z+0.48*p.y+v.x*0.15)*0.72)-0.5);
    float stripe = 1.0-smoothstep(0.04,0.09,streak);
    c += cool*(0.21+edge*0.74)+vec3(stripe*0.48);
    alpha = min(0.58,alpha+0.10*stripe+0.23*edge);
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
    float pool=1.-smoothstep(.22,1.4,abs(shopFront.x-p.x-.75));
    c*=vec3(1.14,.89,.7)*(.54+.83*lamp+.37*shopFront.w)+vec3(.15,.17,.32);
    c+=warm*pool*lamp*.067;
    c+=rose*edge*.09;
  }
  if (style == 12.0) c *= 0.68 + 0.53*max(0.0,cos(2.17*p.x)*cos(2.327*p.z));
  if (style == 6.0) c *= 1.10;
  if (style == 7.0) {
    c += base*(0.38+0.65*cooler);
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
  // A little reflected skyline on horizontal polished surfaces.
  if (style==1.0 && rough<.5) c+=cool*.026*edge;
  if (style==7.0) c+=warm*.021*edge;
  c *= vec3(1.026,1.0,.98);
  // The red light in the scanner is also a moving light for held items.
  highp vec3 d = e_lamp.xyz - p;
  float falloff = max(0.0,1.0-dot(d,d)*e_lamp.w);
  c += e_lamp_color.rgb * falloff*falloff * (base+0.035)*max(0.12,dot(n,normalize(d+vec3(0.0001))));
  return c;
}
#endif
`;
