"""The typewriter on the desk. One unit is 10 cm. x is right, y is back, z is up.
The app reads the type bar axes and the key names from the nodes. PRINT and R are also in lib/machine.ts."""
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy, bmesh
from kit import *

# ---------- helpers ----------
def boxuv(o):
    me = o.data; uv = me.uv_layers.new(name='UVMap') if not me.uv_layers else me.uv_layers[0]
    for p in me.polygons:
        ax = max(range(3), key=lambda i: abs(p.normal[i]))
        for li in p.loop_indices:
            v = me.vertices[me.loops[li].vertex_index].co; u = ((v.y, v.z), (v.x, v.z), (v.x, v.y))[ax]; uv.data[li].uv = (u[0] / 2, u[1] / 2)

class Part:
    """Everything made inside the block becomes one node."""
    def __init__(s, name, origin=(0, 0, 0), **data): s.name, s.origin, s.data = name, Vector(origin), data
    def __enter__(s): s.before = set(bpy.context.scene.objects); return s
    def __exit__(s, *e):
        dg = bpy.context.evaluated_depsgraph_get(); objs = []
        for o in [o for o in bpy.context.scene.objects if o not in s.before and o.type in ('MESH', 'CURVE', 'FONT')]:
            me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); q = bpy.data.objects.new(s.name, me); bpy.context.scene.collection.objects.link(q)
            if o.type != 'MESH':
                for l in list(me.uv_layers): me.uv_layers.remove(l)
            if 'keepuv' not in o: boxuv(q)
            objs.append(q); bpy.data.objects.remove(o)
        bpy.ops.object.select_all(action='DESELECT')
        for q in objs: q.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        if len(objs) > 1: bpy.ops.object.join()
        q = bpy.context.view_layer.objects.active; q.name = s.name; q.data.transform(Matrix.Translation(-s.origin)); q.location = s.origin; s.obj = q
        for k, v in s.data.items(): q[k] = v

class Tilt:
    """What is built flat inside the block is laid on a sloping face."""
    def __init__(s, x, y, z, deg): s.m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(radians(deg), 4, 'X')
    def __enter__(s): s.before = set(bpy.context.scene.objects); return s
    def __exit__(s, *e):
        for o in bpy.context.scene.objects:
            if o not in s.before: o.matrix_basis = s.m @ o.matrix_basis
        bpy.context.view_layer.update()
    def at(s, x, y, z): return s.m @ Vector((x, y, z))

def at(o, x=0, y=0, z=0): o.data.transform(Matrix.Translation((x, y, z))); return o
def rod(a, b, r, m, segs=24, r2=None):
    a, b = Vector(a), Vector(b); L = (b - a).length; e = min(r, L) * .15; r2 = r if r2 is None else r2
    o = lathe([(0, 0), (r - e, 0), (r, e), (r2, L - e), (r2 - e, L), (0, L)], m, segs); o.data.transform((b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4()); return at(o, *a)
def cyl(r, z0, h, m, x=0, y=0, bev=.012, segs=64): return at(lathe([(r, z0), (r, z0 + h - bev), (r - bev, z0 + h), (0, z0 + h)], m, segs), x, y)
def ring(r0, r1, z0, h, m, x=0, y=0, segs=96, bev=.006): return at(lathe([(r0, z0), (r0, z0 + h - bev), (r0 + bev, z0 + h), (r1 - bev, z0 + h), (r1, z0 + h - bev), (r1, z0)], m, segs), x, y)
def tube(points, r, m, res=10, flat=1):
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 4; c.resolution_u = res; c.use_fill_caps = True
    s = c.splines.new('BEZIER'); s.bezier_points.add(len(points) - 1)
    for b, p in zip(s.bezier_points, points): b.co = p; b.handle_left_type = b.handle_right_type = 'AUTO'
    o = bpy.data.objects.new('c', c); bpy.context.scene.collection.objects.link(o); c.materials.append(m); return o
def word(t, s, x, y, z, m, font=FONT_DIN, **k): o = text(t, s, x, y, z, m, font=font, depth=.001, **k); o.data.resolution_u = 4; return o
def side(profile, w, m, bevel, segs=4):
    """A side view, (y, z) points, pulled out to the width w."""
    bm = bmesh.new(); vs = [bm.verts.new((-w / 2, y, z)) for y, z in profile]; f = bm.faces.new(vs)
    r = bmesh.ops.extrude_face_region(bm, geom=[f])
    for v in r['geom']:
        if isinstance(v, bmesh.types.BMVert): v.co.x = w / 2
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    if bevel: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=segs, profile=.5, affect='EDGES', clamp_overlap=True)
    return add(bm, m, 30)
