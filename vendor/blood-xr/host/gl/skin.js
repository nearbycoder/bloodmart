// Optional, compact four-weight skeletal meshes. The bind data are immutable.
// Each frame seven sets of joint transforms occupy just 4,032 bytes.
import {pointInstances} from './meshes.js'
export const ACTOR_BLOCK=3
export const POSE_WORDS=7*144
export const SKIN_ATTRS=`
#ifdef SKINNED
layout(std140) uniform Cast { highp vec4 bones[252]; };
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
  v_kind = a_normal.w;
  if ((v_kind == 2.0 && max(dyes.r,max(dyes.g,dyes.b))<0.995) || v_kind == 7.0 || v_kind==9.0)
    v_dye.rgb = i_tint.rgb;
#endif
`
export const SKIN_FRAGMENT=`
#ifdef SKINNED
in mediump vec4 v_dye;
in highp vec3 v_bind;
flat in mediump float v_kind;

vec3 wardrobe(vec3 surface, vec3 n, vec3 v) {
  float kind = v_kind;
  float occlusion = v_dye.a;
  vec3 dye = v_dye.rgb*v_dye.rgb;
  if(kind==1.0){
    // Diffuse wrap, cooler edge bounce and a broad sheen on the cheeks.
    float edge = pow(1.0-abs(dot(v,n)),2.0);
    float side = max(dot(n,vec3(-.73,.23,-.63)),0.0);
    surface *= dye*(vec3(1.05,.97,.90)+edge*vec3(.31,.15,.12));
    surface += side*vec3(.018,.034,.061);
    float under = max(0.0,-n.y);
    surface += vec3(.023,.009,.006)*under;
  } else if(kind==9.0) {
    float stamp = smoothstep(.037, .13, max(max(surface.r,surface.g),surface.b));
    surface = mix(dye,surface,stamp*.89);
    surface *= .972+.028*cos(v_bind.y*740.0);
  } else if(kind==10.0) {
    vec2 stripe=abs(fract((v_bind.xy+v_bind.zy*.31)*10.4)-.5);
    vec2 plaid = smoothstep(.19,.22,stripe);
    surface *= vec3(3.2,.34,.26)*(.33+.67*plaid.x)*(.33+.67*plaid.y);
  } else if(kind==11.0) {
    float grain = sin((v_bind.x*1293.0+v_bind.y*122.0+v_bind.z*571.0));
    surface *= dye*(.83+.28*grain)+vec3(.012);
  } else if(kind==12.0) {
    float knit = sin((v_bind.x*1340.0+v_bind.z*354.0));
    surface *= dye*(.85+.14*knit)+vec3(.009);
  } else if(kind==2.0 && min(dye.r,min(dye.g,dye.b))<.94){
    float luma = dot(surface,vec3(.24,.65,.11));
    surface = mix(surface, (.047+1.41*luma)*dye,.76);
  } else if(kind==3.0) {
    float glint = pow(max(0.0,dot(n,normalize(v+vec3(-.21,.75,.19)))),100.0);
    surface = surface*1.12+glint*vec3(2.2);
  } else if(kind==4.0||kind==5.0) {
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
