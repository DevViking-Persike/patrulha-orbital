"""Modelos originais de Patrulha Orbital. Execute com Blender em modo background."""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "tools"))
from acabamento_orbital import project_uv, surface
bpy.ops.wm.read_factory_settings(use_empty=True)

def collection(name):
    item = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(item)
    return item

navio = collection("01 Nave Interceptora")
cabine = collection("02 Cabine")
collection_atual = navio

def linear(value):
    return value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4

def material(name, hex_color, *, metallic=0.05, roughness=0.46, emission=0):
    color = tuple(linear(int(hex_color[i:i+2], 16) / 255) for i in (0, 2, 4)) + (1,)
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = color
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Emission Color"].default_value = color
    bsdf.inputs["Emission Strength"].default_value = emission
    return mat

porcelain = material("Cerâmica lunar", "c9d5e0", roughness=0.32)
blue = material("Azul ardósia", "384b64", roughness=0.39)
frame = material("Antracite", "1c2939", roughness=0.54)
panel = material("Preto dos instrumentos", "101927", roughness=0.55)
glass = material("Vidro ionizado", "21767f", metallic=0.22, roughness=0.17, emission=0.12)
copper = material("Laranja de identificação", "df6633", roughness=0.37)
cyan = material("Luz de íons", "49caff", roughness=0.28, emission=1.8)
white = material("Marcação de voo", "e6f6ff", emission=0.4)
green = material("Telemetria ativa", "8beb73", emission=1.3)
amber = material("Luz âmbar", "ff9b43", emission=1.1)
alloy = material("Liga fosca dos painéis", "596477", metallic=0.16, roughness=0.4)
grip = material("Borracha grafite", "23252c", roughness=0.83)
brass = material("Latão escurecido", "a97752", metallic=0.26, roughness=0.38)
warning = material("Vermelho de segurança", "a63f3a", roughness=0.46, emission=0.1)
ink = material("Gravação azulada", "a2b2c5", roughness=0.55, emission=0.2)
quiet_teal = material("Filamento turquesa", "2c8185", emission=0.35)
ceramic = material("Blindagem azul da cabine", "405c70", metallic=0.13, roughness=0.49)
titanium = material("Titânio escovado", "778696", metallic=0.27, roughness=0.39)
oxided = material("Pintura âmbar desgastada", "a26239", metallic=0.15, roughness=0.55)
faceplate = material("Placa cerâmica dos instrumentos", "273b49", metallic=0.08, roughness=0.54)
dark_steel = material("Aço negro dos insertos", "151f2b", metallic=0.09, roughness=0.63)
backlit = material("Luz difusa azul gelo", "61adbc", roughness=0.52, emission=0.85)
warm_lamp = material("Lâmpada âmbar fosca", "e4ad6f", roughness=0.53, emission=1.3)

def xyz(point):
    x, y, z = point
    return (x, -z, y)

def assign(obj, name, mat):
    obj.name = name
    obj.data.materials.append(mat)
    for parent in list(obj.users_collection):
        parent.objects.unlink(obj)
    collection_atual.objects.link(obj)
    return obj

def mesh(name, pts, faces, mat):
    data = bpy.data.meshes.new(name)
    data.from_pydata([xyz(point) for point in pts], [], faces)
    data.update()
    obj = bpy.data.objects.new(name, data)
    obj.data.materials.append(mat)
    collection_atual.objects.link(obj)
    return obj

def loft(name, stations, mat):
    # Cada estação é (profundidade, largura, centro vertical, altura).
    profile = [(0.64, 1), (-0.64, 1), (-1, 0.28), (-1, -0.38),
               (-0.62, -1), (0.62, -1), (1, -0.38), (1, 0.28)]
    vertices = [(width*x, y+height*py, z)
                for z,width,y,height in stations for x,py in profile]
    count = len(profile)
    faces = [tuple(reversed(range(count)))]
    for section in range(len(stations)-1):
        a = section * count
        b = a + count
        for i in range(count):
            j = (i + 1) % count
            faces.append((a+i, a+j, b+j, b+i))
    faces.append(tuple(range(len(vertices)-count, len(vertices))))
    return mesh(name, vertices, faces, mat)

