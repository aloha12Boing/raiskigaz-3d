"""Builds the four cylinders in Blender from tools/cylinders.json and the labels in assets/labels.

  blender -b -P tools/build_cylinders.py -- glb       # public/models/<id>.glb. Not used by the site any more:
                                                        # the web stage builds the same shapes in src/stage/bottle.ts
  blender -b -P tools/build_cylinders.py -- stills    # assets/renders/<id>.png + family.png (Cycles)
  blender -b -P tools/build_cylinders.py -- loop      # assets/renders/loop/####.png turntable of the 2000G
  blender -b -P tools/build_cylinders.py -- frames    # assets/renders/frames/<id>/NN.png, 36 steps per bottle (phone travel)

Run tools/make_labels.py first. Shapes follow the owner's product photos; sizes are approximate.
"""
import bpy, bmesh, json, math, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SPECS = {k: v for k, v in json.load(open(os.path.join(ROOT, 'tools', 'cylinders.json'))).items() if not k.startswith('_')}
MODES = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else ['glb']
TAU = math.tau


# ---------------------------------------------------------------- mesh helpers

def new_object(name, verts, faces, uvs=None, parent=None, material=None):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    if uvs:
        layer = mesh.uv_layers.new(name='UVMap')
        i = 0
        for face_uv in uvs:
            for uv in face_uv:
                layer.data[i].uv = uv
                i += 1
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        f.smooth = True
    for e in bm.edges:
        if len(e.link_faces) == 2 and e.calc_face_angle(0) > math.radians(38):
            e.smooth = False
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    if parent:
        obj.parent = parent
    if material:
        mesh.materials.append(material)
    return obj


def lathe(name, profile, segs=72, start=-math.pi, sweep=TAU, closed_profile=False, v_range=None, **kw):
    """Sweeps (radius, z) points around Z. Angle 0 faces -Y (the camera); u = 0.5 is the front."""
    full = abs(sweep - TAU) < 1e-6
    rings = segs if full else segs + 1
    m = len(profile)
    verts = []
    for i in range(rings):
        a = start + sweep * i / segs
        for r, z in profile:
            verts.append((r * math.sin(a), -r * math.cos(a), z))
    faces, uvs = [], []
    z0, z1 = v_range if v_range else (min(p[1] for p in profile), max(p[1] for p in profile))
    span = (z1 - z0) or 1
    jn = m if closed_profile else m - 1
    for i in range(segs):
        i2 = (i + 1) % rings
        for j in range(jn):
            j2 = (j + 1) % m
            faces.append((i * m + j, i2 * m + j, i2 * m + j2, i * m + j2))
            u0, u1 = i / segs, (i + 1) / segs
            v0, v1 = (profile[j][1] - z0) / span, (profile[j2][1] - z0) / span
            uvs.append(((u0, v0), (u1, v0), (u1, v1), (u0, v1)))
    if closed_profile and not full:
        faces.append(tuple(range(m)))
        uvs.append(tuple((0, 0) for _ in range(m)))
        faces.append(tuple(segs * m + j for j in reversed(range(m))))
        uvs.append(tuple((0, 0) for _ in range(m)))
    return new_object(name, verts, faces, uvs, **kw)


def box(name, centre, size, **kw):
    cx, cy, cz = centre
    sx, sy, sz = (s / 2 for s in size)
    v = [(cx + dx * sx, cy + dy * sy, cz + dz * sz) for dx in (-1, 1) for dy in (-1, 1) for dz in (-1, 1)]
    f = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    obj = new_object(name, v, f, **kw)
    bevel = obj.modifiers.new('bevel', 'BEVEL')
    bevel.width = 0.012
    bevel.segments = 3
    return obj


# ---------------------------------------------------------------- materials

def principled(name, color, metallic=0.0, roughness=0.4, coat=0.0, coat_roughness=0.05, image=None):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value = (*color, 1)
    bsdf.inputs['Metallic'].default_value = metallic
    bsdf.inputs['Roughness'].default_value = roughness
    bsdf.inputs['Coat Weight'].default_value = coat
    bsdf.inputs['Coat Roughness'].default_value = coat_roughness
    if image:
        tex = mat.node_tree.nodes.new('ShaderNodeTexImage')
        tex.image = image
        mat.node_tree.links.new(tex.outputs['Color'], bsdf.inputs['Base Color'])
    return mat


