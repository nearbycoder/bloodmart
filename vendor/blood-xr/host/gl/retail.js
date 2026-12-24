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
    if (m_params.z == 4.0 || m_params.z == 9.0 || m_params.z == 12.0)
      v_uv = world.xz / (m_params.z == 9.0 ? 7.0 : 3.2);
#endif
  } else { v_store = world; }
#endif`;

export const RETAIL_FRAGMENT = `
#if SHADE == LIT
uniform highp sampler3D u_room;
uniform highp sampler3D u_counter;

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
  if (style == 9.0) {
    c = c * 0.16 + edge * 0.06*cool;
    highp float wave = sin(71.0*p.x+17.0*p.z)*0.03+sin(23.2*p.z)*0.06;
    c += rose * pow(max(0.0,cos(p.z*1.8+wave)),10.0)*0.30;
  }
  if (style == 5.0) {
    highp float streak = abs(fract((p.x+p.z+0.48*p.y+v.x*0.15)*0.72)-0.5);
    float stripe = 1.0-smoothstep(0.04,0.09,streak);
    c += cool*(0.21+edge*0.74)+vec3(stripe*0.48);
    alpha = min(0.58,alpha+0.10*stripe+0.23*edge);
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
