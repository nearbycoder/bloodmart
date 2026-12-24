// Optional, compact four-weight skeletal meshes. The bind data are immutable.
// Each frame thirteen sets of joint transforms occupy just 7,488 bytes.
import {pointInstances} from './meshes.js'
export const ACTOR_BLOCK=3
export const POSE_WORDS=13*144
export const SKIN_ATTRS=`
#ifdef SKINNED
layout(std140) uniform Cast { highp vec4 bones[468]; };
layout(location=7) in vec4 joints;
layout(location=8) in vec4 weights;
layout(location=9) in vec4 dyes;
layout(location=10) in vec3 blink;
layout(location=11) in vec3 talk;
layout(location=12) in vec3 smile;
layout(location=13) in vec3 frown;
out mediump vec4 v_dye;
out highp vec3 v_bind;
flat out mediump float v_kind;
#endif
`
export const SKIN_VERTEX=`
#ifdef SKINNED
  int slot = 36 * int(i_scale.w+0.5);
  vec4 mood = bones[slot + 32];
  vec3 rest = a_pos/15000.0 + (blink*mood.x + talk*mood.y + smile*mood.z + frown*mood.w)/5600.0;
  vec3 unit = a_normal.xyz/127.0;
  if (a_normal.w==16.) {
    // The hand islands repurpose the expression offsets for two finger
    // poses and the corresponding normals. Each pose uses the full offline
    // rig. There are no per-vertex trigonometric functions at runtime.
    float grip=clamp(sign(a_pos.x)*bones[slot+35].z,0.,1.)*2.;
    float a=1.-abs(1.-grip),b=max(0.,grip-1.);
    rest=a_pos/15000.+(a*blink+b*talk)/800.;
    unit=unit*(1.-a-b)+(a*smile+b*frown)/127.;
  }
  local = vec3(0.0);
  facing = vec3(0.0);
  for (int i=0; i<4; ++i) {
    if (weights[i] == 0.0) break;
    int j = slot+int(joints[i])*2;
    vec4 q = bones[j];
    local += weights[i] * (turn(q,rest)+bones[j+1].xyz);
    facing += weights[i] * turn(q,unit);
  }
  v_bind=rest;
  v_dye = dyes;
  v_kind = a_normal.w==16.?1.:a_normal.w;
  if (v_kind==3.0) {
    // Sclera and iris move together with the head. A small offset in the
    // tangent plane of the cornea gives independent glances between blinks.
    highp vec4 eye=bones[slot+34];
    highp vec2 center=vec2(sign(rest.x)*eye.x,eye.y-.00015);
    v_bind=vec3((rest.xy-center)*164.0-vec2(eye.w,bones[slot+35].x),sign(rest.x));
    v_bind.x+=v_bind.z*.038;
  }
  if ((v_kind == 2.0 && max(dyes.r,max(dyes.g,dyes.b))<0.995) || v_kind == 7.0 || v_kind==9.0)
    v_dye.rgb = i_tint.rgb;
#endif
`
export const SKIN_FRAGMENT=`
#ifdef SKINNED
in mediump vec4 v_dye;
in highp vec3 v_bind;
flat in mediump float v_kind;

float shallowNoise(highp vec2 xy) {
  highp vec3 a = fract(vec3(xy.xyx) * .1053);
  a += dot(a,a.yzx + 17.112);
  return fract((a.x + a.y) * a.z);
}

vec3 eyes(vec3 surface, vec3 n, vec3 v, vec3 dye) {
  highp vec2 at=v_bind.xy;
  float d=length(at);
  float aa=clamp(fwidth(d)*.48,.013,.21);
  float iris=1.0-smoothstep(.911-aa,.946+aa,d);
  float inner=1.0-smoothstep(.456-aa,.501+aa,d);
  float contour=1.0-.73*smoothstep(.738-aa,.891+aa,d);
  float light=1.0-smoothstep(-.27,1.08,at.y)*.53;
  float fibers=shallowNoise(floor(at/max(.07,d)*76.0));
  vec3 body=dye*(.785+.42*fibers+.48*(1.-smoothstep(.3,.91,d)));
  vec3 sclera=mix(vec3(.596,.567,.516),surface,.146);
  vec3 c=mix(sclera,body*contour,iris);
  c=mix(c,vec3(.008,.006,.011),inner)*light;
  // Reflections of a long ceiling lamp and a smaller till light.
  vec2 gl=at-vec2(-.266,.237);
  float strip=1.-smoothstep(.06,.145+aa,length(gl*vec2(.57,1.42)));
  float lamp=1.-smoothstep(.011,.065+aa,length(at-vec2(.216,-.213)));
  float sheen=pow(max(dot(n,normalize(v+vec3(-.25,.59,.38))),0.),62.);
  c+=vec3(.943,.969,1.0)*(strip*.97+lamp*.45+sheen*.13);
  return c;
}

vec3 wardrobe(vec3 surface, vec3 n, vec3 v) {
  float kind = v_kind;
  float occlusion = v_dye.a;
  vec3 dye = v_dye.rgb*v_dye.rgb;
  if(kind>=23.0) {
    float edge=1.-abs(dot(n,v));
    if (kind==23. || kind==25.) {
      // Undercoat, directional guard hairs and cool light along the contour.
      highp vec2 flank=vec2(abs(v_bind.x)-.417*v_bind.y+.83*v_bind.z,v_bind.y+.383*v_bind.z);
      float fiber=shallowNoise(floor(flank*vec2(1393.,226.)));
      float coarse=shallowNoise(floor(flank*vec2(448.,83.)));
      surface=dye*(.606+.487*fiber+.324*coarse);
      surface+=edge*edge*vec3(.073,.061,.054);
    } else if(kind==26.) {
      highp vec2 eye=(v_bind.xy-vec2(.043*sign(v_bind.x),.504))/.01214;
      float r=length(eye),aa=clamp(fwidth(r),.01,.27);
      float ring=shallowNoise(floor(eye/max(r,.04)*103.));
      vec3 brown=vec3(.116,.056,.025)*(.568+.574*ring);
      brown*=.51+.467*smoothstep(.0,.89,-eye.y);
      vec3 iris=mix(brown,vec3(.008,.004,.007),smoothstep(.85-aa,1.03+aa,r));
      surface=mix(vec3(.003,.002,.004),iris,smoothstep(.624-aa,.685+aa,r));
      float gl=pow(max(dot(n,normalize(v+vec3(-.47,.86,.377))),0.),143.);
      surface+=vec3(.023,.029,.034)*smoothstep(-.12,.87,eye.y);
      surface+=vec3(.86,.843,.782)*(1.-smoothstep(.071,.16+aa,length((eye-vec2(-.248,.283))*vec2(.61,1.27))));
      surface+=vec3(.412,.524,.604)*(1.-smoothstep(.018,.084+aa,length(eye-vec2(.38,.092))));
      surface+=vec3(.228,.242,.234)*gl;
    } else if(kind==27.) {
      float gl=pow(max(dot(n,normalize(v+vec3(-.36,.68,.42))),0.),83.);
      surface=dye+gl*vec3(.42,.412,.398)+edge*edge*.017;
      surface*=.73+.43*shallowNoise(floor(v_bind.xy*2650.));
    } else if(kind==28.) surface=dye*1.82;
    else surface=dye;
  } else if(kind>=17.0) {
    highp vec2 knit=v_bind.xz+v_bind.yy*vec2(.441,.329);
    float grain=shallowNoise(floor(knit*1282.));
    float finger=smoothstep(.39,.66,v_dye.g);
    float hide=smoothstep(.125,.615,v_dye.r)*(1.-finger);
    vec3 rubber=vec3(.022,.019,.033)*(.69+.75*grain);
    vec3 back=surface*(.791+.38*grain);
    float edge=pow(1.-abs(dot(v,n)),2.);
    if(kind==17.) {
      surface=mix(rubber,back,hide);
      surface+=vec3(.109,.091,.13)*edge;
    } else if(kind==18.) {
      surface=vec3(.023,.017,.029)*(.68+.67*grain+.164*sin(v_bind.z*3740.));
    } else if(kind==19.) {
      surface=vec3(.53,.02,.024)*(.87+.24*grain);
    } else if(kind==21.) {
      surface=vec3(.863,.628,.399);
    } else surface=vec3(.008,.008,.014);
  } else if(kind==1.0){
    // Diffuse wrap, cooler edge bounce and a broad sheen on the cheeks.
    float edge = pow(1.0-abs(dot(v,n)),2.0);
    float side = max(dot(n,vec3(-.73,.23,-.63)),0.0);
    surface *= dye*(vec3(1.05,.97,.90)+edge*vec3(.31,.15,.12));
    surface += side*vec3(.018,.034,.061);
    float under = max(0.0,-n.y);
    surface += vec3(.013,.005,.003)*under;
    float pore=shallowNoise(floor((v_bind.xy+v_bind.zz*vec2(.495,.711))*1928.));
    surface*=.952+.096*pore;
    surface += vec3(.016,.014,.008)*pow(max(dot(n,normalize(v+vec3(.5,.85,.44))),0.),21.);
  } else if(kind==9.0) {
    float stamp = smoothstep(.037, .13, max(max(surface.r,surface.g),surface.b));
    surface = mix(dye,surface,stamp*.89);
    surface *= .972+.028*cos(v_bind.y*740.0);
  } else if(kind==10.0) {
    vec2 stripe=abs(fract((v_bind.xy+v_bind.zy*.31)*10.4)-.5);
    vec2 plaid = smoothstep(.19,.22,stripe);
    surface *= vec3(3.2,.34,.26)*(.33+.67*plaid.x)*(.33+.67*plaid.y);
  } else if(kind==11.0) {
    highp vec2 shaft=vec2(v_bind.x+v_bind.z*.867+sin(v_bind.y*73.0)*.0009,v_bind.y);
    float grain = shallowNoise(floor(shaft*vec2(1519.,317.)));
    surface = dye*(.36+.86*grain)+vec3(.005);
  } else if(kind==14.0 || kind==15.0) {
    highp vec2 uv=v_bind.xy+v_bind.zz*vec2(.69,.731);
    float grain=shallowNoise(floor(uv*vec2(1158.,1211.)));
    float curls=shallowNoise(floor(uv*vec2(296.,320.)));
    surface=dye*(.45+.44*grain+.39*curls)+vec3(.004,.003,.004)*grain;
    occlusion=mix(.41,occlusion,.87);
  } else if(kind==12.0) {
    float knit = sin((v_bind.x*1340.0+v_bind.z*354.0));
    surface *= dye*(.85+.14*knit)+vec3(.009);
  } else if(kind==2.0 && min(dye.r,min(dye.g,dye.b))<.94){
    float luma = dot(surface,vec3(.24,.65,.11));
    surface = mix(surface, (.047+1.41*luma)*dye,.76);
  } else if(kind==3.0) {
    surface = eyes(surface,n,v,dye);
    occlusion=mix(occlusion,1.,.68);
  } else if(kind==4.0||kind==5.0||kind==13.0) {
    float luma = dot(surface, vec3(.29,.58,.13));
    surface = (0.18+3.26*luma)*dye+surface*0.128;
  } else surface *= dye;
  if(kind==8.0) surface+=vec3(.011,.031,.079)*pow(1.0-abs(dot(n,v)),2.0);
  return surface * occlusion;
}
#endif
`