def label_rect(spec):
    """Must match tools/make_labels.py."""
    r, h = spec['r'], spec['h']
    return 0.36, (h - 0.5 if spec['top'] == 'cap' else h - r * 0.85 - 0.08)


# ---------------------------------------------------------------- one cylinder

def build(pid, spec, mats):
    r, h = spec['r'], spec['h']
    root = bpy.data.objects.new(pid, None)
    bpy.context.scene.collection.objects.link(root)
    kw = dict(parent=root)

    # steel body
    if spec['top'] == 'cap':
        prof = [(0.0005, 0.05), (r * 0.9, 0.0), (r, 0.08), (r, h - 0.3), (r * 0.9, h - 0.12), (r * 0.4, h - 0.04), (0.0005, h - 0.04)]
    else:
        sh, nr = r * 0.85, r * 0.3
        wall = h - sh - 0.08
        prof = [(0.0005, 0.05), (r * 0.9, 0.0), (r, 0.08), (r, wall)]
        for i in range(1, 17):
            a = i / 16 * math.pi / 2
            prof.append((nr + (r - nr) * math.cos(a), wall + sh * math.sin(a)))
        prof += [(nr, h), (0.0005, h)]
    lathe(pid + '_body', prof, material=mats['paint'], **kw)

    # printed sleeve
    y0, y1 = label_rect(spec)
    lathe(pid + '_label', [(r + 0.004, y0), (r + 0.004, y1)], segs=96, material=mats['label_' + pid], **kw)

    # plastic foot
    if spec['foot'] == 'ring':
        lathe(pid + '_foot', [(r * 0.7, 0.0), (r * 1.04, 0.0), (r * 1.065, 0.03), (r * 1.065, 0.32), (r * 1.04, 0.36), (r * 1.0, 0.36)], material=mats['plastic'], **kw)
    else:
        lathe(pid + '_foot', [(r * 1.0, 0.36), (r * 1.05, 0.335), (r * 1.06, 0.15), (r * 0.8, 0.15)], material=mats['plastic'], **kw)
        legs, arc = 6, math.radians(38)
        for k in range(legs):
            leg = [(r * 0.74, 0.0), (r * 1.01, 0.0), (r * 1.06, 0.04), (r * 1.06, 0.16), (r * 0.74, 0.16)]
            lathe(f'{pid}_leg{k}', leg, segs=8, start=-math.pi + k * TAU / legs - arc / 2, sweep=arc, closed_profile=True, material=mats['plastic'], **kw)

    # top
    top = spec['top']
    if top == 'cap':
        lathe(pid + '_cap', [(r * 1.0, h - 0.5), (r * 1.065, h - 0.47), (r * 1.065, h - 0.05), (r * 1.03, h), (0.17, h), (0.17, h + 0.03), (0.1, h + 0.05), (0.1, h + 0.14), (0.075, h + 0.16), (0.0005, h + 0.16)], material=mats['plastic'], **kw)
    elif top == 'nub':
        nr = r * 0.3
        lathe(pid + '_valve', [(nr * 1.12, h - 0.03), (nr * 1.12, h + 0.05), (0.075, h + 0.07), (0.075, h + 0.15), (0.05, h + 0.17), (0.0005, h + 0.17)], segs=40, material=mats['metal'], **kw)
    elif top == 'spike':
        lathe(pid + '_nozzle', [(r * 0.36, h - 0.03), (r * 0.36, h + 0.09), (0.17, h + 0.13), (0.14, h + 0.3), (0.1, h + 0.35), (0.04, h + 0.7), (0.03, h + 0.72), (0.0005, h + 0.72)], segs=40, material=mats['plastic'], **kw)
    elif top == 'plug':
        nr = r * 0.3
        lathe(pid + '_plug', [(nr * 1.18, h - 0.03), (nr * 1.18, h + 0.06), (0.115, h + 0.08), (0.115, h + 0.2), (0.095, h + 0.22), (0.0005, h + 0.22)], segs=40, material=mats['cream'], **kw)

    # carry handle on the viewer's right
    if spec.get('handle'):
        x = r * 1.065 + 0.15
        box(pid + '_handle', (x, 0, h / 2), (0.05, 0.2, h - 0.5), material=mats['plastic'], **kw)
        box(pid + '_handle_top', (r + 0.11, 0, h - 0.27), (0.22, 0.2, 0.05), material=mats['plastic'], **kw)
        box(pid + '_handle_bottom', (r + 0.11, 0, 0.27), (0.22, 0.2, 0.05), material=mats['plastic'], **kw)
    return root


