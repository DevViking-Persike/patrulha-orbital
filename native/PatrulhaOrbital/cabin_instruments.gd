extends RefCounted

const DIM := Color("#253b47")
const MINT := Color("#9ff3b3")
const CYAN := Color("#7ee7f2")
const ROCK := Color("#69c2ed")
const AMBER := Color("#ffa358")
const RED := Color("#ff8c7e")
const PAPER := Color("#b7d8ea")
const PALETTE := {"pulso": Color("#b9ff78"), "leque": Color("#5ff0df"), "ion": Color("#c7a7ff")}

var blips: Array[MeshInstance3D] = []
var path: Array[MeshInstance3D] = []
var route_label: Label3D
var contact_label: Label3D
var danger_ring: MeshInstance3D
var gun_name: Label3D
var gun_description: Label3D
var ammunition: Label3D
var supply: Label3D
var ammo_bar: MeshInstance3D
var next_refresh := 0
var ship_z: float
var approach_speed: float
var sonar_range: float
var limits: Vector2

func _init(cabin: Node3D, flight_ship_z: float, speed: float, display_range: float, flight_limits: Vector2) -> void:
	ship_z = flight_ship_z
	approach_speed = speed
	sonar_range = display_range
	limits = flight_limits
	var radar := cabin.find_child("RadarDisplay", true, false) as Node3D
	var guns := cabin.find_child("WeaponsDisplay", true, false) as Node3D
	var background := Color("#071520")
	face(radar, Vector2(.246,.138), Vector3.ZERO, background)
	face(guns, Vector2(.246,.138), Vector3.ZERO, background)
	for i in range(5):
		face(radar, Vector2(.216,.001), Vector3(0,.034-.020*i,.001), DIM)
		face(radar, Vector2(.001,.080), Vector3(.108-.054*i,-.006,.001), DIM)
	for i in range(6):
		path.append(face(radar, Vector2(.0013,1), Vector3(0,0,.002), MINT))
	for i in range(8):
		var dot := face(radar, Vector2(.006,.006), Vector3(0,0,.003), AMBER)
		dot.hide()
		blips.append(dot)
	danger_ring = MeshInstance3D.new()
	var ring := TorusMesh.new()
	ring.inner_radius = .0052
	ring.outer_radius = .0067
	ring.rings = 12
	ring.ring_segments = 4
	danger_ring.mesh = ring
	danger_ring.material_override = flat(RED)
	danger_ring.rotation.x = PI*.5
	radar.add_child(danger_ring)
	danger_ring.hide()
	route_label = text(radar, Vector3(-.111,.052,.004), MINT, 24)
	contact_label = text(radar, Vector3(-.111,-.056,.004), PAPER, 18)

	gun_name = text(guns, Vector3(-.111,.047,.004), MINT, 29)
	ammunition = text(guns, Vector3(.110,.047,.004), MINT, 24)
	ammunition.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	gun_description = text(guns, Vector3(-.111,.023,.004), PAPER, 19)
	face(guns, Vector2(.222,.0037), Vector3(0,.012,.002), DIM)
	ammo_bar = face(guns, Vector2(.222,.0037), Vector3(0,.012,.003), MINT)
	var inventory := text(guns, Vector3(-.111,-.019,.004), PAPER, 21)
	inventory.text = "LEQUE · 12     ÍON · 6"
	supply = text(guns, Vector3(-.111,-.052,.004), CYAN, 20)

func flat(color: Color) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.albedo_color = color
	return mat

func face(parent: Node3D, size: Vector2, at: Vector3, color: Color) -> MeshInstance3D:
	var quad := QuadMesh.new()
	quad.size = size
	var node := MeshInstance3D.new()
	node.mesh = quad
	node.material_override = flat(color)
	node.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(node)
	node.position = at
	return node

func text(parent: Node3D, at: Vector3, ink: Color, font_px: int) -> Label3D:
	var result := Label3D.new()
	result.font_size = font_px
	result.pixel_size = .00062
	result.outline_size = 0
	result.modulate = ink
	result.horizontal_alignment = HORIZONTAL_ALIGNMENT_LEFT
	parent.add_child(result)
	result.position = at
	return result