def slab(name, shape, half_depth, mat):
    # A borda mantém o chanfro visível no modelo sob a luz do cenário.
    n = len(shape)
    vertices = [(x, y-half_depth, z) for x,y,z in shape] + [(x,y+half_depth,z) for x,y,z in shape]
    faces = [tuple(reversed(range(n))), tuple(range(n, n*2))]
    for i in range(n):
        j = (i+1) % n
        faces.append((i,j,n+j,n+i))
    obj = mesh(name, vertices, faces, mat)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    obj.select_set(False)
    return obj

def box(name, point, size, mat, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=xyz(point))
    obj = assign(bpy.context.object, name, mat)
    obj.dimensions = (size[0],size[2],size[1])
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel:
        modifier = obj.modifiers.new("Chanfros", "BEVEL")
        modifier.width = bevel
        modifier.segments = 1
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    return obj

def bar(name, a, b, x_depth, y_depth, mat):
    p, q = Vector(xyz(a)), Vector(xyz(b))
    bpy.ops.mesh.primitive_cube_add(size=1, location=(p+q)*0.5)
    obj = assign(bpy.context.object, name, mat)
    obj.rotation_euler = (q-p).to_track_quat("Z", "Y").to_euler()
    obj.scale = (x_depth, y_depth, (q-p).length)
    return obj

def cylinder(name, a, b, radius, mat, count=12):
    p, q = Vector(xyz(a)), Vector(xyz(b))
    bpy.ops.mesh.primitive_cylinder_add(vertices=count, radius=radius, depth=(q-p).length, location=(p+q)*0.5)
    obj = assign(bpy.context.object, name, mat)
    obj.rotation_euler = (q-p).to_track_quat("Z", "Y").to_euler()
    return obj

def legend(name, text, point, size, mat):
    curve = bpy.data.curves.new(name, "FONT")
    curve.body = text
    curve.size = size
    curve.align_x = "CENTER"
    curve.align_y = "CENTER"
    curve.resolution_u = 3
    obj = bpy.data.objects.new(name, curve)
    obj.location = xyz(point)
    obj.rotation_euler.x = math.pi/2
    curve.materials.append(mat)
    collection_atual.objects.link(obj)
    return obj

loft("Fuselagem contínua", [(-1.37,.025,-.055,.028),(-1.0,.15,-.018,.085),
    (-.54,.29,0,.145),(.13,.34,0,.17),(.69,.32,-.015,.14),(.93,.25,-.02,.11)], porcelain)
loft("Quilha e proteção inferior", [(-1.12,.054,-.087,.027),(-.6,.20,-.096,.075),
    (.23,.285,-.11,.10),(.81,.24,-.10,.075),(.98,.16,-.09,.04)], blue)
loft("Moldura do canopi", [(-.68,.082,.094,.018),(-.43,.19,.139,.07),
    (-.1,.213,.163,.112),(.23,.185,.148,.079),(.39,.106,.135,.022)], frame)
loft("Canopi facetado", [(-.615,.068,.124,.018),(-.39,.158,.177,.046),
    (-.12,.175,.201,.078),(.175,.148,.175,.062),(.32,.075,.148,.018)], glass)
box("Espinha dorsal", (0,.139,.51), (.14,.061,.28), blue, .02)
box("Luz de cauda", (0,.042,.95), (.14,.041,.024), amber, .008)

for side in [-1,1]:
    def mirror(points):
        return [(side*x,y,z) for x,y,z in points]

    slab("Asa variável", mirror([(.21,.02,-.46),(.65,.014,-.11),(1.17,.004,.53),
        (1.085,-.016,.72),(.64,-.035,.70),(.27,-.04,.51)]), .041, porcelain)
    slab("Painel raiz", mirror([(.27,.067,-.405),(.61,.056,-.086),(.88,.042,.35),
        (.70,.039,.51),(.3,.044,.36)]), .008, blue)
    slab("Faixa de identificação", mirror([(.84,.055,.254),(.96,.051,.41),
        (.825,.040,.64),(.708,.045,.63)]), .009, copper)
    slab("Aleta traseira", mirror([(.50,.11,.32),(.59,.31,.61),(.68,.325,.79),
        (.68,.12,.83),(.54,.10,.68)]), .018, blue)
    led_x = side * 1.07
    box("Navegação", (led_x,.013,.612), (.088,.044,.15), green if side<0 else amber, .014)

    pod = loft("Nacele principal", [(-.43,.033,-.053,.035),(-.25,.122,-.037,.12),
        (.16,.148,-.04,.129),(.73,.153,-.035,.137),(.99,.122,-.035,.107)], blue)
    pod.location.x = side*.42
    cylinder("Entrada do motor", (side*.42,-.036,-.306),(side*.42,-.036,-.272),.068,panel)
    a=(side*.42,-.035,.96); b=(side*.42,-.035,1.075)
    cylinder("Bocal do motor", a,b,.11,frame,16)
    cylinder("Anel azul do motor", (b[0],b[1],1.07),(b[0],b[1],1.085),.086,cyan,16)
    cylinder("Núcleo do motor", (b[0],b[1],1.084),(b[0],b[1],1.094),.052,white,16)
    for rib in range(3):
        box("Grelha térmica", (side*.424,.095,.427+rib*.079), (.152,.015,.047), frame, .006)

