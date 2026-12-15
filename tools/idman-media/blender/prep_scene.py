# İdman: build_human.py çıktısını çizime hazırlar: kotu şorta çevirir, kıyafet renkleri (İdman sarısı tişört, koyu şort),
# yumuşak alt bölüm, stüdyo ışığı, gölge yakalayıcı zemin ve Cycles ayarları. Çıktı: scene.blend.
#   blender -b human0.blend --python prep_scene.py -- <scene.blend> <varlıklar/clothes/male_casualsuit06>
import sys, math, bpy, bmesh
from mathutils import Vector

OUT = sys.argv[sys.argv.index('--') + 1:][0]   # ikinci argüman: male_casualsuit06 klasörü
SHORTS_Z, SHIRT, SHORTS = 0.60, (0.92, 0.5, 0.03, 1), (0.012, 0.016, 0.027, 1)   # #f2c14e ve #2b3442 doğrusal

body = bpy.data.objects['Human']
suit = next(o for o in bpy.data.objects if o.name.endswith('male_casualsuit06'))

# —— kot → şort: diz üstünden aşağısını sil; vücut maskesinden bacakları çıkar ——
bm = bmesh.new(); bm.from_mesh(suit.data)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < SHORTS_Z], context='VERTS')
bm.to_mesh(suit.data); bm.free()
g = body.vertex_groups['Delete.male_casualsuit06']
g.remove([v.index for v in body.data.vertices if v.co.z < SHORTS_Z + 0.02])

# —— kıyafet malzemesi: UV'de kot bölgesi (v<.58) şort rengi, gerisi tişört. Renk dokusu (MakeHuman logolu) kullanılmaz;
# yalnızca ortam gölgesi (AO) ve normal dokusu kıvrımları verir ——
ASSET = sys.argv[sys.argv.index('--') + 1:][1]
def load(p, nc=False):
    im = bpy.data.images.load(p, check_existing=True)
    if nc: im.colorspace_settings.name = 'Non-Color'
    return im
import os
img = load(os.path.join(ASSET, 'male_casualsuit06_ao.png'), True)
nimg = load(os.path.join(ASSET, 'male_casualsuit06_normal.png'), True)
m = bpy.data.materials.new('IdmanKiyafet'); m.use_nodes = True
nt = m.node_tree; N = nt.nodes; Lk = nt.links; bsdf = N['Principled BSDF']
uv = N.new('ShaderNodeUVMap'); sep = N.new('ShaderNodeSeparateXYZ'); Lk.new(uv.outputs[0], sep.inputs[0])
mk = N.new('ShaderNodeMath'); mk.operation = 'LESS_THAN'; mk.inputs[1].default_value = .58; Lk.new(sep.outputs[1], mk.inputs[0])
mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.inputs[6].default_value = SHIRT; mix.inputs[7].default_value = SHORTS
Lk.new(mk.outputs[0], mix.inputs[0])
if img:
    tx = N.new('ShaderNodeTexImage'); tx.image = img; Lk.new(uv.outputs[0], tx.inputs[0])
    bw = N.new('ShaderNodeRGBToBW'); Lk.new(tx.outputs[0], bw.inputs[0])
    mr = N.new('ShaderNodeMapRange'); mr.inputs[1].default_value = .2; mr.inputs[2].default_value = 1.0; mr.inputs[3].default_value = .6; mr.inputs[4].default_value = 1.0
    Lk.new(bw.outputs[0], mr.inputs[0])
    mul = N.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs[0].default_value = 1
    Lk.new(mix.outputs[2], mul.inputs[6]); Lk.new(mr.outputs[0], mul.inputs[7]); Lk.new(mul.outputs[2], bsdf.inputs['Base Color'])
else:
    Lk.new(mix.outputs[2], bsdf.inputs['Base Color'])
if nimg:
    nt2 = N.new('ShaderNodeTexImage'); nt2.image = nimg; nimg.colorspace_settings.name = 'Non-Color'; Lk.new(uv.outputs[0], nt2.inputs[0])
    nm = N.new('ShaderNodeNormalMap'); nm.inputs[0].default_value = .8; Lk.new(nt2.outputs[0], nm.inputs[1]); Lk.new(nm.outputs[0], bsdf.inputs['Normal'])
