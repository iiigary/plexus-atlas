# 导出 Z-Anatomy 骨性标志的标注点（每个标志是挂在骨骼下的一个小网格 <名称>.j），用来给损伤标记定高度。
# 用法：blender -b --disable-autoexec <Startup.blend> --python tools/zanatomy/landmarks.py -- <outdir>
# 输出 <outdir>/landmarks.json：{ 标志名: { bone, c: 质心（three 坐标，cm） } }。
# 换算到应用坐标并列出 lesion-sites.js 用到的高度：node tools/zanatomy/build-lumbosacral3d.mjs --landmarks
import bpy, json, sys, os

args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
outdir = args[0] if args else '.'
BONES = {'Hip bone.r', 'Femur.r', 'Tibia.r', 'Fibula.r', 'Sacrum', 'Talus.r', 'Calcaneus.r'}

res = {}
for o in bpy.data.objects:
    # 结构：骨骼 → 标签文字（.t / .s）→ 标注点网格（.j）
    if o.type != 'MESH' or not o.name.endswith('.j') or not o.parent or not o.parent.parent:
        continue
    bone = o.parent.parent.name
    if bone not in BONES:
        continue
    vs = [o.matrix_world @ v.co for v in o.data.vertices]
    if not vs:
        continue
    c = [sum(v[i] for v in vs) / len(vs) for i in range(3)]
    res[o.name[:-2]] = {'bone': bone, 'c': [round(c[0] * 100, 2), round(c[2] * 100, 2), round(-c[1] * 100, 2)]}
with open(os.path.join(outdir, 'landmarks.json'), 'w') as f:
    json.dump(res, f, indent=1)
print('LANDMARKS', len(res))