class Instrument:
    """Base local para posicionar as peças sobre um console inclinado."""
    def __init__(self, position, yaw=0.0, pitch=0.0):
        self.center = Vector(position)
        self.right = Vector((math.cos(yaw), 0, -math.sin(yaw)))
        self.normal = Vector((math.sin(yaw)*math.cos(pitch), math.sin(pitch),
                              math.cos(yaw)*math.cos(pitch)))
        self.up = self.normal.cross(self.right)
        self.object_basis = Matrix((xyz(self.right), xyz(-self.normal), xyz(self.up))).transposed()
        self.face_basis = Matrix((xyz(self.right), xyz(self.up), xyz(self.normal))).transposed()

    def point(self, x, y, depth):
        return self.center + x*self.right + y*self.up + depth*self.normal

    def plate(self, name, x, y, depth, width, height, thickness, mat, bevel=0.0):
        obj = box(name, self.point(x,y,depth), (width,height,thickness), mat, bevel)
        obj.rotation_euler = self.object_basis.to_euler()
        return obj

    def ring(self, name, x, y, bottom, top, radius, mat, count=12):
        return cylinder(name, self.point(x,y,bottom), self.point(x,y,top), radius, mat, count)

    def label(self, name, text, x, y, depth, size, mat=ink):
        obj = legend(name, text, self.point(x,y,depth), size, mat)
        obj.rotation_euler = self.face_basis.to_euler()
        return obj

    def line(self, name, a, b, depth, width, mat):
        return bar(name, self.point(*a,depth), self.point(*b,depth), width, width, mat)

    def socket(self, name, x, y, depth):
        obj = bpy.data.objects.new(name, None)
        obj.empty_display_type = 'PLAIN_AXES'
        obj.empty_display_size = 0.025
        obj.location = xyz(self.point(x,y,depth))
        obj.rotation_euler = self.object_basis.to_euler()
        collection_atual.objects.link(obj)
        return obj

def fasteners(console, width, height, depth):
    for x in [-width/2+.016,width/2-.016]:
        for y in [-height/2+.013,height/2-.013]:
            console.ring("Parafuso de fixação", x,y,depth,depth+.003,.006,alloy,8)
            console.plate("Fenda do parafuso", x,y,depth+.004,.006,.0017,.002,panel)

def keycap(console, x, y, w, h, mat):
    console.plate("Alojamento da tecla",x,y,.029,w+.007,h+.007,.009,panel,.004)
    console.plate("Tecla com moldura",x,y,.037,w,h,.013,grip,.004)
    console.plate("Indicador na tecla",x,y+.002,.044,w*.63,h*.27,.003,mat,.001)

def knob(console, x, y, radius, mat=alloy):
    console.ring("Base do seletor",x,y,.027,.038,radius*1.26,panel,12)
    console.ring("Anel dentado do seletor",x,y,.038,.064,radius,mat,12)
    console.ring("Escala do seletor",x,y,.063,.067,radius*.7,grip,12)
    console.plate("Ponteiro do seletor",x,y+radius*.28,.069,radius*.14,radius*.75,.003,white)

def toggle(console, x, y, active):
    console.ring("Arruela da chave",x,y,.041,.048,.012,alloy,10)
    console.line("Alavanca da chave",(x,y-.006),(x,y+.010 if active else y-.014),
                 .063,.006,alloy)
    console.plate("Indicador da chave",x,y+.024,.047,.009,.005,.004,
                  amber if active else quiet_teal,.001)