def total_height(spec):
    return spec['h'] + {'cap': 0.16, 'nub': 0.17, 'spike': 0.72, 'plug': 0.22}[spec['top']]


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mats = {
        'paint': principled('paint', (0.012, 0.012, 0.014), roughness=0.22, coat=1.0, coat_roughness=0.05),
        'plastic': principled('plastic', (0.018, 0.018, 0.02), roughness=0.42),
        'cream': principled('cream', (0.84, 0.79, 0.67), roughness=0.38),
        'metal': principled('metal', (0.22, 0.2, 0.17), metallic=1.0, roughness=0.3)
    }
    for pid in SPECS:
        img = bpy.data.images.load(os.path.join(ROOT, 'assets', 'labels', pid + '.png'))
        mats['label_' + pid] = principled('label_' + pid, (1, 1, 1), roughness=0.3, coat=0.6, coat_roughness=0.1, image=img)
    return mats


# ---------------------------------------------------------------- export

def export_glb():
    out = os.path.join(ROOT, 'public', 'models')
    os.makedirs(out, exist_ok=True)
    for pid, spec in SPECS.items():
        mats = reset()
        root = build(pid, spec, mats)
        bpy.ops.object.select_all(action='DESELECT')
        root.select_set(True)
        for child in root.children:
            child.select_set(True)
        path = os.path.join(out, pid + '.glb')
        bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True, export_image_format='JPEG', export_jpeg_quality=86)
        print('GLB', pid, os.path.getsize(path), 'bytes')


# ---------------------------------------------------------------- render

def setup_render(width, height, samples):
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA'):
        try:
            prefs.compute_device_type = kind
            prefs.get_devices()
            gpus = [d for d in prefs.devices if d.type == kind]
            if gpus:
                for d in prefs.devices:
                    d.use = d.type == kind
                scene.cycles.device = 'GPU'
                print('Cycles device:', kind, [d.name for d in gpus])
                break
        except Exception as err:  # no GPU visible, stay on CPU
            print('GPU', kind, 'unavailable:', err)
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.render.resolution_x = width
    scene.render.resolution_y = height
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    try:
        scene.view_settings.view_transform = 'AgX'
        scene.view_settings.look = 'AgX - Medium High Contrast'
    except Exception:
        pass
    world = bpy.data.worlds.new('world')
    world.use_nodes = True
    world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.004, 0.003, 0.002, 1)
    scene.world = world
    return scene


def area(name, location, size, energy, color, target=(0, 0, 1.6)):
    light = bpy.data.lights.new(name, 'AREA')
    light.shape = 'RECTANGLE'
    light.size, light.size_y = size
    light.energy = energy
    light.color = color
    obj = bpy.data.objects.new(name, light)
    obj.location = location
    bpy.context.scene.collection.objects.link(obj)
    direction = [t - l for t, l in zip(target, location)]
    from mathutils import Vector
    obj.rotation_euler = Vector(direction).to_track_quat('-Z', 'Y').to_euler()
    return obj