export class SkinMesh {
  constructor(gl,instances){
    this.count=0
    this.type=gl.UNSIGNED_SHORT
    this.create(gl,instances)
  }
  create(gl,instances){
    this.vertexBuffer=gl.createBuffer()
    this.indexBuffer=gl.createBuffer()
    this.firsts=new Int32Array(instances.length)
    this.vaos=instances.map(buffer=>{
      const vao=gl.createVertexArray()
      gl.bindVertexArray(vao)
      gl.bindBuffer(gl.ARRAY_BUFFER,this.vertexBuffer)
      gl.vertexAttribPointer(0,3,gl.SHORT,false,38,0)
      gl.vertexAttribPointer(1,4,gl.BYTE,false,38,6)
      gl.vertexAttribPointer(2,2,gl.UNSIGNED_SHORT,true,38,10)
      gl.vertexAttribPointer(7,4,gl.UNSIGNED_BYTE,false,38,14)
      gl.vertexAttribPointer(8,4,gl.UNSIGNED_BYTE,true,38,18)
      gl.vertexAttribPointer(9,4,gl.UNSIGNED_BYTE,true,38,22)
      for(let j=0;j<4;j++)gl.vertexAttribPointer(10+j,3,gl.BYTE,false,38,26+3*j)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.indexBuffer)
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
      pointInstances(gl,0)
      for(let j=0;j<=13;j++)gl.enableVertexAttribArray(j)
      for(let j=3;j<=6;j++)gl.vertexAttribDivisor(j,1)
      return vao
    })
    gl.bindVertexArray(null)
    if(this.data)this.upload(gl)
  }
  set(gl,data,far) {
    const refresh=this.data!==data
    this.data=data
    this.far=far
    if(!data){this.count=0;return}
    this.count=far?data.far:data.near
    this.indexOffset=far?data.near*2:0
    if(refresh)this.upload(gl)
  }
  upload(gl) {
    gl.bindVertexArray(null)
    gl.bindBuffer(gl.ARRAY_BUFFER,this.vertexBuffer)
    gl.bufferData(gl.ARRAY_BUFFER,this.data.attributes,gl.STATIC_DRAW)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.indexBuffer)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,this.data.indices,gl.STATIC_DRAW)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null)
  }
  free(gl){
    for(const vao of this.vaos)gl.deleteVertexArray(vao)
    gl.deleteBuffer(this.vertexBuffer)
    gl.deleteBuffer(this.indexBuffer)
  }
}