def protected_switch(console, x, y):
    console.plate("Base da chave protegida",x,y,.029,.034,.047,.011,warning,.004)
    for offset in [-.016,.016]:
        console.plate("Guarda lateral",x+offset,y,.047,.006,.044,.036,brass,.004)
    console.plate("Chave protegida",x,y,.048,.015,.023,.016,grip,.003)
    console.plate("Indicador da chave protegida",x,y+.014,.057,.010,.005,.004,amber,.001)

def strip(console, x, y, length, mat, depth=.052):
    console.plate("Canal embutido de luz", x,y,depth-.005,length+.012,.009,.006,dark_steel,.002)
    console.plate("Difusor do canal de luz", x,y,depth,length,.0035,.004,mat,.001)

def chevrons(console, x, y, count, depth, mat):
    for i in range(count):
        center=x+i*.016
        console.line("Traço de segurança",(center-.006,y-.007),(center+.006,y+.007),
                     depth,.0037,mat)

def grille(console, x, y, count, depth):
    console.plate("Rebaixo da grelha de ventilação",x,y,depth-.003,
                  .014*count+.006,.022,.008,dark_steel,.004)
    for i in range(count):
        horizontal=x+(i-(count-1)/2)*.014
        console.plate("Aleta da grelha",horizontal,y,depth+.001,.006,.015,.004,titanium,.001)

def display_module(side, title, socket_name):
    wing = Instrument((side*.625,-.417,-1.025), -side*.45, .12)
    wing.plate("Carcaça do monitor auxiliar",0,0,-.018,.366,.289,.105,ceramic,.024)
    wing.plate("Face do monitor auxiliar",0,0,.020,.340,.261,.021,titanium,.012)
    wing.plate("Placa dos instrumentos",0,0,.033,.313,.237,.010,faceplate,.009)
    wing.plate("Bezel do monitor auxiliar",0,.017,.041,.282,.169,.019,frame,.008)
    wing.plate("Vidro do monitor auxiliar",0,.017,.053,.254,.143,.004,panel,.004)
    wing.socket(socket_name,0,.017,.057)
    wing.label(f"Legenda {title}",title,-.071,.110,.045,.016,white)
    wing.label("Identificação do monitor","PO / 07",.095,.110,.045,.012)
    for i, color in enumerate([quiet_teal,amber,green,quiet_teal]):
        keycap(wing,-.062+i*.044,-.089,.029,.017,color)
    knob(wing,-.126,-.088,.014)
    knob(wing,.128,-.088,.017,brass)
    fasteners(wing,.336,.253,.041)
    strip(wing,0,-.119,.124,backlit if side<0 else warm_lamp,.045)
    for x in [-.145,.145]:
        wing.plate("Fecho rápido do monitor",x,.087,.047,.009,.022,.008,oxided,.002)
        wing.plate("Marca do fecho rápido",x,.088,.052,.006,.003,.002,porcelain)

collection_atual = cabine
# O centro da cabeça do piloto é a origem. O nariz aponta para -Z.
box("Carcaça sob os instrumentos", (0,-.992,-.94), (1.51,.36,.48), dark_steel, .055)
box("Aba da cúpula", (0,-.467,-1.25), (1.42,.075,.33), ceramic, .031)
box("Moldura do instrumento central", (0,-.49,-1.115), (.92,.345,.10), ceramic, .023)
box("Borda metálica do instrumento central", (0,-.491,-1.060), (.848,.284,.019), titanium, .014)
box("Vidro central", (0,-.491,-1.042), (.809,.247,.016), panel, .01)
main_panel = Instrument((0,-.491,-1.019))
main_panel.socket("FlightDisplay",0,0,0)
main_panel.plate("Chapa de manutenção do console",0,.156,-.057,.36,.028,.011,dark_steel,.005)
grille(main_panel,0,.155,15,-.048)
for side in [-1,1]:
    main_panel.plate("Ponteira chanfrada do painel",side*.355,.155,-.065,.098,.034,.020,oxided,.006)
    chevrons(main_panel,side*.355-.026,.155,4,-.051,brass)