def studio(target_z, floor=True):
    """Lights, and optionally a shadow-catcher floor. Pictures that sit on a coloured page are rendered without
    the floor: its shadow fills the frame and shows as a hard rectangle."""
    t = (0, 0, target_z)
    area('key', (-4.5, -4.5, 3.5), (3.5, 6), 190, (1.0, 0.94, 0.86), t)
    area('rim_gold', (4.2, 2.2, 2.4), (0.7, 7), 1100, (1.0, 0.76, 0.36), t)
    area('rim_cold', (-4.6, 3.2, 2.0), (0.5, 7), 520, (0.72, 0.8, 0.86), t)
    area('strip', (1.4, -6, 3.2), (0.22, 6), 150, (1, 1, 1), t)
    area('top', (0, 0, 7.5), (5, 3), 70, (0.96, 0.92, 0.86), t)
    if not floor:
        return
    floor = bpy.data.meshes.new('floor')
    floor.from_pydata([(-30, -30, 0), (30, -30, 0), (30, 30, 0), (-30, 30, 0)], [], [(0, 1, 2, 3)])
    obj = bpy.data.objects.new('floor', floor)
    obj.is_shadow_catcher = True
    bpy.context.scene.collection.objects.link(obj)


def camera(location, target, lens=85):
    cam = bpy.data.cameras.new('cam')
    cam.lens = lens
    obj = bpy.data.objects.new('cam', cam)
    obj.location = location
    from mathutils import Vector
    obj.rotation_euler = (Vector(target) - Vector(location)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.collection.objects.link(obj)
    bpy.context.scene.camera = obj
    return obj


def render_stills():
    out = os.path.join(ROOT, 'assets', 'renders')
    os.makedirs(out, exist_ok=True)
    for pid, spec in SPECS.items():
        mats = reset()
        scene = setup_render(1000, 1400, 192)
        root = build(pid, spec, mats)
        root.rotation_euler[2] = math.radians(14)
        th = total_height(spec)
        studio(th / 2, floor=False)
        camera((0, -th * 3.55, th * 0.62), (0, 0, th * 0.49))
        scene.render.filepath = os.path.join(out, pid + '.png')
        bpy.ops.render.render(write_still=True)

    mats = reset()
    scene = setup_render(2400, 1350, 192)
    x = -2.25
    for pid, spec in SPECS.items():
        root = build(pid, spec, mats)
        root.location[0] = x
        root.rotation_euler[2] = math.radians(14)
        x += 1.5
    studio(1.7, floor=False)
    camera((0, -19.5, 2.6), (0, 0, 1.75))
    scene.render.filepath = os.path.join(out, 'family.png')
    bpy.ops.render.render(write_still=True)


def render_loop(frames=96):
    out = os.path.join(ROOT, 'assets', 'renders', 'loop')
    os.makedirs(out, exist_ok=True)
    pid = 'ew2000'
    spec = SPECS[pid]
    mats = reset()
    scene = setup_render(720, 960, 96)
    root = build(pid, spec, mats)
    th = total_height(spec)
    studio(th / 2)
    camera((0, -th * 3.5, th * 0.6), (0, 0, th * 0.5))
    scene.frame_start, scene.frame_end = 1, frames
    bpy.context.preferences.edit.keyframe_new_interpolation_type = 'LINEAR'
    root.rotation_euler[2] = 0
    root.keyframe_insert('rotation_euler', frame=1)
    root.rotation_euler[2] = TAU
    root.keyframe_insert('rotation_euler', frame=frames + 1)
    scene.render.filepath = os.path.join(out, '')
    bpy.ops.render.render(animation=True)


def render_frames(steps=36):
    for pid, spec in SPECS.items():
        out = os.path.join(ROOT, 'assets', 'renders', 'frames', pid)
        os.makedirs(out, exist_ok=True)
        mats = reset()
        scene = setup_render(600, 840, 72)
        root = build(pid, spec, mats)
        th = total_height(spec)
        studio(th / 2, floor=False)
        camera((0, -th * 3.5, th * 0.62), (0, 0, th * 0.5))
        for n in range(steps):
            root.rotation_euler[2] = math.radians(22) + TAU * n / steps
            scene.render.filepath = os.path.join(out, f'{n:02d}.png')
            bpy.ops.render.render(write_still=True)


if 'glb' in MODES:
    export_glb()
if 'stills' in MODES:
    render_stills()
if 'loop' in MODES:
    render_loop()
if 'frames' in MODES:
    render_frames()