func map_point(lateral: float, depth: float) -> Vector2:
	return Vector2(clampf(lateral/6.0,-1,1)*.101, lerpf(-.042,.030,depth/sonar_range))

func draw_route(pilot: Vector2, movement: Vector2, color: Color) -> void:
	var start := map_point(0, 0)
	for i in range(path.size()):
		var depth := sonar_range * float(i+1)/path.size()
		var projected := (pilot + movement*(depth/approach_speed)).clamp(-limits, limits)
		var end := map_point(projected.x-pilot.x, depth)
		var middle := (start+end)*.5
		path[i].position = Vector3(middle.x,middle.y,.002)
		path[i].rotation.z = (end-start).angle()-PI*.5
		path[i].scale.y = (end-start).length()*.66
		path[i].material_override.albedo_color = color
		start = end

func render_sonar(targets: Array[Dictionary], pilot: Vector2, movement: Vector2,
		threat: Dictionary, active: bool) -> void:
	var warn := active and not threat.is_empty()
	var color := RED if warn else MINT
	route_label.text = ("COLISÃO EM %.1f s" % threat.seconds).replace(".",",") if warn else "ROTA LIVRE"
	route_label.modulate = color
	draw_route(pilot, movement if active else Vector2.ZERO, color)
	danger_ring.visible = false
	var count := 0
	var objects := 0
	for target in targets:
		var depth := ship_z-float(target.z)
		if not active or not target.active or depth <= 0 or depth > sonar_range or count >= blips.size():
			continue
		var blip := blips[count]
		var point := map_point(float(target.xy.x)-pilot.x, depth)
		blip.position = Vector3(point.x, point.y, .003)
		blip.rotation.z = PI*.25 if target.pickup else 0.0
		blip.material_override.albedo_color = PALETTE[target.kind] if target.pickup else AMBER if target.kind == "drone" else ROCK
		blip.visible = true
		if not target.pickup:
			objects += 1
		if warn and target.node == threat.target.node:
			danger_ring.position = Vector3(point.x,point.y,.0045)
			danger_ring.visible = true
		count += 1
	for i in range(count, blips.size()):
		blips[i].hide()
	contact_label.text = "MUDE O CURSO" if warn else "%02d OBJETOS À FRENTE" % objects
	contact_label.modulate = color

func render_weapons(pilot: Vector2, pickup: Dictionary, active_gun: String, rounds: int, weapons: Dictionary) -> void:
	var weapon: Dictionary = weapons[active_gun]
	var capacity := int(weapon.ammo)
	var charge := float(rounds)/capacity if capacity else 1.0
	var color: Color = PALETTE[active_gun]
	gun_name.text = weapon.name
	gun_name.modulate = color
	gun_description.text = weapon.description
	ammunition.text = "%d / %d" % [rounds, capacity] if capacity else "∞"
	ammunition.modulate = color
	ammo_bar.visible = charge > 0
	ammo_bar.scale.x = charge
	ammo_bar.position.x = -.111+.111*charge
	ammo_bar.material_override.albedo_color = color
	if pickup.is_empty():
		supply.text = "SEM CÁPSULA À VISTA"
		supply.modulate = PAPER
	else:
		var seconds := (ship_z-float(pickup.z))/approach_speed
		var offset := float(pickup.xy.x)-pilot.x
		var side := "CENTRO" if absf(offset)<.45 else "ESQ." if offset<0 else "DIR."
		supply.text = "%s  %s  %s s" % [weapons[pickup.kind].name,side,("%.1f" % seconds).replace(".",",")]
		supply.modulate = PALETTE[pickup.kind]

func refresh(targets: Array[Dictionary], pilot: Vector2, movement: Vector2, threat: Dictionary,
		pickup: Dictionary, active_gun: String, rounds: int, weapons: Dictionary, active: bool) -> void:
	var now := Time.get_ticks_msec()
	if now < next_refresh:
		return
	next_refresh = now + 75
	render_sonar(targets, pilot, movement, threat, active)
	render_weapons(pilot, pickup, active_gun, rounds, weapons)