for side in [-1,1]:
    for y in [-.603,-.373]:
        main_panel.ring("Parafuso no vidro central",side*.401,y+.491,-.020,-.015,.005,brass,8)
    bar("Perfil lateral do para-brisa",(side*.647,-.470,-1.19),(side*.571,.380,-1.082),.052,.058,titanium)
    bar("Reforço chanfrado do para-brisa",(side*.664,-.427,-1.21),(side*.598,.369,-1.105),.042,.040,ceramic)
    bar("Vedação inferior do canopi",(side*.637,-.345,-1.145),(side*.601,.124,-1.083),.016,.019,dark_steel)
    bar("Vedação superior do canopi",(side*.598,.177,-1.08),(side*.585,.324,-1.057),.015,.020,dark_steel)
    bar("Guia âmbar do canopi",(side*.645,-.367,-1.138),(side*.610,.096,-1.078),.015,.014,oxided)
    for step in range(3):
        y = -.26 + step*.22
        x = side*(.638-step*.017)
        z = -1.12 + step*.033
        bar("Reposição de luz no canopi",(x,y-.040,z),(x-side*.006,y+.041,z+.01),
            .009,.011,backlit)
        box("Alojamento dos rebites da carlinga",(x+side*.018,y+.064,z-.012),
            (.035,.050,.033),ceramic,.008)
        cylinder("Rebite da carlinga",(x+side*.020,y+.064,z),(x+side*.020,y+.064,z+.019),
                 .008,titanium,10)
    bar("Travessa superior",(side*.571,.380,-1.082),(side*.48,.440,-.45),.070,.06,ceramic)
    bar("Faixa superior",(side*.559,.375,-1.017),(side*.492,.422,-.520),.013,.012,backlit)
    bar("Apoio de borda",(side*.755,-.660,-1.06),(side*.885,-.710,.035),.080,.065,ceramic)
    for step in range(5):
        z=-.970+step*.158
        x=side*(.765+step*.022)
        box("Reforço do trilho interno",(x,-.645-step*.007,z),(.078,.029,.074),titanium,.009)
        box("Friso do trilho interno",(x,-.625-step*.007,z),(.041,.008,.018),quiet_teal,.002)
    box("Revestimento lateral",(side*.757,-.759,-.37),(.18,.287,.92),ceramic,.046)
    for y in [-.725,-.774,-.827]:
        bar("Cabo da lateral",(side*.664,y,-.785),(side*.688,y+.012,-.145),.020,.020,
            brass if y==-.774 else dark_steel)
    for x in [.727,.777]:
        for z in [-.769,-.330,-.089]:
            cylinder("Rebite da lateral",(side*x,-.610,z),(side*x,-.597,z),.012,porcelain,8)
    box("Apoio lateral acolchoado",(side*.593,-.584,-.072),(.148,.086,.218),grip,.027)

display_module(-1,"SONAR","RadarDisplay")
display_module(1,"ARMAS","WeaponsDisplay")

fascia = Instrument((0,-.695,-.975), pitch=.36)
fascia.plate("Painel inferior de controle",0,0,-.012,1.026,.181,.083,ceramic,.021)
fascia.plate("Placa inferior de controle",0,0,.018,.995,.151,.021,titanium,.014)
for group, name in enumerate(["COMUNICAÇÃO","ARMAMENTO","NAVEGAÇÃO"]):
    center=-.302+group*.302
    fascia.plate(f"Subpainel {name}",center,0,.031,.218,.107,.010,faceplate,.006)
    fascia.label(f"Gravação {name}",name,center,.033,.041,.018,white)
    for i, color in enumerate([quiet_teal,green,amber,blue]):
        keycap(fascia,center-.072+i*.049,-.008,.033,.023,color)
    strip(fascia,center,-.043,.120,backlit,.045)
    for x in [-.095,.095]:
        fascia.ring("Rebite do barramento",center+x,-.034,.037,.046,.0047,brass,8)
knob(fascia,-.443,-.015,.018,alloy)
knob(fascia,.443,-.015,.018,brass)
fasteners(fascia,.989,.146,.032)
for side in [-1,1]:
    chevrons(fascia,side*.382-.016,.046,3,.04,oxided)

