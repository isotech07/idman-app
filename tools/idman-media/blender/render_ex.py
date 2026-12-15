# İdman: bir hareketi gerçekçi insanla çizer. export-poses.mjs çıktısındaki eklemler insan iskeletine (game_engine)
# aktarılır: gövde katı (kalça ortası + gövde ekseni + ön yön), kol ve bacaklar iki kemikli IK (dirsek/diz düzlemi
# maskottan), el bilekleri tutamağa göre döner ve parmaklar kavrar, baş eğimi boyun ve başa paylaşılır.
#   blender -b scene.blend --python render_ex.py -- <poses/id.json> <kare klasörü> [--frames 0,10,20] [--samples 64]
import sys, json, math, bpy
from mathutils import Vector, Matrix, Quaternion

args = sys.argv[sys.argv.index('--') + 1:]
POSE, OUTDIR = args[0], args[1]
opt = dict(zip(args[2::2], args[3::2]))
D = json.load(open(POSE))
sc = bpy.context.scene
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'METAL'; prefs.refresh_devices()
for dv in prefs.devices: dv.use = dv.type != 'CPU'
sc.cycles.device = 'GPU'
if '--samples' in opt: sc.cycles.samples = int(opt['--samples'])
if '--size' in opt: sc.render.resolution_x = sc.render.resolution_y = int(opt['--size'])

def cv(v): return Vector((v[0], -v[2], v[1]))            # three (y yukarı) → Blender (z yukarı)
C4 = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
def nz(v, fb=None):
    l = v.length
    return v / l if l > 1e-6 else (fb.copy() if fb is not None else Vector((0, 0, 1)))

rig = bpy.data.objects['Rig']; B = rig.data.bones; PB = rig.pose.bones
REST = {b.name: b.matrix_local.copy() for b in B}
HEAD = {b.name: b.head_local.copy() for b in B}
TAIL = {b.name: b.tail_local.copy() for b in B}
ORDER = []
def walk(b):
    ORDER.append(b.name)
    for c in b.children: walk(c)
for b in B:
    if b.parent is None: walk(b)

def frame(y, h):
    """Kemik Y yönü y, menteşe h: dik ortonormal taban (sütunlar h', y, h'×y)."""
    y = nz(y); h = nz(h - y * h.dot(y), Vector((1, 0, 0)) if abs(y.x) < .9 else Vector((0, 1, 0)))
    return Matrix((h, y, h.cross(y))).transposed()
def place(rot3, head):
    m = rot3.to_4x4(); m.translation = head; return m

# —— dinlenme ölçüleri ——
hipMid0 = (HEAD['thigh_l'] + HEAD['thigh_r']) / 2
shMid0 = (HEAD['upperarm_l'] + HEAD['upperarm_r']) / 2
up0 = nz(shMid0 - hipMid0); fwd0 = nz(Vector((0, -1, 0)) - up0 * Vector((0, -1, 0)).dot(up0)); right0 = fwd0.cross(up0)
T0 = Matrix((right0, fwd0, up0)).transposed()
def chain_rest(a, b, c):
    A, J, E = HEAD[a], HEAD[b], HEAD[c] if c in HEAD else TAIL[b]
    d = nz(E - A); n = nz((J - A) - d * (J - A).dot(d)); hinge = n.cross(d)
    return dict(l1=(J - A).length, l2=(E - J).length, y1=nz(J - A), y2=nz(E - J), hinge=hinge)
ARM = {s: chain_rest(f'upperarm_{s}', f'lowerarm_{s}', f'hand_{s}') for s in 'lr'}
LEG = {s: chain_rest(f'thigh_{s}', f'calf_{s}', f'foot_{s}') for s in 'lr'}
FOOT0 = {s: TAIL[f'ball_{s}'] - HEAD[f'foot_{s}'] for s in 'lr'}
LAT0 = {s: nz(HEAD[f'index_01_{s}'] - HEAD[f'pinky_01_{s}']) for s in 'lr'}
HANDY0 = {s: nz(TAIL[f'hand_{s}'] - HEAD[f'hand_{s}']) for s in 'lr'}
# parmak bükme ekseni (dinlenmede orta parmağın zaten hafif kıvrık olmasından): el başına
def curl_axis(s):
    a = nz(TAIL[f'middle_01_{s}'] - HEAD[f'middle_01_{s}']); c = nz(TAIL[f'middle_03_{s}'] - HEAD[f'middle_03_{s}'])
    return nz(a.cross(c))
