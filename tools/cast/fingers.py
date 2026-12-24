"""Use the artist rig to bake a prop grip into the unused hand expression slots.
Two contact poses preserve knuckles without uploading any extra joint data.
"""
import json
import numpy as np
from scipy.spatial.transform import Rotation
from model import DATA, RIG, anchor, normals, TRI

TABLE = json.loads((DATA/'rigs/standard/weights.game_engine.json').read_text())['weights']
DIGITS = ('thumb','index','middle','ring','pinky')


def unit(x):
    return x / max(1e-9,np.linalg.norm(x))


def landmarks(points, side):
    fingers=[]
    for name in DIGITS:
        bones = [RIG[f'{name}_0{n}_{side}'] for n in (1,2,3)]
        joints = [anchor(points,b['head']['cube_name']) for b in bones]
        fingers.append(joints+[anchor(points,bones[-1]['tail']['cube_name'])])
    return np.array(fingers)


def turn(a,b):
    a, b = unit(a),unit(b)
    axis = np.cross(a,b)
    return Rotation.from_rotvec(unit(axis)*np.arccos(np.clip(a@b,-1,1))).as_matrix()


def grasp(points, amount):
    offset = np.zeros_like(points)
    sockets = []
    for side in ['l','r']:
        wrist=anchor(points,'joint-'+side+'-hand')
        digits=landmarks(points,side)
        forward=unit(digits[2,0]-wrist)
        span=unit(digits[1,0]-digits[-1,0])
        normal=unit(np.cross(forward,span))*(1 if side=='l' else -1)
        forward=unit(forward-span*(forward@span))
        sockets.append(digits[2,0]+.019*normal+.002*forward-.006*span-wrist)
        for finger,(name,rest) in enumerate(zip(DIGITS,digits)):
            origin=rest[0]
            orientation=np.eye(3)
            for j in range(3):
                original=rest[j+1]-rest[j]
                if finger:
                    # First knuckle, middle and terminal joints all turn about
                    # the width of the palm. The smallest finger curls furthest.
                    angle=(.944,2.32,3.396)[j]+.026*(finger-2)
                    desired=unit(forward*np.cos(angle)+normal*np.sin(angle)+span*.024*(finger-2))
                else:
                    # The thumb travels across the side of the index finger.
                    desired=unit([.962*normal+.465*forward+.29*span,
                                  -.744*span+.397*forward+.082*normal,
                                  -.91*span+.444*forward-.45*normal][j])
                rotation=turn(orientation@original,desired)
                correction=Rotation.from_rotvec(Rotation.from_matrix(rotation).as_rotvec()*amount).as_matrix()
                orientation=correction@orientation
                w=np.array(TABLE[f'{name}_0{j+1}_{side}'])
                idx=w[:,0].astype(int)
                target=(points[idx]-rest[j])@orientation.T+origin
                offset[idx]+=(target-points[idx])*w[:,1:2]
                origin=origin+orientation@original
    return points+offset,np.array(sockets)


def poses(points):
    # Distances up to 15.8 cm and normals in [-1,1]. Reuse the same stride
    # and byte offset as facial motion because the UV islands are disjoint.
    loose,_ = grasp(points,.49)
    closed,sockets = grasp(points,1.)
    channels=np.stack([(loose-points)*800,(closed-points)*800,
                       normals(loose,TRI[:,:,0])*127,normals(closed,TRI[:,:,0])*127],axis=1)
    return channels/5600,sockets