bsdf.inputs['Roughness'].default_value = .82
bsdf.inputs['Sheen Weight'].default_value = .3
suit.data.materials[0] = m

# —— yumuşatma: vücut ve kıyafetlere 1 düzey alt bölüm (çizimde) ——
for o in bpy.data.objects:
    if o.type == 'MESH' and o.parent and o.parent.name == 'Rig' and not any(k in o.name for k in ('eyelash', 'eyebrow', 'teeth', 'high-poly')):
        s = o.modifiers.new('Yumusak', 'SUBSURF'); s.levels = 0; s.render_levels = 1
    if o.type == 'MESH': o.data.shade_smooth() if hasattr(o.data, 'shade_smooth') else None

# —— sahne: Cycles (Metal), saydam film, gölge yakalayıcı zemin, açık gri halı ——
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'METAL'; prefs.refresh_devices()
for d in prefs.devices: d.use = True
sc.cycles.device = 'GPU'; sc.cycles.samples = 64; sc.cycles.use_denoising = True
sc.cycles.max_bounces = 6; sc.cycles.transparent_max_bounces = 16
sc.render.film_transparent = True
sc.render.resolution_x = sc.render.resolution_y = 720; sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'
sc.render.fps = 30

w = bpy.data.worlds.new('Studio'); sc.world = w; w.use_nodes = True
w.node_tree.nodes['Background'].inputs[0].default_value = (.82, .84, .87, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55

def light(name, kind, loc, energy, size, color=(1, 1, 1)):
    d = bpy.data.lights.new(name, kind); d.energy = energy; d.color = color
    if kind == 'AREA': d.shape = 'DISK'; d.size = size
    o = bpy.data.objects.new(name, d); sc.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector((0, 0, 1)).rotation_difference(Vector(loc) - Vector((0, 0, 1))).to_euler())
    return o
light('Key', 'AREA', (2.6, -3.2, 4.2), 900, 2.6, (1, .97, .93))
light('Fill', 'AREA', (-3.4, -2.0, 2.0), 260, 3.5, (.93, .96, 1))
light('Rim', 'AREA', (-1.5, 3.4, 3.2), 420, 1.8)

bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0)); fl = bpy.context.object; fl.name = 'Floor'; fl.is_shadow_catcher = True
bpy.ops.mesh.primitive_circle_add(vertices=96, radius=1.35, fill_type='NGON', location=(0, 0, .001)); disc = bpy.context.object; disc.name = 'Disc'
dm = bpy.data.materials.new('Disc'); dm.use_nodes = True; db = dm.node_tree.nodes['Principled BSDF']
db.inputs['Base Color'].default_value = (.84, .87, .9, 1); db.inputs['Roughness'].default_value = 1; disc.data.materials.append(dm)
# disk kenarı yumuşak: merkezden uzaklığa göre saydamlaşır (beyaz zemine karışır)
dn = dm.node_tree.nodes; dl = dm.node_tree.links; out = dn['Material Output']
tc = dn.new('ShaderNodeTexCoord'); ln_ = dn.new('ShaderNodeVectorMath'); ln_.operation = 'LENGTH'; dl.new(tc.outputs['Object'], ln_.inputs[0])
fr = dn.new('ShaderNodeMapRange'); fr.inputs[1].default_value = .55 * 1.35; fr.inputs[2].default_value = 1.35; fr.inputs[3].default_value = 0; fr.inputs[4].default_value = 1
dl.new(ln_.outputs['Value'], fr.inputs[0])
tr = dn.new('ShaderNodeBsdfTransparent'); ms = dn.new('ShaderNodeMixShader')
dl.new(fr.outputs[0], ms.inputs[0]); dl.new(db.outputs[0], ms.inputs[1]); dl.new(tr.outputs[0], ms.inputs[2]); dl.new(ms.outputs[0], out.inputs[0])

cam = bpy.data.objects.new('Cam', bpy.data.cameras.new('Cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.sensor_fit = 'VERTICAL'; cam.data.angle = math.radians(30); cam.data.clip_start = .1; cam.data.clip_end = 60
bpy.ops.wm.save_as_mainfile(filepath=OUT)
print('SAVED', OUT)
