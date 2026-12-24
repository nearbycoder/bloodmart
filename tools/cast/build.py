"""Export fitted, fully clothed meshes and Blood skeleton landmarks.

Run node tools/cast/source.mjs, node tools/cast/atlas.mjs, then this module.
No DCC, plugin, proprietary runtime, or external downloads during gameplay.
"""
import gzip
import json
import struct
import sys
from collections import defaultdict

import meshoptimizer as mo
import numpy as np
from scipy.spatial import cKDTree

from model import ROOT, RIG, FACE, BODY, HANDS, UV, TRI, BASE, WEIGHTS, JOINTS, PARENTS
from model import shape, anchor, rigid, fit, normals, clothing_parts
from accessories import wear
import groom
import fingers

ROLES = json.loads((ROOT/'tools/cast/roles.json').read_text())
INFO = json.loads((ROOT/'.work/atlas.json').read_text())
OUTPUT = ROOT/'web/cast'
# Position 0..5, normal 6..8, kind 9, UV 10..13, bones 14..17,
# weights 18..21, tint and cavity 22..25, expression offsets 26..37.
VERTEX_BYTES = 38


def reduce_faces(points, triangles, limit, error=.009):
    if len(triangles) <= limit:
        return triangles
    indices = triangles.astype(np.uint32).ravel()
    out = np.empty_like(indices)
    n = mo.simplify(out, indices, np.ascontiguousarray(points, dtype='f4'),
                    target_index_count=limit*3, target_error=error)
    return out[:n].reshape(-1, 3)


def chart(key, tex):
    cell = INFO['textures'][key]
    x, y, w, h = cell['rect']
    left, bottom, right, top = cell['uv']
    u, v = tex.T
    out = np.stack([x+w*((u-left)/(right-left)).clip(0,1),
                    1-y-h*((top-v)/(top-bottom)).clip(0,1)],axis=1)
    return out


def rgb(hexcolor):
    return np.array(list(bytes.fromhex(hexcolor[1:])), dtype=float)/255


class Model:
    def __init__(self):
        self.size = 0
        self.vertices = []
        self.indices = []
        self.far = []

    def piece(self, xyz, uv, tris, weights, morph, material, kind, limit, tint='#ffffff', normals_in=None):
        if len(tris) == 0:
            return
        if normals_in is None:
            normals_in = normals(xyz, tris[:,:,0])
        # Split at texture seams while sharing smoothed normals.
        pairs, idx = np.unique(tris.reshape(-1,2), axis=0, return_inverse=True)
        a, b = pairs.T
        at = xyz[a]
        indices = reduce_faces(at, idx.reshape(-1,3), limit)
        used, inverse = np.unique(indices.ravel(),return_inverse=True)
        shrink = inverse.reshape(-1,3)
        at = at[used]
        f = reduce_faces(at, shrink, max(22, int(limit*.26)), .041)
        self.indices.append(shrink+self.size)
        self.far.append(f+self.size)
        self.size += len(at)
        a, b = a[used], b[used]
        col = np.broadcast_to(rgb(tint), (len(a),3)).copy() if isinstance(tint,str) else tint[a]
        self.vertices.append((at, normals_in[a], chart(material,uv[b]), weights[a],
                              morph[a], np.full((len(a),1),kind), col))

    def solid(self, xyz, indices, tint, kind):
        self.piece(xyz, np.zeros((len(xyz),2)), np.stack([indices,indices],axis=2),
                   rigid(len(xyz),3), np.zeros((len(xyz),4,3)), 'flat', kind,
                   min(540,len(indices)),tint)

    def data(self):
        p,n,uv,weights,morph,kind,col = [np.concatenate(x) for x in zip(*self.vertices)]
        indices = np.concatenate(self.indices)
        lod = np.concatenate(self.far)
        assert self.size < 65535 and len(p) == self.size
        assert np.isfinite(p).all() and np.max(np.abs(p)) < 2.18
        # Approximate the amount of sky blocked by cloth folds, chin, hair,
        # glasses and the hat brim. Kept in the vertex stream to avoid a lightmap.
        graph = cKDTree(p)
        distance, idx = graph.query(p,k=36)
        toward = (p[idx]-p[:,None,:])/np.maximum(distance[:,:,None],.0001)
        dots = np.einsum('ijk,ik->ij',toward,n).clip(.0,1)
        shade = (1.-(dots*np.exp(-distance*38)).mean(1)*1.135).clip(.45,1)
        bone = np.argsort(-weights,axis=1,kind='stable')[:,:4]
        mixes = np.take_along_axis(weights,bone,axis=1)
        mixes[:,0] = np.where(mixes.sum(1)<.001,1,mixes[:,0])
        mixes = (mixes/mixes.sum(1,keepdims=True)*255).round()
        mixes[:,0] += 255-mixes.sum(1)
        packed = np.zeros((self.size,VERTEX_BYTES),dtype=np.uint8)
        def put(at, value, dtype='u1'):
            arr = np.ascontiguousarray(value,dtype=dtype).reshape(self.size,-1).view('u1')
            packed[:,at:at+arr.shape[1]]=arr
        put(0, (p*15000).round(),'<i2')
        put(6, (n.clip(-1,1)*127).round(),'i1')
        put(9,kind)
        put(10,(uv.clip(0,1)*65535).round(),'<u2')
        put(14,bone)
        put(18,mixes)
        put(22,(col.clip(0,1)*255).round())
        put(25,(shade*255).round())
        put(26,(morph*5600).round().clip(-127,127),'i1')
        header = struct.pack('<4sIII', b'BMC1', self.size, indices.size, lod.size)
        raw = header + packed.tobytes()+indices.astype('<u2').tobytes()+lod.astype('<u2').tobytes()
        return gzip.compress(raw, compresslevel=9, mtime=0), len(indices),len(lod)


