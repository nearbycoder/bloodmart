"""Fitted hair volumes. Preserve the original mouth shapes and eyelids.
A signed cut on the fitted skin avoids the saw-tooth outlines of a triangle mask.
"""
import numpy as np
from model import TRI, FACE, WEIGHTS, normals, rigid


def contour(add, surface, offset, metric, expression, tint, kind, limit):
    """Clip a surface at metric zero, interpolating skin weights and movement."""
    faces = TRI[FACE, :, 0]
    mask = metric[faces] > 0
    kept = faces[mask.all(1)]
    border = faces[mask.any(1) & ~mask.all(1)]
    count = len(surface)
    cuts, edges, spans = {}, [], []
    polys = kept.tolist()
    for face in border:
        path = []
        for j in range(3):
            a,b = face[j-1],face[j]
            if (metric[a]>0)!=(metric[b]>0):
                edge = tuple(sorted((a,b)))
                if edge not in cuts:
                    cuts[edge] = count+len(edges)
                    edges.append([a,b])
                    spans.append(metric[a]/(metric[a]-metric[b]))
                path.append(cuts[edge])
            if metric[b]>0:
                path.append(b)
        for i in range(2,len(path)):
            polys.append([path[0],path[i-1],path[i]])
    faces = np.array(polys)
    a,b = np.array(edges).T
    def clip(data):
        f = np.array(spans).reshape((-1,)+(1,)*(data.ndim-1))
        return np.concatenate([data,data[a]*(1-f)+data[b]*f])
    pts = clip(surface)+clip(offset)
    uv = np.zeros((len(pts),2))
    norm = normals(pts,faces)
    add(pts,uv,np.repeat(faces[:,:,None],2,axis=2),clip(WEIGHTS),clip(expression),
        'flat',kind,limit,tint,norm)


def beard(add, xyz, eye, morph, normal, person):
    x,y,z=xyz.T
    lip=xyz[468,1]
    front=z-eye[2]
    side=np.abs(x)
    arc=(side/.035)**1.93
    v=y-lip
    top=.0118-.015*arc-.002*np.exp(-(x/.005)**2)
    floor=.0038-.014*arc-.0025*np.exp(-(x/.010)**2)
    # Taper the ends before they cross the crease at the corners of the mouth.
    edge=np.minimum.reduce([top-v,v-floor,.0355-side,front-.001])
    bulk=((lip-.004-y)/.038).clip(0,1)
    if person['accessories']&32:
        cheek=((side-.022)/.052).clip(0,1)
        jaw=np.minimum.reduce([.076-side,front+.067,.011-v+.019*cheek,
              y-lip+.075,-v-.017+.037*cheek**1.36])
        edge=np.maximum(edge,jaw)
    angle=1.73*np.sin(x*227)+.98*np.sin(x*488+y*326)+.67*np.sin(x*367+z*269)
    edge+=angle*.00046
    depth=.00115+(.00245+.010*bulk+.00045*angle)*np.sqrt((edge/.011).clip(0,1))
    push=normal*depth[:,None]
    push[:,1]-=.012*bulk**1.39
    contour(add,xyz,push,edge,morph,person['hairColor'],11,1540)


def scalp(add,xyz,eye,morph,normal,person,style):
    # A fitted dark underlayer stops bright skin showing between alpha-tested
    # wisps, even after a low-detail mesh swap.
    x,y,z=xyz.T
    top=xyz[:13380,1].max()
    back=xyz[:13380][xyz[:13380,1]>eye[1],2].min()
    centered=z-(eye[2]+back+.008)*.5
    angle=np.arctan2(abs(x),centered)
    boundary=np.interp(angle,[0,.40,.76,1.,1.22,1.42,1.66,1.85,2.45,np.pi],
                       [.067,.064,.052,.038,.009,.018,.012,-.008,-.038,-.041])
    edge=y-eye[1]-boundary*((top-eye[1])/.11)
    edge=np.minimum(edge,.079-np.abs(x))
    edge+=.00061*np.cos(x*400.)+.00043*np.sin(z*321.)
    depth=.0023+.0014*(edge/.009).clip(0,1)
    if style in ('knit','cap','fedora'):
        depth*=.49
    contour(add,xyz,normal*depth[:,None],edge,morph,person['hairColor'],14,1150)


def curls(add,points,eye,person,number):
    # Build a full silhouette and small overlapping curls along its outline.
    # The temple and brow follow each person's actual head rather than a wig
    # scaled to the same bounding box.
    rng=np.random.default_rng(9301+number)
    h=points[:13380,1].max()-eye[1]
    high=points[:13380][points[:13380,1]>eye[1]+.012]
    front,back=high[:,2].max(),high[:,2].min()
    oz=(front+back)*.5
    w=high[:,0].max()
    d=(front-back)*.5
    scale=1.26 if number==4 else 1.14
    n=54
    a=np.arange(n)*np.pi*2/n
    c=np.cos(a)
    rows=[]
    for j in range(20):
        t=j/19
        polar=t*1.57
        k=1.0+.035*np.sin(7*a+3*t)+.032*np.cos(a*13-13*t)+.018*np.sin(a*21+17*t)
        r=np.cos(polar)*np.interp(t,[0,.075,.25,1],[.70,.86,1.024,1])
        y=eye[1]+(.82*c-.136)*h*.89*(1.-np.sin(polar))+(h*1.34)*np.sin(polar)
        y+=h*.036*np.cos(a*18+15*t)*np.cos(polar)
        rows.append(np.stack([w*scale*1.16*r*k*np.sin(a),y,oz+d*scale*1.22*r*c*k],axis=1))
    cloud=np.concatenate(rows)
    faces=[]
    for j in range(len(rows)-1):
        for i in range(n):
            x=j*n+i
            y=j*n+(i+1)%n
            faces.extend([(x,y,y+n),(x,y+n,x+n)])
    # Tufts share a single draw and one chart. They have real depth on both
    # sides of the head, including in the profile portrait on the store ID.
    additions=[]
    ring=np.arange(7)*np.pi*2/7
    latitude=np.linspace(-1.55,1.55,5)
    seed=np.stack([np.outer(np.cos(latitude),np.sin(ring)),
                  np.outer(np.sin(latitude),np.ones(7)),np.outer(np.cos(latitude),np.cos(ring))],axis=2).reshape(-1,3)
    for i in range(158):
        j=rng.integers(1,16)*n+rng.integers(n)
        pt=cloud[j]+rng.normal(0,.0024,size=3)
        size=rng.uniform(.0057,.0128)
        start=len(cloud)+len(additions)*len(seed)
        piece=seed*size*(1+.123*rng.normal(size=(len(seed),1)))+pt
        additions.append(piece)
        for z in range(4):
            for k in range(7):
                x=start+z*7+k
                y=start+z*7+(k+1)%7
                faces.extend([(x,y,y+7),(x,y+7,x+7)])
    p=np.concatenate([cloud]+additions)
    idx=np.array(faces)
    add(p,np.zeros((len(p),2)),np.repeat(idx[:,:,None],2,axis=2),
        rigid(len(p),3),np.zeros((len(p),4,3)),'flat',15,5360,person['hairColor'])
