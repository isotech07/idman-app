# İdman: gerçekçi sporcu modelini kurar (MPFB + MakeHuman CC0 sistem varlıkları) ve human.blend olarak kaydeder.
#   BLENDER_USER_RESOURCES=<mpfb kurulu klasör> blender -b --factory-startup --python build_human.py -- <varlık klasörü> <çıktı.blend>
# Varlıklar: makehuman_system_assets_cc0 (hepsi CC0). Tişört + şort: male_casualsuit06'dan (kot dizin üstünden kesilir).
import sys, os, bpy, bmesh, addon_utils

argv = sys.argv[sys.argv.index('--') + 1:]
ASSETS, OUT = argv[0], argv[1]
addon_utils.enable('bl_ext.user_default.mpfb', default_set=True)
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService

for o in list(bpy.data.objects): bpy.data.objects.remove(o)

macro = TargetService.get_default_macro_info_dict()
macro.update({'gender': 1.0, 'age': 0.5, 'muscle': 0.72, 'weight': 0.48, 'height': 0.55, 'proportions': 0.7})
macro['race'] = {'caucasian': 0.7, 'asian': 0.1, 'african': 0.2}
body = HumanService.create_human(macro_detail_dict=macro)
body.name = 'Human'
rig = HumanService.add_builtin_rig(body, 'game_engine')
rig.name = 'Rig'

A = lambda *p: os.path.join(ASSETS, *p)
HumanService.set_character_skin(A('skins', 'young_caucasian_male', 'young_caucasian_male.mhmat'), body, skin_type='ENHANCED_SSS')
parts = {}
for kind, f in [('eyes', A('eyes', 'high-poly', 'high-poly.mhclo')), ('eyebrows', A('eyebrows', 'eyebrow001', 'eyebrow001.mhclo')),
                ('eyelashes', A('eyelashes', 'eyelashes01', 'eyelashes01.mhclo')), ('teeth', A('teeth', 'teeth_base', 'teeth_base.mhclo')),
                ('hair', A('hair', 'short02', 'short02.mhclo')), ('clothes', A('clothes', 'male_casualsuit06', 'male_casualsuit06.mhclo')),
                ('clothes', A('clothes', 'shoes05', 'shoes05.mhclo'))]:
    if not os.path.exists(f): raise SystemExit('eksik varlık ' + f)
    parts[os.path.basename(f)] = HumanService.add_mhclo_asset(f, body, asset_type=kind, subdiv_levels=0, material_type=('PROCEDURAL_EYES' if kind == 'eyes' else 'MAKESKIN'))
print('PARTS', {k: v.name for k, v in parts.items() if v})
bpy.ops.wm.save_as_mainfile(filepath=OUT)
print('SAVED', OUT)