overhead = Instrument((0,.354,-1.12), pitch=-.19)
overhead.plate("Carcaça do painel de teto",0,0,-.023,1.03,.175,.092,ceramic,.028)
overhead.plate("Painel de teto",0,0,.025,.976,.141,.027,titanium,.013)
overhead.plate("Placa de identificação de teto",0,.013,.042,.218,.087,.013,panel,.005)
overhead.label("Designação de voo","PO–07",0,.023,.051,.035,white)
overhead.label("Modelo de voo","INTERCEPTORA",0,-.015,.051,.012)
for side in [-1,1]:
    overhead.label("Barramento do painel superior","ELETR. / A" if side<0 else "CABINE / B",
                   side*.286,.038,.047,.016,white)
    overhead.plate("Suporte das chaves superiores",side*.289,-.022,.029,.262,.065,.027,dark_steel,.006)
    for index in range(5):
        toggle(overhead,side*(.194+index*.047),-.021,index in [0,1,4])
    protected_switch(overhead,side*.435,-.002)
fasteners(overhead,.968,.135,.044)
for side in [-1,1]:
    strip(overhead,side*.29,-.050,.208,warm_lamp,.052)
    overhead.plate("Placa de inspeção",side*.456,.048,.045,.058,.014,.008,oxided,.003)
    chevrons(overhead,side*.456-.015,.048,3,.052,brass)

for side, title in [(-1,"COM / A"),(1,"ENERGIA")]:
    lateral = Instrument((side*.622,-.670,-.777), -side*.44, .62)
    lateral.plate("Carcaça do console lateral",0,0,-.021,.38,.295,.110,ceramic,.027)
    lateral.plate("Acabamento do console lateral",0,0,.023,.338,.262,.025,titanium,.014)
    lateral.plate("Painel lateral",0,0,.036,.303,.222,.011,faceplate,.009)
    lateral.label("Gravação lateral",title,-.059,.090,.043,.016,white)
    for row in range(3):
        for col in range(3):
            keycap(lateral,-.098+col*.053,.053-row*.042,.037,.026,
                   [quiet_teal,green,blue,cyan,amber][(col+row*2+side)%5])
    for i in range(4):
        toggle(lateral,-.103+i*.048,-.069,i in [0,2])
    for y in [-.019,.051]:
        knob(lateral,.100,y,.019,brass if y>0 else alloy)
    lateral.plate("Marcador do console",.088,.090,.046,.050,.015,.004,copper,.002)
    fasteners(lateral,.328,.250,.041)
    strip(lateral,0,-.100,.127,backlit if side<0 else warm_lamp,.046)
    for i in range(4):
        lateral.plate("Ponto de calibração",.066+i*.014,.080,.046,.007,.004,.003,
                      brass if i==0 else ink,.001)

# Controles de voo junto às mãos e pedais na parte inferior.
for x, handle in [(-.563,"Manche"),(.565,"Acelerador")]:
    box(f"Base do {handle}",(x,-.634,-.447),(.190,.091,.226),frame,.034)
    cylinder(f"Flange do {handle}",(x,-.599,-.449),(x,-.575,-.449),.070,alloy,12)
    for i in range(4):
        cylinder(f"Fole do {handle}",(x,-.573+i*.012,-.449),(x,-.564+i*.012,-.449),
                 .053-i*.004,grip,12)
    cylinder(f"Haste do {handle}",(x,-.56,-.45),(x,-.474,-.497),.024,blue,12)
    width=.061 if x<0 else .145
    box(f"Placa escovada do {handle}",(x,-.411,-.498),(width*.84,.025,.070),titanium,.009)
    box(f"Empunhadura do {handle}",(x,-.448,-.506),(width,.084,.080),grip,.017)
    for row in range(5):
        box(f"Friso da empunhadura do {handle}",(x,-.424-row*.011,-.462),
            (width*.83,.005,.012),titanium,.002)
    box(f"Comando da empunhadura do {handle}",(x+math.copysign(.012,x),-.403,-.507),
        (.022,.012,.028),amber if x>0 else warning,.004)
for x in [-.213,.213]:
    pedal=Instrument((x,-.941,-.899),pitch=.59)
    pedal.plate("Pedal do leme",0,0,-.010,.131,.194,.050,frame,.016)
    for i in range(5):
        pedal.plate("Ranhura antiderrapante",0,.054-i*.026,.023,.097,.010,.013,alloy,.002)