def cut(o, tool):
    m = o.modifiers.new('b', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = tool; m.solver = 'EXACT'; m.material_mode = 'TRANSFER'
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='b'); bpy.data.objects.remove(tool)
def soften(o, w=.012):
    for p in o.data.polygons: p.use_smooth = True
    b = o.modifiers.new('v', 'BEVEL'); b.width = w; b.segments = 3; b.limit_method = 'ANGLE'; b.angle_limit = radians(38); b.miter_outer = 'MITER_ARC'
    n = o.modifiers.new('n', 'WEIGHTED_NORMAL'); n.keep_sharp = False; n.weight = 80

# ---------- the machine ----------
W = 3.3
PRINT = Vector((0, .70, 1.02))                       # where the letters meet the paper
R = .19; AXLE = Vector((0, PRINT.y + R, PRINT.z))    # the rubber roller
T = radians(20); UP = Vector((0, -sin(T), cos(T))); FRONT = Vector((0, -cos(T), -sin(T))); RIGHT = Vector((1, 0, 0))
H, RP = .42, .22; HUB = PRINT - UP * H; BAR = math.hypot(H, RP)      # the type bars turn around a half ring below the print point

ROWS = [('1234567890-', -1.07, -.50, .595), ('QWERTYUIOP', -.975, -.71, .525), ("ASDFGHJKL;'", -.92, -.92, .455), ('ZXCVBNM,./', -.82, -1.13, .385)]
# Second letter: the Indian InScript layout
HINDI = dict(zip('QWERTYUIOPASDFGHJKLCVBNM', 'औ ऐ आ ई ऊ ब ह ग द ज ओ ए अ इ उ प र क त म न व ल स'.split()))
NAMES = {'-': 'Minus', ';': 'Semicolon', "'": 'Quote', ',': 'Comma', '.': 'Period', '/': 'Slash'}
OVER = {'-': '– ', ';': ':', "'": '"', ',': ';', '.': ':', '/': '?', '1': '!', '2': '@', '3': '#', '4': '₹', '5': '%', '6': '^', '7': '&', '8': '*', '9': '(', '0': ')'}