def make(index):
    config = ROLES[index]
    body,age,ancestry,_,_,suit,hair,eyes,style = config
    staff = index>=len(INFO['people'])
    person = INFO['people'][index] if not staff else {
        'shirt':'#ce2638','hairColor':'#2b191a','skin':'#b57755',
        'height':[1.68,1.80,1.74,1.79][index-24],'accessories':[0,3,16,1][index-24]}
    frame, floor, scale, morph = shape(index,config,person['height'])
    def location(p):
        return (p-floor)*scale+[0,.015,0]
    xyz = location(frame)
    pose = np.array([anchor(xyz,RIG[j]['head']['cube_name']) for j in JOINTS])
    model = Model()
    eye = anchor(xyz, 'joint-l-eye')
    ceiling = xyz[:13380,1].max()
    skin_tint = np.array([1., .97, .91])
    if index in (0,6,8,13,14,16,18):
        skin_tint = np.array([.93, .799, .711])
    if index==15:
        skin_tint = np.array([.874,.85,.84])
    skip = np.zeros(len(BASE), dtype=bool)
    def attach(folder,name,kind,limit,paint='#ffffff',material=None):
        pos, uv, tris, weight, expression, mask = fit(frame,morph,folder,name)
        if folder=='clothes':
            skip[:] |= mask
        if kind==2:
            # A different dye on the upper garment, with original texture detail.
            high = pos[:,1] > .84
            paint = np.ones((len(pos),3))
            paint[high] = rgb(person['shirt'])
        placed = location(pos)
        if folder=='eyelashes':
            # Less mascara. Keep fitted roots and draw the longest tips in.
            tip = ((placed[:,2]-eye[2]-.014)*98.).clip(0,1)
            placed[:,1]+=(eye[1]-placed[:,1])*tip*.218
            placed[:,2]-=tip*.00168
        if name.startswith('shoes') and suit!='female_casualsuit02':
            # Socks should sit under denim, not poke through it while walking.
            # Each sock is a separate component from its shoe.
            sock = clothing_parts(placed,tris)>.163
            top = .139
            taper = ((placed[:,1]-.088)/.041).clip(0,1)
            taper = taper * sock
            for sign in [-1,1]:
                side = sock & (np.sign(placed[:,0])==sign)
                center = placed[side].mean(0)
                for ax in [0,2]:
                    placed[side,ax]-=(placed[side,ax]-center[ax])*.347*taper[side]
            placed[:,1]-=np.maximum(placed[:,1]-top,0)*.83*sock
        if folder=='hair':
            if style in ('cap','knit','fedora'):
                # Hair hidden under the hat cannot poke through the crown.
                ycut=eye[1]+(.032 if style=='knit' else .036)
                coverage = placed[:,1]-(placed[:,2]-eye[2])*.086
                tris=tris[(coverage[tris[:,:,0]].min(1)<ycut)]
                above=np.maximum(0,coverage-ycut+.012)
                placed[:,1]-=above*.77
                placed[:,2]-=above*.17
            if hair.startswith(('braid','bob','short03')):
                # Sweep the long fringe above the eyes. Keep it over the ears.
                fade = ((.086-np.abs(placed[:,0]))/.055).clip(0,1)
                fringe = ((placed[:,2]-eye[2]+.013)/.041).clip(0,1)
                placed[:,1]+=np.maximum(0,eye[1]+.036-placed[:,1])*(fade*fringe)
        if name=='fedora01':
            placed[:,1]+=.012
            placed[:,0]*=1.059
            placed[:,2]+=(placed[:,2]-eye[2]+.073)*.082
        if kind==2 and 'print'+str(index) in INFO['textures']:
            center = pos[tris[:,:,0]].mean(1)
            # Neckline, sleeves and hem belong to one component. A fixed
            # waist height cuts triangular notches into a bent shirt.
            upper = clothing_parts(pos,tris)[tris[:,0,0]]>3.0
            ref = anchor(frame,'joint-neck')[1]-1.88
            uv_tee = np.stack([pos[:,0]/2.53+.5, (pos[:,1]-ref)/2.47+.5], axis=1)
            front = upper & (center[:,2]>.36) & (np.abs(center[:,0])<1.56)
            split = np.repeat(tris[front,:,0,None],2,axis=2)
            plain = np.repeat(tris[upper & ~front,:,0,None],2,axis=2)
            fn = normals(placed,tris[:,:,0])
            model.piece(placed,uv_tee,split,weight,expression*scale,'print'+str(index),9,2370,person['shirt'],fn)
            model.piece(placed,uv_tee,plain,weight,expression*scale,'flat',7,1670,person['shirt'],fn)
            tris=tris[~upper]
            limit=2310
        if index==8 and kind==2: kind=10
        model.piece(placed,uv,tris,weight,expression*scale,material or name,kind,limit,paint)

    attach('clothes',suit,2,5200)
    attach('clothes',['shoes01','shoes02','shoes05'][index%3],6,1000)
    skin = age+'_'+ancestry+'_'+body
    ids = TRI[:,:,0]
    on_surface = ~np.all(skip[ids],axis=1)
    dye = np.broadcast_to(skin_tint,xyz.shape).copy()
    # Cool orbital shadows and warm cheeks, carried by the skin vertices.
    # Region sizes are in metres, so the washes stay close to the eyes.
    eye_dx = np.abs(xyz[:,0])-eye[0]
    eye_dy = xyz[:,1]-eye[1]
    eye_dz = xyz[:,2]-eye[2]-.008
    shades = np.exp(-((eye_dx/.024)**2+((eye_dy-.004)/.016)**2+(eye_dz/.018)**2))
    flush = np.exp(-(((eye_dx-.013)/.026)**2+((eye_dy+.023)/.019)**2+(eye_dz/.025)**2))
    dye*=1-shades[:,None]*[.056,.128,.122]
    dye*=1-flush[:,None]*[.0,.094,.087]
    core_n = normals(xyz,ids)
    # Only include the exposed head, neck, arms and hands. Omit all hidden
    # geometry underneath the wardrobe and shoes from both levels of detail.
    center = BASE[ids].mean(1)
    chest = (center[:,1]>4.57)|((np.abs(center[:,0])>1.74)&(center[:,1]>.83))
    # Include every exposed surface between shorts and socks. The fitting
    # masks cover the shoe cuff and hidden upper thigh. Keep both knees.
    lower = (xyz[ids].mean(1)[:,1]<.934)
    if suit=='female_casualsuit02':
        chest |= lower
    else:
        chest &= xyz[ids].mean(1)[:,1]>.755
    model.piece(xyz,UV,TRI[FACE],WEIGHTS,morph*scale,skin,1,5630,tint=dye,normals_in=core_n)
    flexion,grips=fingers.poses(xyz)
    model.piece(xyz,UV,TRI[HANDS & on_surface],WEIGHTS,flexion,skin+'/hands',16,2500,tint=dye,normals_in=core_n)
    tone = np.empty_like(UV)
    tone[:] = [.856,.529]
    model.piece(xyz,tone,TRI[BODY & chest & on_surface],WEIGHTS,morph*scale,skin,1,(3600 if suit=='female_casualsuit02' else 1550),tint=dye,normals_in=core_n)
    dark = ~BODY & ~FACE & ~HANDS & (center[:,1]>5.75)
    model.piece(xyz,UV,TRI[dark],WEIGHTS,morph*scale,'flat',6,390,'#421a1d',core_n)
    iris = dict(blue='#567b9a', brown='#765033', green='#6c8257', grey='#849093')[eyes]
    attach('eyes','high-poly',3,1740,iris,eyes)
    attach('teeth','teeth_base',6,508)
    attach('eyebrows','eyebrow005' if body=='female' else 'eyebrow001',5,250,person['hairColor'])
    attach('eyelashes','eyelashes01',13,428,person['hairColor'])
    if hair:
        groom.scalp(model.piece,xyz,eye,morph*scale,core_n,person,style)
        if hair=='afro01':
            groom.curls(model.piece,xyz,eye,person,index)
        else:
            attach('hair',hair,4,3220,person['hairColor'])
    if style=='fedora':
        attach('clothes','fedora01',6,1180)
    # A facial hair layer follows the lip and cheek topology and inherits all
    # expressions. Distance from the skin increases toward the tip of the chin.
    if person['accessories'] & 34:
        groom.beard(model.piece,xyz,eye,morph*scale,core_n,person)
    wear(model.solid,xyz,person,style,index)
    data,high,low = model.data()
    (OUTPUT/(str(index)+'.bmc')).write_bytes(data)
    return (pose,eye,grips), [model.size,high,low,len(data)]


