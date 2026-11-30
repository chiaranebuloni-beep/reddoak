"""
Bozze di ambientazioni alternative per la hall (richiesta dell'utente del 30/11/2026: «fammi in locale le
proposte B, C, D, non toccare Vercel»).

Parte dalla stanza approvata (blender/stanza.blend), la cambia SOLO in memoria e fa una foto a 360 gradi veloce
e sgranata. NON salva stanza.blend e NON tocca public/stanza/: scrive in public/prove/<lettera>/ (panorama.jpg e
stanza.json), cartella che resta fuori da Vercel e da GitHub. Gli schermi dei progetti restano dove sono, così
bollini e frecce del sito funzionano uguale.

  b  la hall attorno alle querce: stessa stanza, con grandi querce rosse vere tra uno schermo e l'altro
  c  la grande serra: via muri e soffitto, una cupola di ferro bianco aperta sul cielo, alberi e piante ovunque
  d  la galleria (il «quartiere»): ogni schermo dentro un grande arco di pietra, cupola di ferro scuro, lampioni

Uso (dalla cartella del progetto), circa 2-4 minuti per bozza:
  /Applications/Blender.app/Contents/MacOS/Blender --background blender/stanza.blend \
      --python blender/prove/bozze_ambientazioni.py -- b
Sul sito in locale si guardano con ?stanza=b (o c, d) nell'indirizzo.
"""
import bpy, bmesh, sys, os, math, json, random, time
from mathutils import Vector, Matrix

QUALE = sys.argv[sys.argv.index("--") + 1].lower()
assert QUALE in ("b", "c", "d"), "variante sconosciuta"
PROGETTO = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DEST = os.path.join(PROGETTO, "public", "prove", QUALE)
os.makedirs(DEST, exist_ok=True)
scena = bpy.context.scene
rng = random.Random(7)
ANGOLI = (-72, -36, 0, 36, 72)   # dove stanno i cinque schermi (0 = dritto davanti a chi entra)
R_SCHERMI = 15.7

coll = bpy.data.collections.new("Bozza " + QUALE.upper())
scena.collection.children.link(coll)


def verso(gradi):
    """Da chi guarda: 0 = dritto davanti (+Y), positivo = verso destra."""
    a = math.radians(gradi)
    return Vector((math.sin(a), math.cos(a), 0.0))


def destra(gradi):
    a = math.radians(gradi)
    return Vector((math.cos(a), -math.sin(a), 0.0))


def mat(nome):
    return bpy.data.materials[nome]


