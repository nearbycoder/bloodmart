"""Original fitted headwear, facial hair, jewelry, glasses and audio gear.
The coordinates come from landmarks on each character, not a common hat size.
"""
import numpy as np
from model import anchor

TAU = np.pi*2


def wear(add, points, person, style, index):
    eye = anchor(points, 'joint-l-eye')
    top = points[:13380, 1].max()
    back = points[:13380][points[:13380, 1]>eye[1]-.03, 2].min()
    center = (back+eye[2]+.014)*.5
    w = np.max(points[:13380][points[:13380, 1]>eye[1]+.012, 0])+.004
    h = top-eye[1]
    d = center-back+.004
    ex, ey, ez = eye
    shirt = person['shirt']
    hair = person['hairColor']
    props = person['accessories']
    unit = h/.117
    # Closed tubes for frames and piping. Smooth rings, with shared vertices
    # around the seam. Use a small radius in metre units.
    def tube(path, radius, paint, count=6, closed=False, kind=6):
        path = np.array(path)
        cross = np.zeros_like(path)
        step = np.roll(path, -1, axis=0)-np.roll(path, 1, axis=0)
        if not closed:
            step[0] = path[1]-path[0]
            step[-1] = path[-1]-path[-2]
        step /= np.maximum(np.linalg.norm(step, axis=1)[:, None], 1e-8)
        cross[:] = np.cross(step, [0, 0, 1])
        if np.min(np.linalg.norm(cross, axis=1)) < .03:
            cross[:] = np.cross(step, [1, 0, 0])
        cross /= np.maximum(np.linalg.norm(cross, axis=1)[:, None], 1e-8)
        side = np.cross(step, cross)
        angle = np.arange(count)*TAU/count
        pos = path[:, None]+radius*(np.cos(angle)[None, :, None]*cross[:, None]+np.sin(angle)[None, :, None]*side[:, None])
        add(pos.reshape(-1, 3), rings(len(path), count, closed), paint, kind)

    def ell(at, size, paint, slope=0, kind=6, n=14, layers=8):
        a = np.arange(n)*TAU/n
        q = np.linspace(-1.56, 1.56, layers)
        xyz = np.stack([np.outer(np.cos(q), np.sin(a)), np.outer(np.sin(q), np.ones(n)),
                        np.outer(np.cos(q), np.cos(a))], axis=2)*size
        xyz[:, :, 1] += xyz[:, :, 0]*slope
        add(xyz.reshape(-1, 3)+at, rings(layers, n), paint, kind)

    def rings(rows, n, closed=False):
        tri = []
        for j in range(rows if closed else rows-1):
            for i in range(n):
                a, b = j*n+i, j*n+(i+1) % n
                d, e = ((j+1) % rows)*n+i, ((j+1) % rows)*n+(i+1) % n
                tri.extend([(a, b, e), (a, e, d)])
        return np.array(tri)

    if style == 'cap' or style == 'knit':
        cap = style == 'cap'
        base = ey+h*(.381 if cap else .34)
        # Envelope the brow and sides. Cover the gap under the peak with a
        # separate sweatband, so the peak cannot appear to float on the face.
        front = points[:13380][points[:13380,1]>ey+.013,2].max()
        d = (front-back)*.54
        center = (front+back)*.5
        w *= 1.061
        n = 32
        ang = np.arange(n)*TAU/n
        lines = []
        for a, r in ([(-.074,.911),(-.04,1.014),(0, 1.029),(.035, 1.034),(.19, 1.035),(.43, .956),(.64,.82),(.775,.52),(.806,.28),(.822,.01)] if cap else
                     [(0,1.027),(.045,1.103),(.21,1.085),(.255,1.04),(.26,1.0),(.45,1.),(.76,.83),(1.,.46),(1.106,.14),(1.106,.01)]):
            z = np.cos(ang)
            y = base+h*(a-(1-z)*.098*r)
            crinkle = (1+.009*np.cos(ang*8))
            lines.append(np.stack([np.sin(ang)*r*w*1.053*crinkle, y, center+z*d*r*1.084*crinkle], axis=1))
        add(np.concatenate(lines), rings(len(lines), n), shirt if cap else shirt, 7 if cap else 12)
        for line in ([lines[2], lines[4]] if cap else [lines[1], lines[3]]):
            tube(line, .00121, '#d7c4a5' if cap else shirt, closed=True)
        if cap:
            for i in range(0,n,8):
                tube([q[i] for q in lines[1:]],.00085,'#342532')
            # Curved bill and woven patch, fitted independently from the crown.
            left = np.linspace(-1.0,1.0,23)
            bill = []
            for j in [0.0,.5,1.0]:
                for a in left:
                    offset = np.sqrt(1-.787*a*a)
                    bill.append([a*w*(.90+j*.075),base+.004-.015*a*a-.012*j,center+offset*d*(.85+j*.774)])
            tris=[]
            for k in range(2):
                for i in range(22):
                    a = k*23+i
                    tris.extend([(a,a+23,a+24),(a,a+24,a+1)])
            add(np.array(bill),np.array(tris),shirt,7)
            tube(bill[-23:],.00264,'#292233')
            ell([0,top+.018,center],[.006,.004,.006],shirt,kind=7)
            badge=[0,base+.031,center+d*1.106]
            ell(badge,[.023,.017,.003],'#f9dfac')
            ell(np.array(badge)+[0,.0,.003],[.007,.011,.002],'#d91832')
    if props & 1 or props & 4:
        for sign in [-1,1]:
            a = np.arange(26)*TAU/26
            x = .0263*np.sign(np.sin(a))*np.abs(np.sin(a))**.82
            y = .0194*np.sign(np.cos(a))*np.abs(np.cos(a))**.86
            z = ez+.032-.016*(np.maximum(x,0)/.028)**1.38
            lens = np.stack([sign*(ex+x),ey+(-.007 if props & 4 else .001)+y,z],axis=1)
            frame = '#211a2b' if (props & 4 or index!=3) else '#087982'
            tube(lens,.00227 if props & 1 else .00347,frame,closed=True)
            tube([[sign*(ex+.026),ey+.006,ez+.021],[sign*(w+.001),ey+.009,ez-.01],
                  [sign*(w+.004),ey+.005,center],[sign*(w+.004),ey-.019,center-.031]],.00222,frame)
            if props & 4:
                faces = [[i, (i+1)%len(lens),len(lens)] for i in range(len(lens))]
                add(np.vstack([lens,[sign*ex,ey,ez+.034]]),np.array(faces),'#141b2a',8)
        tube([[-.01,ey+.004,ez+.032],[0,ey+.009,ez+.036],[.01,ey+.004,ez+.032]],.00231,'#442b29')
    if props & 16:
        for sign in [-1, 1]:
            x = sign*(w+.001)
            path=[[x+.009*np.sin(a),ey-.044+.014*np.cos(a),center+.005] for a in np.arange(16)*TAU/16]
            tube(path,.00176,'#f1b446',closed=True)
            ell([x,ey-.031,center+.005],[.004,.004,.004],'#fff8c2',n=8,layers=4)
    if props & 8:
        headband = [[1.25*w*np.cos(a), ey+h*1.171*np.sin(a),center] for a in np.linspace(0,np.pi,26)]
        tube(headband,.010,'#211a2a',count=8)
        for sign in [-1,1]:
            ell([sign*1.217*w,ey-.018,center],[.023,.052,.046],'#241c2c')
            ell([sign*1.376*w,ey-.014,center],[.016,.042,.036],shirt)
            ell([sign*1.505*w,ey-.014,center],[.007,.024,.022],'#efe7ce')