box("Assento", (0,-.74,.10), (.59,.19,.61), grip,.069)
box("Encosto do assento", (0,-.26,.36), (.57,.89,.18), ceramic,.073)
for row in range(5):
    box("Acolchoamento do encosto",(0,-.510+row*.124,.247),(.426,.112,.083),grip,.024)
for x in [-.23,.23]:
    bar("Cinta do assento",(x,-.53,.207),(x*.73,.120,.235),.037,.013,brass)
box("Apoio de cabeça", (0,.239,.39), (.33,.163,.179), grip,.041)

for mat, name, base, seed, wear, grain, density in [
    (ceramic, "Cabine-pintura-azul", (59, 82, 100), 23, 22.0, .16, 2.25),
    (titanium, "Cabine-titanio", (110, 126, 141), 74, 19.0, .34, 2.9),
    (oxided, "Cabine-pintura-ambar", (156, 93, 54), 29, 21.0, .18, 3.5),
    (faceplate, "Cabine-granulado", (46, 62, 74), 18, 13.0, .23, 2.75),
]:
    surface(mat, name, base, seed, wear, grain, density)
project_uv(cabine.objects)

def preview_camera(name, p, target, lens):
    data = bpy.data.cameras.new(name)
    data.lens = lens
    camera = bpy.data.objects.new(name, data)
    camera.location = xyz(p)
    camera.rotation_euler = (Vector(xyz(target)) - camera.location).to_track_quat("-Z","Y").to_euler()
    bpy.context.scene.collection.objects.link(camera)
    return camera

scene = bpy.context.scene
preview_camera("Câmera de apresentação", (3.4,1.64,3),(0,0,0),44)
scene.camera = preview_camera("Olhos do piloto", (0,0,0),(0,-.17,-1),18)
scene.render.engine = "CYCLES"
scene.cycles.samples = 32
scene.view_settings.view_transform = 'AgX'
scene.world = bpy.data.worlds.new("Estúdio orbital")
scene.world.use_nodes = True
scene.world.node_tree.nodes.get("Background").inputs[0].default_value = (0.09, 0.12, 0.19, 1)
for name, position, energy, color, size in [
    ("Luz principal", (1.1, 4.1, 2.6), 520, (0.83, 0.92, 1.0), 3.4),
    ("Contorno", (-3.0, 1.4, -2.1), 420, (0.44, 0.72, 1.0), 2.0),
    ("Preenchimento", (0.0, .6, 3.1), 120, (1.0, 0.75, 0.59), 2.8),
]:
    light = bpy.data.lights.new(name, 'AREA')
    light.energy = energy
    light.color = color
    light.shape = 'DISK'
    light.size = size
    lamp = bpy.data.objects.new(name, light)
    lamp.location = xyz(position)
    lamp.rotation_euler = (-lamp.location).to_track_quat("-Z","Y").to_euler()
    scene.collection.objects.link(lamp)
# Abrir o .blend pelos olhos do piloto, com as duas coleções ainda editáveis.
navio.hide_render = True
navio.hide_viewport = True
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == "VIEW_3D":
            area.spaces.active.region_3d.view_perspective = "CAMERA"
            area.spaces.active.shading.color_type = "MATERIAL"
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art'/'PatrulhaOrbital.blend'))
navio.hide_render = False
navio.hide_viewport = False

for source, target in [(navio,"interceptora"),(cabine,"cabine")]:
    bpy.ops.object.select_all(action='DESELECT')
    model_objects = [obj for obj in source.objects if obj.type in {'MESH', 'FONT'}]
    for obj in model_objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = model_objects[0]
    bpy.ops.object.convert(target='MESH')
    selected = list(bpy.context.selected_objects)
    by_material = {}
    for obj in selected:
        by_material.setdefault(obj.data.materials[0].name, []).append(obj)
    for name, objects in by_material.items():
        bpy.ops.object.select_all(action='DESELECT')
        for obj in objects:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = objects[0]
        if len(objects) > 1:
            bpy.ops.object.join()
        objects[0].name = name
    bpy.ops.object.select_all(action='DESELECT')
    for obj in source.objects:
        obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=str(root/'public'/'models'/f'{target}.glb'),
        export_format='GLB', use_selection=True, export_normals=True,
    )