def nuovo_mat(nome, rgb, ruvido=0.5, metallo=0.0, luce=0.0):
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    p = next(n for n in m.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    p.inputs["Base Color"].default_value = (*rgb, 1.0)
    p.inputs["Roughness"].default_value = ruvido
    p.inputs["Metallic"].default_value = metallo
    if luce:
        p.inputs["Emission Color"].default_value = (*rgb, 1.0)
        p.inputs["Emission Strength"].default_value = luce
    return m


def elimina(prova):
    via = [o for o in bpy.data.objects if prova(o)]
    for o in via:
        bpy.data.objects.remove(o, do_unlink=True)
    return len(via)


def uv_metri(ob, lato=2.0):
    """Stende le texture vere in metri (un riquadro ogni 'lato' metri), guardando ogni faccia di fronte."""
    me = ob.data
    uv = me.uv_layers[0] if me.uv_layers else me.uv_layers.new(name="UVMap")
    for poly in me.polygons:
        n = poly.normal
        asse = max(range(3), key=lambda i: abs(n[i]))
        for li in poly.loop_indices:
            co = me.vertices[me.loops[li].vertex_index].co
            u, v = ((co.y, co.z), (co.x, co.z), (co.x, co.y))[asse]
            uv.data[li].uv = (u / lato, v / lato)
    return ob


def da_bmesh(nome, bm, materiale):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(nome, me)
    me.materials.append(materiale)
    coll.objects.link(ob)
    return ob


def scatola(nome, larga, profonda, alta, centro, gradi, materiale):
    """Una scatola girata verso il centro della stanza: 'larga' lungo lo schermo, 'profonda' verso chi guarda."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    m = Matrix.Identity(4)
    d, v = destra(gradi), verso(gradi)
    m.col[0][:3] = d * larga
    m.col[1][:3] = v * profonda
    m.col[2][:3] = Vector((0, 0, 1)) * alta
    m.col[3][:3] = centro
    bmesh.ops.transform(bm, matrix=m, verts=bm.verts)
    return uv_metri(da_bmesh(nome, bm, materiale))


def arco_pieno(nome, gradi, centro, r_dentro, r_fuori, profondo, materiale, passi=28):
    """Mezzo anello (un arco a tutto sesto) in piedi, girato verso il centro della stanza."""
    bm = bmesh.new()
    d, v = destra(gradi), verso(gradi)
    davanti, dietro = [], []
    for i in range(passi + 1):
        t = math.pi * i / passi
        for r in (r_dentro, r_fuori):
            p = Vector(centro) + d * (math.cos(t) * r) + Vector((0, 0, math.sin(t) * r))
            davanti.append(bm.verts.new(p - v * profondo / 2))
            dietro.append(bm.verts.new(p + v * profondo / 2))
    for i in range(passi):
        a, b, c, e = 2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2
        bm.faces.new((davanti[a], davanti[b], davanti[c], davanti[e]))
        bm.faces.new((dietro[e], dietro[c], dietro[b], dietro[a]))
        bm.faces.new((davanti[a], davanti[e], dietro[e], dietro[a]))
        bm.faces.new((davanti[c], davanti[b], dietro[b], dietro[c]))
    return uv_metri(da_bmesh(nome, bm, materiale))


def fascia_curva(nome, raggio, spessore, z0, z1, da, a, materiale, passi=80):
    """Una fascia che segue l'arco della stanza (un cornicione, un basamento)."""
    bm = bmesh.new()
    giro = []
    for i in range(passi + 1):
        g = da + (a - da) * i / passi
        u = verso(g)
        giro.append([bm.verts.new(u * r + Vector((0, 0, z))) for r in (raggio, raggio + spessore) for z in (z0, z1)])
    for i in range(passi):
        p, q = giro[i], giro[i + 1]
        for x, y in ((0, 1), (1, 3), (3, 2), (2, 0)):
            bm.faces.new((p[x], p[y], q[y], q[x]))
    return uv_metri(da_bmesh(nome, bm, materiale))


def tubo(nome, punti, raggio, materiale, chiuso=False):
    """Un tondino di ferro che segue una linea (costole e anelli delle cupole, pali dei lampioni)."""
    cu = bpy.data.curves.new(nome, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = raggio
    cu.bevel_resolution = 3
    cu.use_fill_caps = True
    s = cu.splines.new("POLY")
    s.points.add(len(punti) - 1)
    for p, co in zip(s.points, punti):
        p.co = (*co, 1.0)
    s.use_cyclic_u = chiuso
    cu.materials.append(materiale)
    ob = bpy.data.objects.new(nome, cu)
    coll.objects.link(ob)
    return ob


def copia(origine, nome, loc, scala=1.0, gira=None, _padre=None):
    """Copia un gruppo della stanza (un albero, una pianta) con tutto quello che gli è attaccato.
    Le forme sono condivise con l'originale: cento copie pesano come una."""
    o = bpy.data.objects[origine] if isinstance(origine, str) else origine
    c = o.copy()
    c.name = nome
    coll.objects.link(c)
    if _padre is None:
        c.parent = None
        c.location = loc
        c.scale = (scala, scala, scala)
        c.rotation_euler = (0, 0, rng.uniform(0, 6.28) if gira is None else gira)
    else:
        c.parent = _padre
        c.matrix_parent_inverse = o.matrix_parent_inverse.copy()
    for figlio in o.children:
        copia(figlio, f"{nome} · {figlio.name.split(' · ')[-1]}", None, _padre=c)
    return c


def cupola(nome, ferro, r_piede, z_piede, z_gronda, r_cima, z_cima, ogni=12, tondino=0.09):
    """Una cupola di ferro: costole che salgono dritte fino alla gronda e poi piegano verso l'anello in cima,
    tenute insieme da anelli orizzontali. Senza vetri: il cielo vero si vede attraverso."""
    def punto(g, t):
        # t da 0 (al piede) a 1 (alla gronda) a 2 (in cima)
        if t <= 1:
            return verso(g) * r_piede + Vector((0, 0, z_piede + (z_gronda - z_piede) * t))
        f = (t - 1) * math.pi / 2
        return verso(g) * (r_cima + (r_piede - r_cima) * math.cos(f)) + Vector((0, 0, z_gronda + (z_cima - z_gronda) * math.sin(f)))
    for g in range(0, 360, ogni):
        tubo(f"{nome} · costola {g}", [punto(g, t / 12) for t in range(0, 25)], tondino, ferro)
    for k, t in enumerate((0.34, 0.67, 1.0, 1.33, 1.67, 2.0)):
        tubo(f"{nome} · anello {k + 1}", [punto(g, t) for g in range(0, 360, 3)], tondino * (1.5 if t in (1.0, 2.0) else 0.75), ferro, chiuso=True)


# ================================================================ le tre proposte
def proposta_b():
    """La hall attorno alle querce: la stanza resta, tra uno schermo e l'altro salgono grandi querce rosse."""
    # appena davanti alle vetrate, e non troppo larghe: i rami non devono finire sopra i loghi degli schermi
    for g in (-54, -18, 18, 54):
        p = verso(g) * 16.0
        copia("Quercia rossa destra", f"Grande quercia {g}", (p.x, p.y, 0), scala=rng.uniform(1.5, 1.65))
    # due ancora più grandi ai lati, più vicine, a fare da quinta
    for g in (-88, 88):
        p = verso(g) * 11.5
        copia("Quercia rossa destra", f"Quercia di quinta {g}", (p.x, p.y, 0), scala=2.15)


def proposta_c():
    """La grande serra: niente muri né soffitto, una cupola di ferro bianco e il verde che cresce attorno agli schermi."""
    soffitto = bpy.data.collections["Soffitto (nascosto nella vista, si vede nel render)"]
    nomi = {o.name for o in soffitto.objects}
    tolti = elimina(lambda o: o.name in nomi or o.name.startswith(("Muro di fondo", "Boiserie", "Gola luminosa", "Vetrata", "VETRATA", "Parete reception", "Motto", "Reddoak · foglia", "Faro parete", "Soffitto")))
    print("Serra: tolti", tolti, "pezzi di muri e soffitto")
    bianco = nuovo_mat("Ferro bianco", (0.86, 0.87, 0.84), ruvido=0.42)
    cupola("Serra", bianco, r_piede=19.4, z_piede=0.0, z_gronda=8.0, r_cima=2.6, z_cima=19.0, tondino=0.13)
    # l'insegna Reddoak ora è appesa a due anelli di ferro
    for z in (11.55, 13.25):
        tubo(f"Trave insegna {z}", [verso(g) * 16.55 + Vector((0, 0, z)) for g in range(-30, 31, 2)], 0.07, bianco)
    # un basso muretto di pietra tutto intorno, con la terra dentro: le aiuole
    fascia_curva("Aiuola · muretto", 16.95, 0.35, 0.0, 0.55, -180, 180, mat("Cemento fioriere"), passi=160)
    fascia_curva("Aiuola · terra", 17.3, 2.1, 0.0, 0.5, -180, 180, mat("Terriccio"), passi=160)
    # gli alberi stanno DIETRO la linea degli schermi, alti: le chiome spuntano sopra e tra gli schermi senza
    # coprire i loghi. Due querce rosse ai lati dello schermo centrale, verdi le altre.
    for g in (-90, -54, -18, 18, 54, 90):
        p = verso(g) * 17.5
        rossa = abs(g) == 18
        copia("Quercia rossa destra" if rossa else "Albero ingresso destra", f"Albero serra {g}", (p.x, p.y, 0), scala=rng.uniform(2.25, 2.6))
    for g in (-72, -36, 0, 36, 72):
        p = verso(g) * 18.0
        copia("Albero ingresso destra", f"Albero serra dietro {g}", (p.x, p.y, 0), scala=rng.uniform(2.5, 2.8))
    # il sottobosco, fitto: piante grandi tra uno schermo e l'altro, su tre file
    k = 0
    for g in range(-104, 105, 4):
        da_schermo = min(abs(g - a) for a in ANGOLI)
        for r, origine, s0, s1 in ((17.6, "Pianta ingresso 1a", 2.6, 3.6), (16.4, "Pianta ingresso 1a", 1.9, 2.7), (15.3, "Pianta arco 1", 2.2, 3.0)):
            if da_schermo < (9 if r < 16 else 7.5):
                continue  # davanti e subito ai lati dello schermo si lascia libero
            p = verso(g + rng.uniform(-1.5, 1.5)) * (r + rng.uniform(-0.3, 0.3))
            copia(origine, f"Verde serra {k}", (p.x, p.y, 0.3 if r > 17 else 0.0), scala=rng.uniform(s0, s1))
            k += 1
    print("Serra:", k, "piante")
    scena.view_settings.exposure = -0.35  # senza soffitto entra molta più luce


def proposta_d():
    """La galleria: ogni schermo dentro un grande arco di pietra, un cornicione, una cupola di ferro scuro, lampioni."""
    soffitto = bpy.data.collections["Soffitto (nascosto nella vista, si vede nel render)"]
    nomi = {o.name for o in soffitto.objects}
    tolti = elimina(lambda o: o.name in nomi or o.name.startswith(("Boiserie", "Gola luminosa", "Soffitto")) or "fascia alta" in o.name)
    print("Galleria: tolti", tolti, "pezzi")
    pietra = mat("Pavimento in pietra")
    ferro = nuovo_mat("Ferro scuro", (0.035, 0.04, 0.045), ruvido=0.4, metallo=0.6)
    globo = nuovo_mat("Globo acceso", (1.0, 0.86, 0.66), luce=9.0)
    for g in ANGOLI:
        base = verso(g) * (R_SCHERMI - 0.75)
        d = destra(g)
        for lato in (-1, 1):
            scatola(f"Arco {g} · pilastro {lato}", 1.0, 0.9, 10.7, base + d * (3.6 * lato) + Vector((0, 0, 5.35)), g, pietra)
            scatola(f"Arco {g} · zoccolo {lato}", 1.25, 1.15, 0.9, base + d * (3.6 * lato) + Vector((0, 0, 0.45)), g, pietra)
            scatola(f"Arco {g} · capitello {lato}", 1.25, 1.15, 0.35, base + d * (3.6 * lato) + Vector((0, 0, 10.75)), g, pietra)
        arco_pieno(f"Arco {g} · volta", g, base + Vector((0, 0, 10.9)), 3.1, 4.1, 0.9, pietra)
        scatola(f"Arco {g} · chiave", 0.7, 1.05, 1.25, base + Vector((0, 0, 14.55)), g, pietra)
    # il cornicione che corre sopra gli archi, e da lì la cupola di ferro e cielo
    fascia_curva("Cornicione", 15.0, 1.9, 15.2, 16.1, -180, 180, pietra, passi=160)
    fascia_curva("Cornicione · aggetto", 14.7, 0.5, 16.1, 16.35, -180, 180, pietra, passi=160)
    fascia_curva("Attico", 15.6, 1.3, 14.0, 15.2, -180, 180, mat("Intonaco"), passi=160)
    cupola("Galleria", ferro, r_piede=15.9, z_piede=16.3, z_gronda=17.6, r_cima=2.4, z_cima=25.0, ogni=10, tondino=0.11)
    # i lampioni e gli alberi della via
    for g in (-90, -54, -18, 18, 54, 90):
        p = verso(g) * 11.0
        tubo(f"Lampione {g} · palo", [p + Vector((0, 0, z)) for z in (0, 1.5, 3.0, 4.3)], 0.065, ferro)
        tubo(f"Lampione {g} · base", [p + Vector((0, 0, z)) for z in (0, 0.9)], 0.13, ferro)
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.27, location=p + Vector((0, 0, 4.55)), segments=32, ring_count=16)
        s = bpy.context.active_object
        s.name = f"Lampione {g} · globo"
        s.data.materials.append(globo)
        for c in list(s.users_collection):
            c.objects.unlink(s)
        coll.objects.link(s)
        bpy.ops.object.shade_smooth()
        luce = bpy.data.lights.new(f"Lampione {g} · luce", "POINT")
        luce.energy = 420
        luce.color = (1.0, 0.86, 0.68)
        luce.shadow_soft_size = 0.27
        lo = bpy.data.objects.new(f"Lampione {g} · luce", luce)
        lo.location = p + Vector((0, 0, 4.55))
        coll.objects.link(lo)
    # gli alberi della via stanno tra un arco e l'altro, contro i pilastri: mai davanti ai loghi
    for g in (-90, -54, -18, 18, 54, 90):
        p = verso(g) * 14.6
        copia("Albero ingresso destra", f"Albero della via {g}", (p.x, p.y, 0), scala=rng.uniform(0.95, 1.1))
    # l'insegna Reddoak va sul fregio del cornicione, sopra l'arco centrale (dov'era, finiva dietro la volta)
    logo = bpy.data.objects["Reddoak · logo"]
    m = logo.matrix_world.copy()
    logo.parent = None
    logo.matrix_world = Matrix.Translation(Vector((0, 14.9, 15.65))) @ m.to_3x3().to_4x4() @ Matrix.Scale(0.6, 4)


{"b": proposta_b, "c": proposta_c, "d": proposta_d}[QUALE]()

# ================================================================ la foto veloce a 360 gradi
scena.render.engine = "CYCLES"
try:
    pref = bpy.context.preferences.addons["cycles"].preferences
    pref.compute_device_type = "METAL"
    try:
        pref.refresh_devices()
    except Exception:
        pref.get_devices()
    for d in pref.devices:
        d.use = True
    scena.cycles.device = "GPU"
except Exception as e:
    scena.cycles.device = "CPU"
    print("Scheda grafica non disponibile, uso il processore:", e)
LARGA = 3072
scena.camera = bpy.data.objects["Camera360"]
scena.render.resolution_x, scena.render.resolution_y, scena.render.resolution_percentage = LARGA, LARGA // 2, 100
scena.cycles.samples = 56
scena.cycles.use_adaptive_sampling = True
scena.cycles.adaptive_threshold = 0.03
scena.cycles.use_denoising = True
img = scena.render.image_settings
if hasattr(img, "media_type"):
    img.media_type = "IMAGE"
img.file_format, img.color_mode, img.quality = "JPEG", "RGB", 88
scena.render.use_file_extension = False
scena.render.filepath = os.path.join(DEST, "panorama.jpg")
inizio = time.time()
bpy.ops.render.render(write_still=True)
print(f"Bozza {QUALE.upper()}: foto in {time.time() - inizio:.0f} s", flush=True)

# i dati per il sito: gli stessi della stanza vera (camera, punti cliccabili), con questa foto
with open(os.path.join(PROGETTO, "public", "stanza", "stanza.json"), encoding="utf-8") as f:
    dati = json.load(f)
dati.update(versione=int(time.time()), bozza=True, panorama=dict(file="panorama.jpg", leggero=None, larghezza=LARGA, altezza=LARGA // 2),
            momenti={}, viste={}, schermi=[])  # schermi vuoto: nelle bozze il sito non ridisegna logo e bande sopra la foto
with open(os.path.join(DEST, "stanza.json"), "w", encoding="utf-8") as f:
    json.dump(dati, f, ensure_ascii=False, indent=1)
print("Fatto:", DEST, flush=True)