CURL = {s: curl_axis(s) for s in 'lr'}
TCURL = {s: nz(nz(TAIL[f'thumb_01_{s}'] - HEAD[f'thumb_01_{s}']).cross(nz(TAIL[f'thumb_03_{s}'] - HEAD[f'thumb_03_{s}']))) for s in 'lr'}

def ik(A, T, l1, l2, pole):
    d0 = T - A; dist = d0.length; d = nz(d0)
    dist = min(max(dist, abs(l1 - l2) + 1e-3), (l1 + l2) * .9995)
    a = math.acos(max(-1, min(1, (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist))))
    n = pole - d * pole.dot(d)
    if n.length < 1e-6: n = Vector((0, 0, 1)) - d * d.z
    n = nz(n)
    J = A + d * (l1 * math.cos(a)) + n * (l1 * math.sin(a))
    E = J + nz(T - J) * l2
    return J, E, n.cross(d)

# —— ekipman ——
props = []
def mat_for(c, rough, metal):
    key = f'{c}-{rough:.2f}-{metal:.2f}'
    if key in bpy.data.materials: return bpy.data.materials[key]
    m = bpy.data.materials.new(key); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']
    col = tuple(int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)); lin = tuple(((x + .055) / 1.055) ** 2.4 if x > .04045 else x / 12.92 for x in col)
    p.inputs['Base Color'].default_value = (*lin, 1)
    if metal > 0: p.inputs['Metallic'].default_value = 1; p.inputs['Roughness'].default_value = .22
    else:
        p.inputs['Roughness'].default_value = max(.35, min(.9, rough)); p.inputs['Coat Weight'].default_value = .15 if rough < .6 else 0
    return m
for i, g in enumerate(D['meshes']):
    me = bpy.data.meshes.new(f'prop{i}')
    pos = g['pos']; verts = [(pos[k], pos[k + 1], pos[k + 2]) for k in range(0, len(pos), 3)]
    idx = g['idx']; faces = [(idx[k], idx[k + 1], idx[k + 2]) for k in range(0, len(idx), 3)]
    me.from_pydata(verts, [], faces); me.update()
    import bmesh
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.to_mesh(me); bm.free()
    me.shade_smooth(); me.set_sharp_from_angle(angle=math.radians(35))
    me.materials.append(mat_for(g['color'], g['rough'], g['metal']))
    o = bpy.data.objects.new(f'prop{i}', me); sc.collection.objects.link(o)
    ys = verts and [v[1] for v in verts]; r = max((math.hypot(v[0], v[2]) for v in verts), default=0)
    props.append(dict(o=o, kind=g['kind'], ymin=min(ys) if ys else 0, ymax=max(ys) if ys else 0, r=r))

def grip_axis(palm, fr):
    """Elin yakınındaki ince silindir (bar, dambıl sapı, tutamak): ekseni, yoksa None."""
    best = None
    for p, rec in zip(props, fr['props']):
        if p['kind'] != 'CylinderGeometry' or not rec[0]: continue
        M = C4 @ Matrix([rec[1 + c::4][:4] for c in range(4)])  # sütun öncelikli → satır
        a = M @ Vector((0, p['ymin'], 0)); b = M @ Vector((0, p['ymax'], 0))
        sx = (M.to_3x3() @ Vector((1, 0, 0))).length; rr = p['r'] * sx
        if not (.009 < rr < .04): continue
        ab = b - a; t = max(0, min(1, (palm - a).dot(ab) / max(ab.length_squared, 1e-9))); dd = (a + ab * t - palm).length
        if dd < .09 and (best is None or dd < best[0]): best = (dd, nz(ab))
    return best[1] if best else None