def typewriter():
    shell = mat('shell', (.80, .74, .62), .38, 0, .35); dark = mat('well', (.018, .018, .020), .55); steel = mat('steel', (.72, .73, .75), .24, 1); black = mat('rubber', (.020, .020, .022), .48)
    cap = mat('cap', (.86, .82, .73), .32, 0, .4); ink = mat('legend', (.035, .032, .03), .5); hot = mat('accent', (.78, .11, .025), .32, 0, .5); brass = mat('brass', (.74, .50, .20), .26, 1); ribbon = mat('ribbon', (.03, .03, .035), .8); red = mat('ribbonred', (.45, .02, .015), .8)
    trim = mat('trim', (.10, .10, .11), .42); lamp = mat('lamp', (1, .42, .10), .4, emit=2); screen = mat('counter', (.9, .88, .8), .5); mark = mat('mark', (.93, .90, .84), .5); plate = mat('wordmark', (.05, .045, .04), .45)
    nag = HERE + '/nagari.ttf'

    with Part('Body') as body:
        o = side([(-1.62, .07), (-1.62, .25), (-1.55, .335), (-.30, .600), (.10, .800), (.62, .885), (.66, .70), (1.40, .70), (1.46, .62), (1.46, .07)], W, shell, .075, 5)
        cut(o, prism(rrect(2.72, 1.20, .10, 0, -.905), .12, 1, dark))                     # room for the keys
        c = lathe([(0, 0), (.76, 0), (.76, 1.2), (0, 1.2)], dark, 96); c.data.transform(Matrix.Translation(HUB - UP * .16) @ Matrix.Rotation(T, 4, 'X')); cut(o, c)
        soften(o)
    # everything fixed to the shell
    with Part('Frame'):
        for x in (-1.36, 1.36):
            for y in (-1.38, 1.22): cyl(.12, 0, .085, black, x, y, .02, 32)
        frame(rrect(2.76, 1.24, .12, 0, -.905), rrect(2.715, 1.195, .10, 0, -.905), 0, .012, brass, .003).data.transform(Matrix.Translation((0, 0, .4775 + .905 * .212 - .004)) @ Matrix.Shear('XY', 4, (0, 0)) @ Matrix(((1, 0, 0, 0), (0, 1, 0, 0), (0, .212, 1, 0), (0, 0, 0, 1))))
        # half ring that holds the type bars
        M = Matrix.Translation(HUB) @ Matrix.Rotation(T, 4, 'X')
        pts = [(q * cos(radians(a)), q * sin(radians(a))) for q, s in ((.285, range(180, 361, 6)), (.165, range(360, 179, -6))) for a in s]
        prism(pts, -.06, .055, steel, .01).data.transform(M)
        for k in range(43):
            a = radians(-90 - 81 + 162 * k / 42); b = bar(.17 * cos(a), .17 * sin(a), .28 * cos(a), .28 * sin(a), .0045, -.010, .034, steel); b.data.transform(M)
        rod((-1.55, AXLE.y - .10, .765), (1.55, AXLE.y - .10, .765), .032, steel); rod((-1.55, AXLE.y + .22, .765), (1.55, AXLE.y + .22, .765), .032, steel)
        for x in (-1.5, 1.5): prism(rrect(.10, .52, .03, x, AXLE.y + .06), .69, .13, trim, .02)
        # guides on both sides of the print point, with the ribbon between them
        for s in (-1, 1): tube([(s * .30, .48, .83), (s * .20, .56, .93), (s * .115, PRINT.y - .055, 1.00)], .012, steel); prism(rrect(.030, .012, .004, s * .115, PRINT.y - .055), .955, .115, steel, .003)
        # plate between keys and type bars
        with Tilt(0, -.10, .700, 27.8):
            word('MANUSCRIPTA', .092, 0, -.015, .001, plate, spacing=1.22)
            prism(rrect(.52, .20, .035, 1.06, 0), 0, .016, trim, .006); frame(rrect(.46, .145, .02, 1.06, 0), rrect(.43, .115, .012, 1.06, 0), .014, .010, steel, .003)
            prism(rrect(.36, .085, .042, -1.02, 0), 0, .012, trim, .005)
            for k, m in enumerate((dark, hot, mark)): cyl(.014, .010, .004, m, -1.02 + (k - 1) * .115, .062, .002, 20)
        # caps over the ribbon spools, cut like a jali screen
        for s in (-1, 1):
            with Tilt(s * 1.02, .345, .838, 9.3):
                ring(.262, .300, 0, .030, brass, segs=96); cyl(.264, 0, .006, dark, segs=64)
                for k in range(16):
                    a = 2 * pi * k / 16; b = 2 * pi * (k + 5) / 16; q = .262; bar(q * cos(a), q * sin(a), q * cos(b), q * sin(b), .011, .010, .012, brass)
                ring(.075, .100, .008, .018, brass, segs=48)
    # the ribbon hangs below the line and jumps up with every stroke
    with Part('Ribbon', PRINT, lift=.075):
        for z, m in ((.933, ribbon), (.903, red)):
            L = [(-.70, .335), (-.42, .50), (-.115, PRINT.y - .046), (.115, PRINT.y - .046), (.42, .50), (.70, .335)]; zz = [-.005, -.002, 0, 0, -.002, -.005]
            bm = bmesh.new(); v = [(bm.verts.new((x, y, z + d)), bm.verts.new((x, y, z + d + .030))) for (x, y), d in zip(L, zz)]
            for p, q in zip(v, v[1:]): bm.faces.new((p[0], q[0], q[1], p[1]))
            o = add(bm, m); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .004

    for s, n in ((-1, 'SpoolL'), (1, 'SpoolR')):
        t = Tilt(s * 1.02, .345, .838, 9.3)
        with Part(n, t.at(0, 0, 0), axis=list(t.m.to_3x3() @ Vector((0, 0, 1)))):
            with t: cyl(.060, 0, .034, steel, segs=48); bar(-.045, 0, .045, 0, .014, .034, .010, hot, .003)
    with Part('Counter'):
        with Tilt(0, -.10, .700, 27.8):
            o = prism(box(.43, .115, 1.06, 0), .0165, .001, screen); uv = o.data.uv_layers.new(name='UVMap'); o['keepuv'] = 1
            for l in o.data.loops: v = o.data.vertices[l.vertex_index].co; uv.data[l.index].uv = ((v.x - 1.06) / .43 + .5, v.y / .115 + .5)
    t = Tilt(0, -.10, .700, 27.8)
    with Part('Ink', t.at(-1.02, 0, 0), travel=.115):
        with t: prism(rrect(.085, .060, .028, -1.02, 0), .010, .036, steel, .010); prism(box(.008, .045, -1.02, 0), .0455, .002, hot)
    with Part('Lamp', t.at(-.66, 0, 0)):
        with t: ring(.044, .058, 0, .018, steel, -.66, 0, 48); cyl(.043, 0, .026, lamp, -.66, 0, .012, 40)

    # ---------- keys ----------
    def key(name, x, y, z, w=.158, top='', low='', m=cap, tm=ink):
        with Part('K_' + name, (x, y, z)):
            r = .079
            if w > .16:
                frame(rrect(w, r * 2, r * .97, x, y, 10), rrect(w - .022, r * 2 - .022, (r - .011) * .97, x, y, 10), z - .030, .032, steel, .005); prism(rrect(w - .022, r * 2 - .022, (r - .011) * .97, x, y, 10), z - .026, .022, m, .006)
            else: ring(.068, r, z - .030, .032, steel, x, y, 40, .006); at(lathe([(.068, z - .026), (.068, z - .004), (.050, z - .008), (0, z - .011)], m, 40), x, y)
            rod((x, y, z - .03), (x, y + .02, .16), .013, steel, 10); bar(x, y + .02, x, -.33, .012, .165, .022, steel)
            h = z - .0072 if w < .17 else z - .004
            if low: word(top, .062, x - .024, y + .016, h, tm); word(low, .046, x + .026, y - .024, h, hot if low in HINDI.values() else tm, font=nag if low in HINDI.values() else FONT_DIN)
            elif top: word(top, .066 if len(top) < 2 else .044, x, y, h, tm)
    order = []
    for row, x0, y, z in ROWS:
        for k, ch in enumerate(row): order.append((x0 + .195 * k, ch)); key(NAMES.get(ch, ch), x0 + .195 * k, y, z, top=ch, low=HINDI.get(ch) or OVER.get(ch, '').strip())
    key('Backspace', 1.165, -.50, .595, .25, 'BACK', m=trim, tm=mark); key('Tab', -1.205, -.71, .525, .25, 'TAB', m=trim, tm=mark); key('Enter', 1.12, -.71, .525, .34, 'NEW LINE', m=hot, tm=mark)
    key('Lock', -1.17, -.92, .455, .25, 'LOCK', m=trim, tm=mark); key('ShiftL', -1.115, -1.13, .385, .36, 'SHIFT', m=trim, tm=mark); key('ShiftR', 1.18, -1.13, .385, .26, 'SHIFT', m=trim, tm=mark)
    with Part('K_Space', (0, -1.335, .335)): prism(rrect(1.62, .125, .055, 0, -1.335), .295, .040, cap, .018, segs=4); [rod((x, -1.335, .30), (x, -1.32, .14), .014, steel, 10) for x in (-.6, .6)]

    # ---------- type bars ----------
    for k, (_, ch) in enumerate(sorted(order)):
        a = radians(-78 + 156 * k / 41); out = FRONT * cos(a) + RIGHT * sin(a); p = HUB + out * RP; ax = out.cross(UP)
        with Part('B_' + NAMES.get(ch, ch), p, axis=list(ax), swing=math.atan2(H, -RP)):
            M = Matrix.Translation(p) @ Matrix((ax, out, UP)).transposed().to_4x4()
            for o in (prism([(-.005, 0), (.005, 0), (.005, BAR - .05), (-.005, BAR - .05)], -.011, .022, steel, .002, segs=1), prism(box(.032, .062, 0, BAR - .028), -.018, .044, steel, .006, segs=2)): o.data.transform(M)

    # ---------- carriage ----------
    y, z = AXLE.y, AXLE.z; dull = mat('shade', (.30, .28, .24), .5)
    with Part('Carriage', (0, 0, 0)):
        for s in (-1, 1):
            o = prism(rrect(.60, .46, .15, 0, 0), 0, .085, shell, .022, segs=4); o.data.transform(Matrix.Translation((s * 1.335 - .0425, y + .06, z - .035)) @ Matrix.Rotation(pi / 2, 4, 'Z') @ Matrix.Rotation(pi / 2, 4, 'X'))
            ring(.03, .055, 0, .012, steel, segs=40).data.transform(Matrix.Translation((s * 1.38, y, z)) @ Matrix.Rotation(s * pi / 2, 4, 'Y'))
            # bail: a thin rod with rollers that keeps the paper flat
            tube([(s * 1.29, y + .02, z + .19), (s * 1.27, y - .12, z + .215), (s * 1.22, y - .175, z + .20)], .013, steel)
        rod((-1.22, y - .175, z + .20), (1.22, y - .175, z + .20), .013, steel, 16)
        for x in (-.72, .72): rod((x - .05, y - .175, z + .20), (x + .05, y - .175, z + .20), .036, black, 28)
        prism(rrect(2.64, .56, .03, 0, y + .06), .800, .028, trim, .008)
        # paper table with a jali band
        with Tilt(0, y + .235, z + .02, 66):
            prism(rrect(2.36, .56, .05, 0, .28), -.02, .022, shell, .008); frame(rrect(2.24, .44, .03, 0, .28), rrect(2.21, .41, .025, 0, .28), .001, .006, brass, .002)
            n = 18; w = 2.18 / n
            for k in range(n):
                cx = -1.09 + w * (k + .5)
                for j in range(3):
                    cy = .28 + (j - 1) * .125; q = 8; P = [((.052 if i % 2 == 0 else .030) * cos(pi * i / q), (.052 if i % 2 == 0 else .030) * sin(pi * i / q)) for i in range(2 * q)]; prism([(cx + a, cy + b) for a, b in P], .001, .004, brass, .001, segs=1); cyl(.012, .004, .004, hot, cx, cy, .001, 12)
        # scale in front of the roller
        with Tilt(0, y - .245, z - .115, 62):
            prism(rrect(2.46, .085, .012, 0, 0), 0, .010, steel, .003)
            for k in range(97): prism(box(.004, .030 if k % 10 == 0 else .018 if k % 5 == 0 else .011, -1.2 + .025 * k, .040 - (.015 if k % 10 == 0 else .009 if k % 5 == 0 else .0055)), .010, .001, ink)
            for k in range(0, 97, 10): word(str(k), .032, -1.2 + .025 * k, -.017, .010, ink)
        for x in (-1.05, 1.05): prism(rrect(.05, .075, .012, x, y - .245), z - .075, .030, hot, .008)     # margin stops
    with Part('Platen', AXLE):
        o = rod((-1.27, y, z), (1.27, y, z), R, black, 96)
        for s in (-1, 1):
            rod((s * 1.27, y, z), (s * 1.46, y, z), .035, steel)
            pts = [((.165 - .007 * (k % 2)) * cos(pi * k / 30), (.165 - .007 * (k % 2)) * sin(pi * k / 30)) for k in range(60)]
            prism(pts, 0, .13, black, .012, segs=2).data.transform(Matrix.Translation((s * 1.44, y, z)) @ Matrix.Rotation(s * pi / 2, 4, 'Y')); at(lathe([(.125, 0), (.12, .012), (.02, .016), (0, .016)], steel, 48), 0, 0, .13).data.transform(Matrix.Translation((s * 1.44, y, z)) @ Matrix.Rotation(s * pi / 2, 4, 'Y'))
            at(cyl(.016, 0, .006, hot, .08, 0, .002, 16), 0, 0, .143).data.transform(Matrix.Translation((s * 1.44, y, z)) @ Matrix.Rotation(s * pi / 2, 4, 'Y'))
    lx, ly = -1.335, y - .10; lz = z + .235
    with Part('Return', (lx, ly, lz)):
        cyl(.052, lz - .06, .085, steel, lx, ly, .01, 40); cyl(.024, lz + .025, .006, hot, lx, ly, .002, 24)
        o = tube([(lx, ly, lz), (lx - .17, ly - .16, lz + .005), (lx - .24, ly - .42, lz - .04), (lx - .22, ly - .66, lz - .10)], .026, steel, 14); rod((lx - .223, ly - .60, lz - .085), (lx - .215, ly - .74, lz - .12), .038, black, 28)

