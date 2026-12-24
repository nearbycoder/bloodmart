"""Offline modelling tools for the night visitors. All inputs in metres.
Emit the same 38-byte jointed surface format as the character fitter.
"""
from pathlib import Path
import gzip
import struct
import numpy as np
from skimage.measure import marching_cubes
from scipy.spatial.transform import Rotation
from scipy.interpolate import CubicSpline
import meshoptimizer as mo

ROOT=Path(__file__).resolve().parents[2]


def norm(x):
    return x/np.maximum(np.linalg.norm(x,axis=-1,keepdims=True),1.e-9)


def clamp(x):
    return np.clip(x,0.,1.)


def ease(x,a,b):
    t=clamp((x-a)/(b-a))
    return t*t*(3.-2.*t)


def mix(a,b,k):
    x=np.asarray(k)[...,None]
    return np.asarray(a)*(1.-x)+np.asarray(b)*x


def tint(s):
    return np.array(list(bytes.fromhex(s.lstrip('#'))))/255.


def axis_normals(p,triangles):
    a,b,c=p[triangles].transpose(1,0,2)
    n=norm(np.cross(b-a,c-a))
    out=np.zeros_like(p)
    for k in range(3):
        np.add.at(out,triangles[:,k],n)
    return norm(out)


def simplify(p,t,limit,error=.006):
    if len(t)<=limit:
        return t.astype('i4')
    src=np.ascontiguousarray(t,dtype='u4').ravel()
    dst=np.empty_like(src)
    count=mo.simplify(dst,src,np.ascontiguousarray(p,dtype='f4'),target_index_count=limit*3,target_error=error)
    if count<3:
        return t
    return dst[:count].reshape(-1,3).astype('i4')


def field(bounds,resolution,fn,n):
    start,end=np.array(bounds)
    dims=np.ceil((end-start)/resolution).astype(int)
    p=np.ogrid[tuple(slice(0,size) for size in dims)]
    x,y,z=[np.array(q,dtype='f4')*resolution+c for q,c in zip(p,start)]
    distance=fn(x,y,z)
    v,t,_,_=marching_cubes(distance,0,spacing=(resolution,)*3,gradient_direction='ascent',allow_degenerate=False)
    v=v+start
    faces=simplify(v,t,n)
    # Winding of the marching surface is checked by its signed volume.
    a,b,c=v[faces].transpose(1,0,2)
    if (np.cross(a,b)*c).sum()<0:
        faces=faces[:,::-1].copy()
    ids,indices=np.unique(faces.ravel(),return_inverse=True)
    return v[ids],indices.reshape(-1,3)


def egg(x,y,z,center,radius):
    a=(x-center[0])/radius[0]
    b=(y-center[1])/radius[1]
    c=(z-center[2])/radius[2]
    return (np.sqrt(a*a+b*b+c*c)-1.)*min(radius)


def union(p,q,k):
    h=clamp(.5+.5*(q-p)/k)
    return q*(1.-h)+p*h-k*h*(1.-h)


def weights(x):
    return np.eye(16)[np.asarray(x,dtype=int)]


def ellipsoid(at,radius,rot=(0.,0.,0.),sides=15,rows=9):
    angles=np.linspace(0,2*np.pi,sides,endpoint=False)[None,:]
    arcs=np.linspace(-np.pi/2,np.pi/2,rows+1)[1:-1,None]
    y=np.repeat(np.sin(arcs),sides,axis=1)
    x=np.sin(angles)*np.cos(arcs)
    z=np.cos(angles)*np.cos(arcs)
    mid=np.stack([x.ravel(),y.ravel(),z.ravel()],axis=1)
    points=np.concatenate([[[0.,-1.,0.]],mid,[[0.,1.,0.]]])
    tri=[]
    for i in range(sides):
        a=i+1
        b=(i+1)%sides+1
        tri.append((0,b,a))
        for j in range(rows-2):
            tri.extend([(a,b,a+sides),(a+sides,b,b+sides)])
            a+=sides
            b+=sides
        tri.append((a,b,len(points)-1))
    return Rotation.from_euler('xyz',rot).apply(points*radius)+at,np.array(tri)


def tube(points,radii,length=14,sides=9,up=(0.,1.,0.)):
    knots=np.linspace(0.,1.,len(points))
    u=np.linspace(0.,1.,length)
    spline=CubicSpline(knots,points,axis=0)
    path=spline(u)
    tangent=norm(spline(u,1))
    a=norm(np.cross(tangent[0],up))
    radius=CubicSpline(knots,radii)(u)
    faces=[]
    p=[]
    for j,(center,dir) in enumerate(zip(path,tangent)):
        b=norm(np.cross(dir,a))
        a=norm(np.cross(b,dir))
        for i in range(sides):
            phi=i*2*np.pi/sides
            p.append(center+radius[j]*(a*np.cos(phi)+b*np.sin(phi)))
            if j:
                m=(j-1)*sides+i
                n=(j-1)*sides+(i+1)%sides
                faces.extend([(m,n,m+sides),(m+sides,n,n+sides)])
    return np.array(p),np.array(faces),np.repeat(u,sides)