def pose_frame(fr):
    P = cv(fr['P']); up = nz(cv(fr['axis'])); fwd = nz(cv(fr['F']) - up * cv(fr['F']).dot(up)); right = fwd.cross(up)
    Tt = Matrix((right, fwd, up)).transposed(); Dl = Tt @ T0.transposed()
    side = {'r': fr['L'], 'l': fr['R']}           # maskotun "L"si anatomik olarak sağ taraf
    hipMid = (cv(fr['L']['hip']) + cv(fr['R']['hip'])) / 2
    W = Dl.to_4x4(); W.translation = hipMid - Dl @ hipMid0
    # Asılı hareketler (barfiks, asılı diz çekme): insanın kolu maskotunkinden kısa, eller barın
    # altında kalıyor. Ayaklar yerde değilken ve el baş üstünde bir barı tutarken bütün gövdeyi
    # kolun yetişeceği kadar yukarı al.
    lift = 0.0
    if min(fr['L']['ankle'][1], fr['R']['ankle'][1]) > .2:
        for s in 'lr':
            o = side[s]; wr, el = cv(o['hand']), cv(o['elbow'])
            A = (W @ HEAD[f'upperarm_{s}'].to_4d()).to_3d(); wt = wr - nz(wr - el) * .065
            if wt.z < A.z + .2 or grip_axis(wr, fr) is None: continue
            need = (wt - A).length - (ARM[s]['l1'] + ARM[s]['l2']) * .985
            if need > 0: lift = max(lift, need / max(nz(wt - A).z, .5))
    LIFT = Vector((0, 0, lift))
    W.translation += LIFT
    want = {}
    for n in ('Root',):
        if n in REST: want[n] = REST[n].copy()
    for n in ('pelvis', 'spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r', 'neck_01', 'head'):
        want[n] = W @ REST[n]
    hp = fr['headPitch']
    def rot_about(angle, axis, pivot):
        R = Matrix.Rotation(angle, 4, axis); return Matrix.Translation(pivot) @ R @ Matrix.Translation(-pivot)
    if abs(hp) > 1e-4:
        r1 = rot_about(.45 * hp, right, (W @ HEAD['neck_01'].to_4d()).to_3d()); want['neck_01'] = r1 @ want['neck_01']
        hh = (r1 @ W @ HEAD['head'].to_4d()).to_3d(); want['head'] = rot_about(.55 * hp, right, hh) @ r1 @ want['head']
    curl = {}
    for s in 'lr':
        o = side[s]
        # kol
        A = (W @ HEAD[f'upperarm_{s}'].to_4d()).to_3d(); sh, el, wr = cv(o['sh']), cv(o['elbow']), cv(o['hand'])
        dh = nz(wr - el); wt = wr - dh * .065
        ln = nz(wr - sh); pole = (el - sh) - ln * (el - sh).dot(ln)
        if pole.length < 1e-3: pole = -fwd
        c = ARM[s]; J, E, hinge = ik(A, wt, c['l1'], c['l2'], nz(pole))
        R1 = frame(J - A, hinge) @ frame(c['y1'], c['hinge']).transposed(); R2 = frame(E - J, hinge) @ frame(c['y2'], c['hinge']).transposed()
        want[f'upperarm_{s}'] = place(R1 @ REST[f'upperarm_{s}'].to_3x3(), A)
        want[f'lowerarm_{s}'] = place(R2 @ REST[f'lowerarm_{s}'].to_3x3(), J)
        g = grip_axis(wr, fr)
        Rh = R2
        if g is not None:
            yh = nz(E - J); yh2 = nz(yh - g * yh.dot(g), yh); lat_now = R2 @ LAT0[s]
            lat = g if g.dot(lat_now) >= 0 else -g
            Rh = frame(yh2, lat) @ frame(HANDY0[s], LAT0[s]).transposed()
        want[f'hand_{s}'] = place(Rh @ REST[f'hand_{s}'].to_3x3(), E)
        curl[s] = 1.0 if g is not None else .35
        # bacak
        A = (W @ HEAD[f'thigh_{s}'].to_4d()).to_3d(); hp_, kn, an, toe = (cv(o[k]) + LIFT for k in ('hip', 'knee', 'ankle', 'toe'))
        ln = nz(an - hp_); pole = (kn - hp_) - ln * (kn - hp_).dot(ln)
        if pole.length < 1e-3: pole = fwd
        c = LEG[s]; J, E, hinge = ik(A, an, c['l1'], c['l2'], nz(pole))
        R1 = frame(J - A, hinge) @ frame(c['y1'], c['hinge']).transposed(); R2 = frame(E - J, hinge) @ frame(c['y2'], c['hinge']).transposed()
        want[f'thigh_{s}'] = place(R1 @ REST[f'thigh_{s}'].to_3x3(), A)
        want[f'calf_{s}'] = place(R2 @ REST[f'calf_{s}'].to_3x3(), J)
        Rf = frame(toe - an, hinge) @ frame(FOOT0[s], c['hinge']).transposed()
        want[f'foot_{s}'] = place(Rf @ REST[f'foot_{s}'].to_3x3(), E)
    # yerel tabanlar: istenen dünya matrislerinden; istenmeyenler (parmaklar, ayak ucu) bükme ya da birim
    M = {}
    for n in ORDER:
        b = B[n]; p = b.parent
        rel = (REST[p.name].inverted() @ REST[n]) if p else REST[n]
        if n in want:
            basis = (rel.inverted() @ M[p.name].inverted() @ want[n]) if p else (REST[n].inverted() @ want[n])
            basis.translation = basis.translation if not b.use_connect else Vector()
        else:
            basis = Matrix.Identity(4); s = n[-1]
            if any(n.startswith(f) for f in ('index', 'middle', 'ring', 'pinky')) and s in curl:
                k = {'01': 55, '02': 70, '03': 45}.get(n.split('_')[1], 0) * curl[s]
                ax = REST[n].to_3x3().inverted() @ CURL[s]; basis = Quaternion(ax, math.radians(k)).to_matrix().to_4x4()
            elif n.startswith('thumb') and s in curl:
                k = {'01': 10, '02': 25, '03': 30}.get(n.split('_')[1], 0) * curl[s]
                ax = REST[n].to_3x3().inverted() @ TCURL[s]; basis = Quaternion(ax, math.radians(k)).to_matrix().to_4x4()
        M[n] = (M[p.name] @ rel @ basis) if p else (REST[n] @ basis)
        PB[n].matrix_basis = basis
    for p, rec in zip(props, fr['props']):
        p['o'].hide_render = not rec[0]
        p['o'].matrix_world = C4 @ Matrix([rec[1 + c::4][:4] for c in range(4)])

