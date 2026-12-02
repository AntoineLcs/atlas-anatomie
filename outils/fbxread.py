"""Lecteur minimal de FBX binaire (Z-Anatomy) : maillages, noms, transformations, hiérarchie."""
import struct, zlib, numpy as np
def _read(path):
    b = open(path, 'rb').read()
    assert b[:20] == b'Kaydara FBX Binary  ', 'pas un FBX binaire'
    ver = struct.unpack_from('<I', b, 23)[0]; big = ver >= 7500
    def node(o):
        if big: end, nprop, plen = struct.unpack_from('<QQQ', b, o); o += 24
        else: end, nprop, plen = struct.unpack_from('<III', b, o); o += 12
        nl = b[o]; o += 1
        if end == 0: return None, o
        name = b[o:o + nl].decode('latin1'); o += nl
        props = []
        for _ in range(nprop):
            t = chr(b[o]); o += 1
            if t in 'YCILFD':
                fmt = {'Y': '<h', 'C': '<?', 'I': '<i', 'L': '<q', 'F': '<f', 'D': '<d'}[t]
                props.append(struct.unpack_from(fmt, b, o)[0]); o += struct.calcsize(fmt)
            elif t in 'fdlib':
                n, enc, cl = struct.unpack_from('<III', b, o); o += 12
                raw = b[o:o + cl]; o += cl
                if enc: raw = zlib.decompress(raw)
                props.append(np.frombuffer(raw, {'f': '<f4', 'd': '<f8', 'l': '<i8', 'i': '<i4', 'b': '<i1'}[t]))
            elif t in 'SR':
                n = struct.unpack_from('<I', b, o)[0]; o += 4
                props.append(b[o:o + n] if t == 'R' else b[o:o + n].decode('utf-8', 'replace')); o += n
        kids = []
        while o < end:
            k, o = node(o)
            if k is None: break
            kids.append(k)
        return (name, props, kids), end
    o = 27; top = []
    while o < len(b) - 13:
        n, o = node(o)
        if n is None: break
        top.append(n)
    return top
def _child(n, name): return next((k for k in n[2] if k[0] == name), None)
def _props70(n):
    p = {}
    P = _child(n, 'Properties70')
    if P:
        for k in P[2]: p[k[1][0]] = k[1][4:]
    return p
def _euler(r):
    x, y, z = np.radians(r)
    Rx = np.array([[1, 0, 0], [0, np.cos(x), -np.sin(x)], [0, np.sin(x), np.cos(x)]])
    Ry = np.array([[np.cos(y), 0, np.sin(y)], [0, 1, 0], [-np.sin(y), 0, np.cos(y)]])
    Rz = np.array([[np.cos(z), -np.sin(z), 0], [np.sin(z), np.cos(z), 0], [0, 0, 1]])
    return Rz @ Ry @ Rx
def load(path):
    """-> liste de (nom, sommets monde (n,3), triangles (m,3))"""
    top = _read(path)
    objs = _child(next(t for t in top if t[0] == 'Objects'), None) if False else next(t for t in top if t[0] == 'Objects')
    con = next(t for t in top if t[0] == 'Connections')
    geo, mod = {}, {}
    for n in objs[2]:
        if n[0] == 'Geometry' and n[1][2] == 'Mesh':
            v = _child(n, 'Vertices')[1][0].reshape(-1, 3); idx = _child(n, 'PolygonVertexIndex')[1][0]
            tris = []; poly = []
            for i in idx:
                if i < 0: poly.append(~i); tris += [(poly[0], poly[j], poly[j + 1]) for j in range(1, len(poly) - 1)]; poly = []
                else: poly.append(i)
            geo[n[1][0]] = (v, np.array(tris, np.int64))
        elif n[0] == 'Model':
            p = _props70(n); M = np.eye(4)
            R = _euler(p.get('Lcl Rotation', (0, 0, 0))); pre = _euler(p.get('PreRotation', (0, 0, 0)))
            S = np.diag(p.get('Lcl Scaling', (1, 1, 1)))
            M[:3, :3] = pre @ R @ S; M[:3, 3] = p.get('Lcl Translation', (0, 0, 0))
            mod[n[1][0]] = {'name': n[1][1].split('\x00')[0], 'M': M, 'parent': None, 'geo': None}
    for c in con[2]:
        if c[1][0] != 'OO': continue
        a, bb = c[1][1], c[1][2]
        if a in geo and bb in mod: mod[bb]['geo'] = a
        elif a in mod and bb in mod: mod[a]['parent'] = bb
    def world(k):
        m = mod[k]; M = m['M']
        while m['parent'] in mod: m = mod[m['parent']]; M = m['M'] @ M
        return M
    out = []
    for k, m in mod.items():
        if m['geo'] is None: continue
        v, f = geo[m['geo']]; W = world(k)
        out.append((m['name'], v @ W[:3, :3].T + W[:3, 3], f))
    return out
