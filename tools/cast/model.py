"""Offline fitter for the CC0 hm08 mesh, shape targets, bone weights and proxies.
All coordinates after fitting are game metres with +Y up and +Z forward.
"""
from functools import lru_cache
from pathlib import Path
import gzip
import json
import re

import numpy as np
import scipy.sparse as sp
from scipy.spatial import cKDTree

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / '.work/base'
PACK = ROOT / '.work/sys'
GROUPS = json.loads((DATA / 'mesh_metadata/basemesh_vertex_groups.json').read_text())
RIG = json.loads((DATA / 'rigs/standard/rig.game_engine.json').read_text())
JOINTS = ['pelvis', 'spine_02', 'neck_01', 'head',
          'upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r',
          'thigh_l', 'calf_l', 'foot_l', 'thigh_r', 'calf_r', 'foot_r']
PARENTS = [-1, 0, 1, 2, 1, 4, 5, 1, 7, 8, 0, 10, 11, 0, 13, 14]


@lru_cache(None)
def obj(path, group=None):
    xyz, uv, tris = [], [], []
    active = not group
    for line in path.read_text().splitlines():
        row = line.split()
        if not row:
            continue
        if row[0] == 'v':
            xyz.append([float(x) for x in row[1:4]])
        elif row[0] == 'vt':
            uv.append([float(x) for x in row[1:3]])
        elif row[0] == 'g' and group:
            active = group in row
        elif row[0] == 'f' and active:
            pairs = [tuple(map(int, x.split('/')[:2])) for x in row[1:]]
            for j in range(2, len(pairs)):
                tris.append([pairs[0], pairs[j-1], pairs[j]])
    return np.array(xyz), np.array(uv), np.array(tris, dtype=np.int32)-1


BASE, UV, TRI = obj(DATA / '3dobjs/base.obj', 'body')


def islands(faces, coords):
    a = faces[:, :, 1].reshape(-1)
    b = np.roll(faces[:, :, 1], -1, axis=1).reshape(-1)
    n = len(coords)
    graph = sp.coo_matrix((np.ones(len(a)), (a, b)), shape=(n, n))
    _, labels = sp.csgraph.connected_components(graph, directed=False)
    return labels[faces[:, 0, 1]]


ISLANDS = islands(TRI, UV)
FACE = ISLANDS == ISLANDS[np.where(np.any(TRI[:, :, 0] == 0, axis=1))[0][0]]
HANDS = np.isin(ISLANDS, np.unique(ISLANDS[np.abs(BASE[TRI[:, 0, 0], 0]) > 4.7]))
BODY = ISLANDS == ISLANDS[np.where((BASE[TRI[:, 0, 0], 1] > 4) & (BASE[TRI[:, 0, 0], 1] < 4.2))[0][0]]


def anchor(points, name):
    a, b = GROUPS[name][0]
    return points[a:b+1].mean(0)


@lru_cache(None)
def target(name):
    with gzip.open(DATA / ('targets/'+name+'.target.gz'), 'rt') as stream:
        rows = stream.read().strip()
        if not rows:
            return np.zeros_like(BASE)
        values = np.loadtxt(rows.splitlines(), ndmin=2)
    val = np.zeros_like(BASE)
    if values.size:
        val[values[:, 0].astype(int)] = values[:, 1:]
    return val


def shape(index, settings, height):
    body, age, ancestry, jaw, gain = settings[:5]
    blend = {'old': .97, 'middleage': .46, 'young': .04}[age]
    frame = BASE.copy()
    # Each individual has a small mix of other shape targets. Neither identity
    # nor the shopping simulation depends on anatomical settings.
    for a, w in [('young', 1-blend), ('old', blend)]:
        key = body+'-'+a
        where = ['african', 'asian', 'caucasian']
        for region in where:
            frame += target('macrodetails/'+region+'-'+key)*w*(.77 if region == ancestry else .115)
        group = 'macrodetails/universal-'+key+'-averagemuscle-'
        frame += target(group+'averageweight')*w*(1-abs(gain))
        frame += target(group+('maxweight' if gain > 0 else 'minweight'))*w*abs(gain)
    frame += target('head/head-'+jaw)*.43
    for key, amount in [('nose/nose-scale-depth', .22*np.cos(index*1.19)),
                        ('mouth/mouth-scale-horiz', .27*np.sin(index*1.54)),
                        ('chin/chin-height', .17*np.sin(index*2.28)),
                        ('head/head-fat', gain*.32)]:
        frame += target(key+('-incr' if amount > 0 else '-decr'))*abs(amount)
    for side in ['l', 'r']:
        frame += target('eyes/'+side+'-eye-scale-incr')*.176
        frame += target('cheek/'+side+'-cheek-volume-incr')*(.14+.10*np.sin(index))
    def expr(*parts):
        return sum(target('expression/units/'+ancestry+'/'+part) for part in parts)
    smile = expr('mouth-corner-puller')*.48 + expr('mouth-upward-retraction')*.29
    frame += smile*(.38+.16*np.cos(index*2.17))
    blink = expr('eye-left-closure', 'eye-right-closure')
    speak = expr('mouth-open')*.54 + expr('mouth-parling')*.48
    frown = expr('eyebrows-left-down', 'eyebrows-right-down')*.79 + expr('mouth-depression')*.32
    morph = np.stack([blink, speak, smile, frown], axis=1)
    # Ground the skeleton. Leave room for the soles of the shoes.
    floor = anchor(frame, 'joint-ground')
    scale = (height-.016)/(frame[:13380, 1].max()-floor[1])
    return frame, floor, scale, morph