# —— kamera (main.js ile aynı: hedef, uzaklık, yatay ve dikey açı; dikey görüş 30°) ——
c = D['cam']; t0 = cv(c.get('t', [0, 1.05, 0])); d = c.get('d', 4.6); az = math.radians(c.get('az', 45)); el = math.radians(c.get('el', 10))
cam = sc.camera; off3 = Vector((math.sin(az) * math.cos(el), math.sin(el), math.cos(az) * math.cos(el))) * d
cam.location = t0 + cv(off3)
cam.rotation_euler = (t0 - cam.location).to_track_quat('-Z', 'Y').to_euler()
disc = bpy.data.objects.get('Disc')
if disc: disc.location = (t0.x, t0.y, .001)

n = len(D['frames'])
frames = range(n)
if '--frames' in opt:
    frames = [round(D['still'] * n) % n] if opt['--frames'] == 'still' else [int(x) for x in opt['--frames'].split(',')]
import os, shutil
os.makedirs(OUTDIR, exist_ok=True)
seen = {}   # aynı poz (döngü simetrik: iniş = çıkış) bir kez çizilir, sonra kopyalanır
for i in frames:
    fr = D['frames'][i]; key = json.dumps(fr, sort_keys=True); dst = os.path.join(OUTDIR, f'{i:04d}.png')
    if key in seen:
        shutil.copyfile(seen[key], dst); print('KOPYA', i, flush=True); continue
    pose_frame(fr); sc.frame_set(1)
    sc.render.filepath = dst
    bpy.ops.render.render(write_still=True)
    seen[key] = dst
    print('KARE', i, flush=True)