def write_blood(poses):
    text = ['/// Generated by tools/cast/build.py. All bind landmarks are in metres.',
            'namespace bloodmart','',f'pub const ACTORS: u64 = {len(poses)}',
            'pub const PARENTS: [i32; 16] = ['+', '.join(map(str,PARENTS))+']',
            f'pub const ORIGINS: [f32; {len(poses)*48}] = [']
    for pose,_,_ in poses:
        for i in range(0,16,4):
            text.append('    '+', '.join(f'{p:.6f}' for p in pose[i:i+4].ravel())+',')
    text+= [']',f'pub const EYE_PIVOTS: [f32; {len(poses)*3}] = [']
    for _,eye,_ in poses:
        text.append('    '+', '.join(f'{p:.6f}' for p in eye)+',')
    text+= [']',f'pub const GRIP_PIVOTS: [f32; {len(poses)*6}] = [']
    for _,_,grips in poses:
        text.append('    '+', '.join(f'{p:.6f}' for p in grips.ravel())+',')
    text+= [']','']
    (ROOT/'game/cast.blood').write_text('\n'.join(text))


if __name__=='__main__':
    stats,poses=[],[]
    selected = list(map(int,sys.argv[1:])) or list(range(len(ROLES)))
    for i in selected:
        pose,diagnostics=make(i)
        poses.append(pose)
        stats.append(diagnostics)
        print(i,'vertices, near/far triangles and file bytes',diagnostics, flush=True)
    if len(selected)==len(ROLES):
        write_blood(poses)
        (OUTPUT/'models.json').write_text(json.dumps(stats,separators=(',',':'))+'\n')