def vertex_weights():
    weight = np.zeros((len(BASE), len(JOINTS)))
    table = json.loads((DATA/'rigs/standard/weights.game_engine.json').read_text())['weights']
    for name, values in table.items():
        if not values:
            continue
        b = name
        if name.startswith(('spine', 'clavicle')):
            b = 'spine_02'
        if name.startswith('ball'):
            b = 'foot_'+name[-1]
        if b not in JOINTS:
            b = 'hand_'+name[-1]
        j = JOINTS.index(b)
        for i, w in values:
            weight[i, j] += w
    return weight / np.maximum(1e-7, weight.sum(1, keepdims=True))


WEIGHTS = vertex_weights()


def rigid(length, bone):
    w = np.zeros((length, 16))
    w[:, bone] = 1
    return w


def normals(pos, tris):
    a, b, c = pos[tris].transpose(1, 0, 2)
    n = np.cross(b-a, c-a)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-8)
    result = np.zeros_like(pos)
    for i in range(3):
        np.add.at(result, tris[:, i], n)
    return result / np.maximum(1e-8, np.linalg.norm(result, axis=1, keepdims=True))


@lru_cache(None)
def proxy(folder, name):
    root = PACK / folder / name
    template = next(root.glob('*.mhclo')).read_text()
    lines = [line.split() for line in template.splitlines() if line.strip() and not line.startswith('#')]
    objname = next(row[1] for row in lines if row[0] == 'obj_file')
    points, uv, tris = obj(root / objname)
    mask = np.zeros(len(BASE), dtype=bool)
    transform = {}
    knots = []
    active = False
    for row in lines:
        if row[0].endswith('_scale'):
            transform['xyz'.index(row[0][0])] = int(row[1]), int(row[2]), float(row[3])
        if row[0] == 'verts':
            active = True
        elif active and len(knots) < len(points) and row[0].isnumeric():
            if len(row) == 9:
                knots.append([float(k) for k in row])
            elif len(row) == 1:
                knots.append([int(row[0]), 0, 0, 1, 0, 0, 0, 0, 0])
    if len(knots) != len(points):
        raise ValueError((name, len(knots), len(points)))
    if 'delete_verts' in template:
        for left, right in re.findall(r'(\d+)(?:\s*-\s*(\d+))?', template.split('delete_verts')[-1].split('weights')[0]):
            mask[int(left):int(right or left)+1] = True
    knots = np.array(knots)
    ref = knots[:, :3].astype(int)
    return ref, knots[:, 3:6], knots[:, 6:], transform, uv, tris, mask


def fit(body, motion, folder, name):
    ref, coeff, delta, transform, uv, tris, mask = proxy(folder, name)
    factors = np.ones(3)
    for k, (i, j, ref_length) in transform.items():
        factors[k] = abs(body[i, k]-body[j, k])/ref_length
    xyz = np.einsum('ij,ijk->ik', coeff, body[ref])+delta*factors[None, :]
    expressions = np.einsum('ij,ijkl->ikl', coeff, motion[ref])
    weights = np.einsum('ij,ijk->ik', coeff, WEIGHTS[ref]).clip(0, 1)
    if folder in ('eyes', 'eyebrows', 'eyelashes', 'hair', 'teeth') or name.startswith('fedora'):
        weights = rigid(len(xyz), 3)
        if folder not in ('eyebrows', 'eyelashes', 'teeth'):
            expressions *= 0
        if folder == 'teeth':
            expressions[:, 1, 1] = np.where(xyz[:, 1]<np.median(xyz[:, 1]), -.069, 0)
    else:
        expressions *= 0
        # Cloth outside the proxy cage can extrapolate strongly at joints.
        # Blend weights from the base surface to avoid stiff sleeve seams.
        n = 13380
        dist, idx = cKDTree(body[:n]).query(xyz, k=4)
        influence = 1/(.03+dist)**2
        influence /= influence.sum(1, keepdims=True)
        fitted = np.einsum('ij,ijk->ik', influence, WEIGHTS[idx])
        weights = np.where(weights.sum(1, keepdims=True)<.75, fitted, .43*weights+.57*fitted)
    return xyz, uv, tris, weights, expressions, mask


def clothing_parts(points, triangles):
    """Tag each connected cloth panel independently of its height or pose."""
    tri = triangles[:,:,0].ravel()
    edges = triangles[:,[1,2,0],0].ravel()
    mesh = sp.coo_matrix((np.ones(len(edges)), (tri,edges)), shape=(len(points),)*2)
    _, labels = sp.csgraph.connected_components(mesh, directed=False)
    peaks = np.full(len(labels),-np.inf)
    np.maximum.at(peaks,labels,points[:,1])
    return peaks[labels]