def shadows(px=1024):
    """Bakes how much each spot of the shell is shaded by its surroundings."""
    s = bpy.context.scene; s.cycles.samples = 48; o = bpy.data.objects['Body']; me = o.data; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    uv = me.uv_layers.new(name='AO'); me.uv_layers.active = uv; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=radians(60), island_margin=.003); bpy.ops.object.mode_set(mode='OBJECT')
    im = bpy.data.images.new('ao', px, px); im.colorspace_settings.name = 'Non-Color'
    for m in me.materials: n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = im; m.node_tree.nodes.active = n; n.name = 'AOT'
    w = bpy.data.worlds.new('w'); s.world = w; w.light_settings.distance = .9; bpy.ops.object.bake(type='AO', margin=4)
    im.filepath_raw = f'{HERE}/out/typewriter-ao.png'; im.file_format = 'PNG'; im.save()
    for m in me.materials: m.node_tree.nodes.remove(m.node_tree.nodes['AOT'])
    me.uv_layers.active = me.uv_layers[0]

def portrait(name, loc=(-2.6, -6.6, 5.2), aim=(0, .05, .55), lens=62, px=1200):
    s = bpy.context.scene; s.cycles.samples = 48; s.render.resolution_x, s.render.resolution_y = px, int(px * .72)
    cam = s.camera; cam.data.type = 'PERSP'; cam.data.lens = lens; cam.location = loc; cam.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); render(name)

if __name__ == '__main__':
    flags = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; os.makedirs(HERE + '/out', exist_ok=True); reset(640, 4, 460); typewriter()
    if 'noao' not in flags: shadows()
    bpy.ops.object.select_all(action='DESELECT')
    for o in bpy.context.scene.objects: o.select_set(o.type == 'MESH')
    bpy.ops.export_scene.gltf(filepath=f'{HERE}/out/typewriter.glb', export_format='GLB', use_selection=True, export_yup=True, export_apply=True, export_animations=False, export_materials='EXPORT', export_extras=True)
    print('Saved', len(bpy.context.scene.objects), sum(len(o.data.polygons) for o in bpy.context.scene.objects if o.type == 'MESH'))
    if 'nopic' not in flags: studio(1.5); portrait('a'); portrait('b', (.35, -3.0, 3.0), (.35, -.62, .5), 60)