class Model:
    def __init__(self,seed=1939):
        self.random=np.random.default_rng(seed)
        self.near=[]
        self.far=[]
        self.parts=[]
        self.count=0

    def add(self,p,t,c,bone,kind=23,n=None,far=.3,ao=1.,channels=None):
        v=len(p)
        if isinstance(c,str):
            c=tint(c)
        if n is None:
            n=axis_normals(p,t)
        if isinstance(bone,int):
            bone=weights(bone)
        if channels is None:
            channels=np.zeros((v,12))
        w=np.broadcast_to(bone,(v,16))
        rgba=np.column_stack([np.broadcast_to(c,(v,3)),np.broadcast_to(ao,(v,))])
        self.parts.append((p,n,rgba,w,np.full(v,kind),channels.reshape(v,12)))
        self.near.append(t+self.count)
        if far:
            self.far.append(simplify(p,t,max(6,round(len(t)*far)),.024)+self.count)
        self.count+=v

    def oval(self,at,radius,c,bone,kind=24,rot=(0.,0.,0.),sides=15,rows=9,far=.33):
        p,t=ellipsoid(at,radius,rot,sides,rows)
        self.add(p,t,c,bone,kind,far=far)
        return p,t

    def bristles(self,p,t,c,bone,direction,count,length=.009,n=None,mask=None):
        # Tapered clumps use the normal of the pelt and a soft three-way
        # interpolation at the root. Only the close mesh needs silhouette hair.
        if n is None: n=axis_normals(p,t)
        if mask is not None:t=t[mask]
        rng=self.random
        v=p[t]
        area=np.linalg.norm(np.cross(v[:,1]-v[:,0],v[:,2]-v[:,0]),axis=-1)
        sample=t[rng.choice(len(t),size=count,p=area/area.sum())]
        coords=rng.exponential(size=(count,3))
        coords/=coords.sum(axis=1,keepdims=True)
        def blend(q):
            return (q[sample]*coords[:,:,None]).sum(axis=1)
        root=blend(p)
        normal=norm(blend(n))
        vec=norm(blend(direction))
        tangent=norm(vec-normal*(normal*vec).sum(axis=1,keepdims=True))
        flow=norm(tangent+normal*rng.uniform(.29,.84,(count,1))+rng.normal(0,.14,(count,3)))
        width=norm(np.cross(tangent,normal))*rng.uniform(.00054,.00184,(count,1))
        base=root-normal*.00066
        end=base+flow*rng.uniform(length*.42,length*1.32,(count,1))
        pos=np.stack([base-width,base+width,end],axis=1).reshape(-1,3)
        tri=np.arange(3*count).reshape(-1,3)
        c=blend(c)*rng.uniform(.77,1.185,(count,1))
        rgb=np.stack([c*.895,c*.936,c*1.14],axis=1).reshape(-1,3)
        w=bone if isinstance(bone,int) else np.repeat(blend(bone),3,axis=0)
        self.add(pos,tri,rgb,w,25,n=np.repeat(normal,3,axis=0),far=0)

    def write(self,name):
        p,n,c,w,kind,extra=map(np.concatenate,zip(*self.parts))
        assert len(p)==self.count and self.count<=65535 and np.all(np.isfinite(p)) and np.all(np.isfinite(n))
        js=np.argsort(-w,axis=1,kind='stable')[:,:4]
        mix=np.take_along_axis(w,js,axis=1)
        mix=(mix/mix.sum(axis=1,keepdims=True)*255).round()
        mix[:,0]+=255-mix.sum(axis=1)
        body=np.zeros((len(p),38),dtype='u1')
        def put(start,value,dtype='u1'):
            data=np.ascontiguousarray(value,dtype=dtype).reshape(len(p),-1).view('u1')
            body[:,start:start+data.shape[1]]=data
        put(0,(p*15000).round(),'<i2')
        put(6,(n.clip(-1.,1.)*127).round(),'i1')
        put(9,kind)
        put(14,js)
        put(18,mix)
        put(22,(clamp(c)*255).round())
        put(26,np.clip(extra,-127,127).round(),'i1')
        near=np.concatenate(self.near)
        far=np.concatenate(self.far)
        doc=struct.pack('<4sIII',b'BMC1',len(p),near.size,far.size)+body.tobytes()+near.astype('<u2').tobytes()+far.astype('<u2').tobytes()
        data=gzip.compress(doc,mtime=0)
        (ROOT/('web/cast/'+name+'.bmc')).write_bytes(data)
        print(name+' vertices, near & far triangles, bytes',len(p),len(near),len(far),len(data))
