// Voxel coverage of oriented fixtures at two scales. All three axes are in
// world space. This works behind the camera and in both eyes, with no shadow
// map pass in the XR frame. The R8 mip chain doubles as a low-pass filter.
export function voxelize(boxes,width,height,depth,rate,left,bottom,back) {
  const voxels=new Uint8Array(width*height*depth)
  const {abs,max,min,floor,ceil}=Math
  const cell=1/rate,ci=.5*cell
  for(let j=0;j<boxes.length;j+=10){
    const cx=boxes[j]-left,cy=boxes[j+1]-bottom,cz=boxes[j+2]-back
    const x=boxes[j+3],y=boxes[j+4],z=boxes[j+5],w=boxes[j+6]
    const u=boxes[j+7],v=boxes[j+8],s=boxes[j+9]
    if(u+v+s<cell*.62)continue
    // Columns of the rotation matrix, used to project world to box coordinates.
    const ax=1-2*(y*y+z*z),ay=2*(x*y+z*w),az=2*(x*z-y*w)
    const bx=2*(x*y-z*w),by=1-2*(x*x+z*z),bz=2*(z*y+x*w)
    const dx=2*(x*z+y*w),dy=2*(y*z-x*w),dz=1-2*(x*x+y*y)
    const ex=abs(ax)*u+abs(bx)*v+abs(dx)*s,ey=abs(ay)*u+abs(by)*v+abs(dy)*s,ez=abs(az)*u+abs(bz)*v+abs(dz)*s
    const x0=max(0,floor((cx-ex)*rate)),x1=min(width,ceil((cx+ex)*rate))
    const y0=max(0,floor((cy-ey)*rate)),y1=min(height,ceil((cy+ey)*rate))
    const z0=max(0,floor((cz-ez)*rate)),z1=min(depth,ceil((cz+ez)*rate))
    if(x1<=x0||y1<=y0||z1<=z0)continue
    for(let k=z0;k<z1;k++){
      const rz=k*cell+ci-cz
      for(let m=y0;m<y1;m++){
        const ry=m*cell+ci-cy
        let offset=(k*height+m)*width+x0
        const aa=ry*ay+rz*az,bb=ry*by+rz*bz,dd=ry*dy+rz*dz
        for(let n=x0;n<x1;n++,offset++){
          const rx=n*cell+ci-cx
          const inside=min(u-abs(rx*ax+aa),v-abs(rx*bx+bb),s-abs(rx*dx+dd))
          if(inside>-ci)voxels[offset]=max(voxels[offset],min(255,(inside*rate+.5)*255+.5))
        }
      }
    }
  }
  return {width,height,depth,voxels}
}
export class Occlusion {
  constructor(){
    this.volumes=[]
    this.handles=[]
  }
  bake(gl,boxes) {
    this.volumes=[
      voxelize(boxes,160,32,128,8,-10,-.375,-13),
      voxelize(boxes,256,64,96,64,-2,.75,-1.25)
    ]
    this.upload(gl)
  }
  upload(gl) {
    this.handles=[]
    this.volumes.forEach(({width,height,depth,voxels},i)=>{
      gl.activeTexture(gl.TEXTURE2+i)
      const t=this.handles[i]=gl.createTexture()
      gl.bindTexture(gl.TEXTURE_3D,t)
      gl.pixelStorei(gl.UNPACK_ALIGNMENT,1)
      gl.texStorage3D(gl.TEXTURE_3D,32-Math.clz32(Math.max(width,height,depth)),gl.R8,width,height,depth)
      gl.texSubImage3D(gl.TEXTURE_3D,0,0,0,0,width,height,depth,gl.RED,gl.UNSIGNED_BYTE,voxels)
      gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_NEAREST)
      for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])
        gl.texParameteri(gl.TEXTURE_3D,key,gl.CLAMP_TO_EDGE)
      gl.generateMipmap(gl.TEXTURE_3D)
    })
    gl.activeTexture(gl.TEXTURE0)
  }
  bind(gl) {
    for(let i=0;i<this.handles.length;i++){
      gl.activeTexture(gl.TEXTURE2+i)
      gl.bindTexture(gl.TEXTURE_3D,this.handles[i])
    }
  }
  reset(gl){
    for(const t of this.handles)gl.deleteTexture(t)
    this.handles=[]
    this.volumes=[]
  }
}
