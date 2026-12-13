extends Node3D

const CABIN_INSTRUMENTS = preload("res://cabin_instruments.gd")
const ROOM_SEAT = preload("res://seat.tscn")
const FIRE_SOUND = preload("res://sounds/impulse.wav")
const SHIELD_SOUND = preload("res://sounds/shield.wav")
const EVADE_SOUND = preload("res://sounds/evade.wav")
const SCENE_PERMISSION := "com.oculus.permission.USE_SCENE"
const TIME_LIMIT := 45.0
const DODGE_RECHARGE := 2.0
const SHIP_Z := -5.0
const APPROACH_SPEED := 13.0
const SONAR_RANGE := 54.0
const SHIP_RADIUS := 0.24
const PICKUP_RADIUS := 0.92
const MOVE_SPEED := Vector2(5.25, 3.25)
const WEAPON_COLORS := {"pulso": Color("#b9ff78"), "leque": Color("#5ff0df"), "ion": Color("#c7a7ff")}
const COLOR_SPACE := Color(0.022, 0.037, 0.087)
const COLOR_MINT := Color(0.60, 1.0, 0.46)
const COLOR_CYAN := Color(0.23, 0.79, 1.0)
const COLOR_AMBER := Color(1.0, 0.52, 0.28)
const CRAFT_LIMIT := Vector2(3.4, 1.64)

enum View { COCKPIT, EXTERIOR, ROOM }

@onready var origin: XROrigin3D = $Origin
@onready var head: XRCamera3D = $Origin/Head
@onready var left: XRController3D = $Origin/Left
@onready var right: XRController3D = $Origin/Right
@onready var world: Node3D = $World
@onready var cabin: Node3D = $World/Cabine
@onready var fighter: Node3D = $World/Interceptora

var xr: OpenXRInterface
var immersive := false
var scene_manager: Node
var audio := AudioStreamPlayer.new()
var permission_requested := false
var visuals := Node3D.new()
var space := Node3D.new()
var cabin_display: Node3D
var cabin_instruments: RefCounted
var reticle := Node3D.new()
var display := Node3D.new()
var wide_panel: MeshInstance3D
var main_label: Label3D
var hint_label: Label3D
var heading_label: Label3D
var shield_lamps: Array[MeshInstance3D] = []
var radar := Node3D.new()
var radar_blips: Array[MeshInstance3D] = []
var environment := Environment.new()
var view := View.COCKPIT

var wave_data: Array
var weapons: Dictionary
var active_weapon := "pulso"
var ammo := 0
var targets: Array[Dictionary] = []
var bolts: Array[Dictionary] = []
var status := "ready"
var room_message := ""
var banner := ""
var pre_calibration_status := "ready"
var needs_alignment := true
var stick := Vector2.ZERO
var craft := Vector2.ZERO
var bank := 0.0
var elapsed := 0.0
var points := 0
var shield := 3
var wave_index := 0
var cooldown := 0.0
var roll := 0.0
var roll_cooldown := 0.0
var hit_cooldown := 0.0
var previous_buttons := Vector4.ZERO
var last_panel := ""

var target_shape := SphereMesh.new()
var rock_shape := SphereMesh.new()
var bolt_shape := BoxMesh.new()
var drone_mat := StandardMaterial3D.new()
var rock_mat := StandardMaterial3D.new()
var capsule_shape := TorusMesh.new()
var weapon_materials: Dictionary

func _ready() -> void:
	var data: Variant = JSON.parse_string(FileAccess.get_file_as_string("res://formations.json"))
	if data is Array:
		wave_data = data
	weapons = JSON.parse_string(FileAccess.get_file_as_string("res://weapons.json"))
	xr = XRServer.find_interface("OpenXR") as OpenXRInterface
	immersive = xr != null and xr.is_initialized()
	get_viewport().use_xr = immersive
	if immersive:
		DisplayServer.window_set_vsync_mode(DisplayServer.VSYNC_DISABLED)
	elif not OS.has_feature("android"):
		head.make_current()
	add_child(audio)
	audio.max_polyphony = 4
	audio.volume_db = -6.0
	world.add_child(visuals)
	world.add_child(space)
	world.add_child(reticle)
	world.add_child(display)
	set_up_environment()
	set_up_models()
	set_up_display()
	set_up_room()
	set_view(View.COCKPIT)

func set_up_environment() -> void:
	var atmosphere := WorldEnvironment.new()
	atmosphere.environment = environment
	add_child(atmosphere)
	environment.background_mode = Environment.BG_COLOR
	environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	environment.ambient_light_color = Color(0.79, 0.89, 1.0)
	environment.ambient_light_energy = 0.62
	var sun := DirectionalLight3D.new()
	sun.rotation_degrees = Vector3(-32, -26, 0)
	sun.light_energy = 0.9
	add_child(sun)
	var randomizer := RandomNumberGenerator.new()
	randomizer.seed = 69311
	var multimesh := MultiMesh.new()
	multimesh.transform_format = MultiMesh.TRANSFORM_3D
	var star := BoxMesh.new()
	star.size = Vector3(0.08, 0.08, 0.08)
	star.material = emissive(Color(0.66, 0.77, 0.99))
	multimesh.mesh = star
	multimesh.instance_count = 1150
	for index in range(multimesh.instance_count):
		var pos := Vector3(randomizer.randf_range(-98, 98), randomizer.randf_range(-48, 48), randomizer.randf_range(-135, -42))
		var radius := randomizer.randf_range(0.4, 1.9)
		multimesh.set_instance_transform(index, Transform3D(Basis.from_scale(Vector3.ONE * radius), pos))
	var stars := MultiMeshInstance3D.new()
	stars.multimesh = multimesh
	space.add_child(stars)
	var planet := SphereMesh.new()
	planet.radius = 7.2
	planet.height = 14.4
	var ocean := StandardMaterial3D.new()
	ocean.albedo_color = Color(0.12, 0.30, 0.55)
	add_mesh(space, planet, ocean, Vector3(16, 5.1, -59))

func set_up_models() -> void:
	cabin_display = cabin.find_child("FlightDisplay", true, false) as Node3D
	cabin_instruments = CABIN_INSTRUMENTS.new(cabin, SHIP_Z, APPROACH_SPEED, SONAR_RANGE, CRAFT_LIMIT)
	target_shape.radius = 0.55
	target_shape.height = 1.10
	target_shape.radial_segments = 6
	target_shape.rings = 2
	rock_shape.radius = 0.69
	rock_shape.height = 1.38
	rock_shape.radial_segments = 7
	rock_shape.rings = 3
	drone_mat.albedo_color = Color(0.96, 0.28, 0.18)
	drone_mat.emission_enabled = true
	drone_mat.emission = Color(0.34, 0.05, 0.02)
	rock_mat.albedo_color = Color(0.54, 0.50, 0.59)
	bolt_shape.size = Vector3(0.065, 0.065, 0.67)
	capsule_shape.inner_radius = .38
	capsule_shape.outer_radius = .59
	capsule_shape.rings = 12
	capsule_shape.ring_segments = 6
	for id in weapons:
		weapon_materials[id] = emissive(WEAPON_COLORS[id])
	var line := BoxMesh.new()
	line.size = Vector3(0.055, 0.009, 0.02)
	var line_material := emissive(COLOR_MINT)
	for n in range(4):
		var angle := n * PI * 0.5
		var segment := add_mesh(reticle, line, line_material, Vector3(cos(angle)*0.095,sin(angle)*0.095,0))
		segment.rotation.z = angle

func set_up_display() -> void:
	wide_panel = screen(display, Vector2(1.56, 0.51), Vector3(0, 0, -0.012), Color(0.037,0.073,0.12))
	heading_label = label(display, 36, COLOR_CYAN, Vector3(0, 0.148, 0.012))
	main_label = label(display, 43, Color(0.92,0.96,1.0), Vector3(0, 0.025, 0.01))
	hint_label = label(display, 23, Color(0.76,0.85,0.94), Vector3(0,-0.151,0.013))
	for index in range(3):
		shield_lamps.append(screen(display, Vector2(.099,.021), Vector3(-.625+.12*index,-.075,.014), COLOR_MINT))
	display.add_child(radar)
	radar.position = Vector3(.615,-.072,.022)
	var ring := TorusMesh.new()
	ring.inner_radius = 0.079
	ring.outer_radius = 0.085
	ring.rings = 18
	ring.ring_segments = 5
	var radar_ring := add_mesh(radar, ring, emissive(Color(0.18,.53,.74)), Vector3.ZERO)
	radar_ring.rotation.x = PI * 0.5
	var dot := SphereMesh.new()
	dot.radius = 0.009
	dot.height = 0.018
	dot.radial_segments = 6
	dot.rings = 3
	for index in range(8):
		radar_blips.append(add_mesh(radar, dot, emissive(COLOR_AMBER), Vector3.ZERO))

func label(parent: Node3D, points_size: int, color: Color, pos: Vector3) -> Label3D:
	var item := Label3D.new()
	item.font_size = points_size
	item.pixel_size = 0.0017
	item.modulate = color
	item.outline_size = 0
	item.position = pos
	parent.add_child(item)
	return item

func add_mesh(parent: Node3D, shape: Mesh, mat: Material, pos: Vector3) -> MeshInstance3D:
	var item := MeshInstance3D.new()
	item.mesh = shape
	item.material_override = mat
	item.position = pos
	item.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	parent.add_child(item)
	return item

func emissive(color: Color) -> StandardMaterial3D:
	var mat := StandardMaterial3D.new()
	mat.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.albedo_color = color
	return mat

func screen(parent: Node3D, size: Vector2, pos: Vector3, color: Color) -> MeshInstance3D:
	var plane := QuadMesh.new()
	plane.size = size
	return add_mesh(parent, plane, emissive(color), pos)

func set_up_room() -> void:
	if not immersive or not ClassDB.class_exists("OpenXRFbSceneManager"):
		return
	scene_manager = ClassDB.instantiate("OpenXRFbSceneManager") as Node
	if not scene_manager:
		return
	scene_manager.set("default_scene", ROOM_SEAT)
	scene_manager.set("auto_create", false)
	scene_manager.connect("openxr_fb_scene_capture_completed", _on_room_captured)
	origin.add_child(scene_manager)
	if get_tree().has_signal("on_request_permissions_result"):
		get_tree().connect("on_request_permissions_result", _on_room_permission)

func query_room() -> void:
	if not scene_manager:
		return
	if OS.has_feature("android") and not OS.get_granted_permissions().has(SCENE_PERMISSION):
		if not permission_requested:
			permission_requested = true
			OS.request_permission(SCENE_PERMISSION)
		return
	if not scene_manager.call("are_scene_anchors_created"):
		scene_manager.call("create_scene_anchors")

func _on_room_permission(permission: String, granted: bool) -> void:
	if permission == SCENE_PERMISSION and granted:
		query_room()

func _on_room_captured(success: bool) -> void:
	if not success:
		room_message = "Ajuste pelo gatilho."
		return
	if scene_manager.call("are_scene_anchors_created"):
		scene_manager.call("remove_scene_anchors")
	scene_manager.call("create_scene_anchors")
	room_message = "Sente, olhe em frente e confirme."

func can_show_room() -> bool:
	return immersive and xr.get_supported_environment_blend_modes().has(XRInterface.XR_ENV_BLEND_MODE_ALPHA_BLEND)

func set_view(next_view: int) -> void:
	view = next_view
	var mixed := view == View.ROOM
	get_viewport().transparent_bg = mixed
	environment.background_color = Color(0,0,0,0) if mixed else COLOR_SPACE
	if immersive:
		xr.environment_blend_mode = XRInterface.XR_ENV_BLEND_MODE_ALPHA_BLEND if mixed else XRInterface.XR_ENV_BLEND_MODE_OPAQUE
	space.visible = not mixed
	fighter.visible = view == View.EXTERIOR
	cabin.visible = view != View.EXTERIOR
	var inside := view != View.EXTERIOR
	var display_mount := cabin_display if inside else world
	if display.get_parent() != display_mount:
		display.reparent(display_mount, false)
	display.position = Vector3.ZERO if inside else Vector3(0, -0.64, -2.4)
	display.scale = Vector3.ONE * (0.49 if inside else 1.0)
	wide_panel.visible = not inside
	radar.visible = not inside
	last_panel = ""

func align_seat(use_room: bool) -> void:
	var pose := head.global_transform
	var forward := -pose.basis.z
	forward.y = 0.0
	if forward.length_squared() < 0.05:
		forward = Vector3.FORWARD
	world.rotation.y = atan2(-forward.x, -forward.z)
	world.global_position = pose.origin
	if not use_room:
		return
	var nearest := 0.44
	var seat_position := pose.origin
	var found := false
	for item in get_tree().get_nodes_in_group("room_seats"):
		var candidate: Vector3 = item.global_position
		var horizontal := Vector2(candidate.x - pose.origin.x, candidate.z - pose.origin.z).length()
		var seat_below := pose.origin.y - candidate.y
		if horizontal < nearest and seat_below > 0.14 and seat_below < 1.3:
			nearest = horizontal
			seat_position = candidate
			found = true
	if found:
		# Preserve o ângulo e a altura confirmados pelo piloto.
		var offset := Vector2(seat_position.x - pose.origin.x, seat_position.z - pose.origin.z).limit_length(0.18)
		world.global_position += Vector3(offset.x, 0, offset.y)
	room_message = "ASSENTO CADASTRADO" if found else "ASSENTO AJUSTADO"
	banner = room_message

func right_axis(button: String, cutoff: float) -> bool:
	var value: Variant = right.get_input(button)
	return typeof(value) == TYPE_FLOAT and float(value) >= cutoff

func _process(delta: float) -> void:
	if needs_alignment and (not immersive or xr.get_tracking_status() == XRInterface.XR_NORMAL_TRACKING):
		align_seat(false)
		needs_alignment = false
	if needs_alignment:
		return
	stick = left.get_vector2("throttle").limit_length()
	if stick.length() < 0.15:
		stick = Vector2.ZERO
	var firing := right_axis("fire", 0.53) or Input.is_physical_key_pressed(KEY_SPACE)
	var dodging := right_axis("evade", 0.62) or Input.is_physical_key_pressed(KEY_SHIFT)
	var camera_button := right.is_button_pressed("camera") or Input.is_physical_key_pressed(KEY_C)
	var room_button := right.is_button_pressed("seat") or Input.is_physical_key_pressed(KEY_B)
	var scan_button := left.is_button_pressed("scan")
	if not immersive:
		stick = Vector2(
			float(Input.is_physical_key_pressed(KEY_D)) - float(Input.is_physical_key_pressed(KEY_A)),
			float(Input.is_physical_key_pressed(KEY_W)) - float(Input.is_physical_key_pressed(KEY_S))
		).limit_length()
	if camera_button and previous_buttons.y < 0.5:
		if view == View.ROOM:
			align_seat(false)
			if status == "calibrating":
				status = pre_calibration_status
		set_view(View.EXTERIOR if view == View.COCKPIT else View.COCKPIT)
	if room_button and previous_buttons.z < 0.5:
		if not can_show_room():
			room_message = "REALIDADE MISTA INDISPONÍVEL"
		elif view != View.ROOM:
			pre_calibration_status = status
			status = "calibrating"
			room_message = "Sente, olhe em frente e confirme."
			align_seat(false)
			set_view(View.ROOM)
			query_room()
		else:
			if status == "calibrating":
				status = pre_calibration_status
			align_seat(false)
			set_view(View.COCKPIT)
	if scan_button and previous_buttons.w < 0.5 and status == "calibrating" and scene_manager:
		if scene_manager.call("is_scene_capture_supported"):
			scene_manager.call("request_scene_capture")
	if firing and previous_buttons.x < 0.5 and status != "running":
		if status == "calibrating":
			align_seat(true)
			status = pre_calibration_status
		if status != "running":
			start_flight()
	previous_buttons = Vector4(float(firing),float(camera_button),float(room_button),float(scan_button))
	if status == "running":
		step_flight(minf(delta, 0.05), firing, dodging)
	draw_flight()

func start_flight() -> void:
	for pool in [targets, bolts]:
		for item in pool:
			item.node.queue_free()
		pool.clear()
	status = "running"
	elapsed = 0.0
	shield = 3
	points = 0
	active_weapon = "pulso"
	ammo = 0
	wave_index = 0
	cooldown = 0.20
	roll = 0.0
	bank = 0.0
	roll_cooldown = 0.0
	hit_cooldown = 0.0
	craft = Vector2.ZERO

func flight_feedback(stream: AudioStream, strength: float, duration: float) -> void:
	audio.stream = stream
	audio.play()
	if immersive:
		right.trigger_haptic_pulse("feedback", 0.0, strength, duration, 0.0)

func is_pickup(kind: String) -> bool:
	return weapons.has(kind) and int(weapons[kind].ammo) > 0

func projected_position(seconds: float) -> Vector2:
	return (craft + stick * MOVE_SPEED * seconds).clamp(-CRAFT_LIMIT, CRAFT_LIMIT)

func collision_threat() -> Dictionary:
	var nearest: Dictionary = {}
	var closest_time := INF
	for target in targets:
		var depth := SHIP_Z - float(target.z)
		if not target.active or is_pickup(target.kind) or depth <= 0 or depth > SONAR_RANGE:
			continue
		var seconds := depth / APPROACH_SPEED
		if seconds >= closest_time:
			continue
		if projected_position(seconds).distance_to(target.xy) <= float(target.radius) + SHIP_RADIUS:
			nearest = target
			closest_time = seconds
	return {"target": nearest, "seconds": closest_time} if not nearest.is_empty() else {}

func next_pickup() -> Dictionary:
	var nearest: Dictionary = {}
	for target in targets:
		if target.active and is_pickup(target.kind) and float(target.z) < SHIP_Z:
			if nearest.is_empty() or float(target.z) > float(nearest.z):
				nearest = target
	return nearest

func fire_weapon() -> void:
	var weapon: Dictionary = weapons[active_weapon]
	for velocity in weapon.lateral:
		var laser := add_mesh(visuals, bolt_shape, weapon_materials[active_weapon], Vector3.ZERO)
		bolts.append({"node": laser, "xy": craft, "old_xy": craft, "z": SHIP_Z-.55,
			"old_z": SHIP_Z-.55, "active": true, "vx": float(velocity), "weapon": active_weapon})
		laser.rotation.y = -float(velocity)*.018
	cooldown = float(weapon.interval)
	flight_feedback(FIRE_SOUND, 0.18, 0.032)
	if int(weapon.ammo) > 0:
		ammo -= 1
		if ammo == 0:
			active_weapon = "pulso"

func spawn_target(spec: Array) -> void:
	var kind := String(spec[0])
	var position_xy := Vector2(float(spec[1]), float(spec[2]))
	var drone := kind == "drone"
	var pickup := is_pickup(kind)
	var shape: Mesh = capsule_shape if pickup else target_shape if drone else rock_shape
	var mat: Material = weapon_materials[kind] if pickup else drone_mat if drone else rock_mat
	var item := add_mesh(visuals, shape, mat, Vector3.ZERO)
	targets.append({"node": item, "xy": position_xy, "z": -59.0, "kind": kind,
		"pickup": pickup, "radius": .68 if kind == "rock" else .62, "active": true})

func step_flight(dt: float, firing: bool, dodging: bool) -> void:
	elapsed += dt
	craft = projected_position(dt)
	bank = lerpf(bank, -stick.x * 0.31, 1.0-exp(-10.0*dt))
	cooldown -= dt
	roll -= dt
	roll_cooldown -= dt
	hit_cooldown -= dt
	if dodging and roll_cooldown <= 0:
		roll = 0.55
		roll_cooldown = DODGE_RECHARGE
		flight_feedback(EVADE_SOUND, 0.24, 0.065)
	if firing and cooldown <= 0.0:
		fire_weapon()
	while wave_index < wave_data.size() and float(wave_data[wave_index].at) <= elapsed:
		for spec in wave_data[wave_index].objects:
			spawn_target(spec)
		wave_index += 1
	for bolt in bolts:
		bolt.old_xy = bolt.xy
		bolt.old_z = bolt.z
		bolt.xy.x += dt * float(bolt.vx)
		bolt.z -= dt * float(weapons[bolt.weapon].speed)
		bolt.active = float(bolt.z) > -65.0
	for target in targets:
		update_target(target, dt)
	compact(targets)
	compact(bolts)
	if shield == 0:
		status = "lost"
	elif elapsed >= TIME_LIMIT:
		status = "won"

func update_target(target: Dictionary, dt: float) -> void:
	var previous_z: float = target.z
	target.z += dt * APPROACH_SPEED
	if not target.pickup:
		for bolt in bolts:
			if not bolt.active:
				continue
			var weapon: Dictionary = weapons[bolt.weapon]
			var radius := float(target.radius) + float(weapon.radius)
			var old_depth := float(bolt.old_z) - previous_z
			var new_depth := float(bolt.z) - float(target.z)
			if old_depth < -radius or new_depth > radius:
				continue
			var fraction := clampf(old_depth / maxf(.0001, old_depth-new_depth), 0, 1)
			var projectile := (bolt.old_xy as Vector2).lerp(bolt.xy, fraction)
			if projectile.distance_to(target.xy) > radius:
				continue
			bolt.active = false
			if target.kind == "drone" or weapon.breaksRocks:
				if target.kind == "drone":
					points += 100
				target.active = false
				return

	if previous_z >= SHIP_Z or float(target.z) < SHIP_Z:
		return
	target.active = false
	var distance := craft.distance_to(target.xy)
	if target.pickup:
		if distance <= PICKUP_RADIUS:
			active_weapon = target.kind
			ammo = int(weapons[active_weapon].ammo)
			flight_feedback(EVADE_SOUND, .37, .10)
	elif distance <= float(target.radius) + SHIP_RADIUS and roll <= 0 and hit_cooldown <= 0:
		shield -= 1
		hit_cooldown = 0.85
		flight_feedback(SHIELD_SOUND, 0.51, 0.135)


func compact(pool: Array[Dictionary]) -> void:
	for index in range(pool.size()-1,-1,-1):
		if not pool[index].active:
			pool[index].node.queue_free()
			pool.remove_at(index)

func place(point: Vector2, z: float) -> Vector3:
	if view == View.EXTERIOR:
		return Vector3(point.x * .66, point.y * .68 - .22, z)
	var relative := point - craft
	if view == View.ROOM:
		return Vector3(relative.x * .29, relative.y * .24, -1.46 + (z-SHIP_Z)*.093)
	return Vector3(relative.x * .66, relative.y * .68, z-SHIP_Z-1.5)

func draw_flight() -> void:
	fighter.position = place(craft,SHIP_Z)
	fighter.rotation.z = bank + (-TAU * (1.0 - roll/.55) if roll > 0.0 else 0.0)
	fighter.visible = view == View.EXTERIOR and (hit_cooldown <= 0 or int(hit_cooldown*18) % 2 == 0)
	reticle.visible = status == "running"
	reticle.position = place(craft,-14.0 if view != View.ROOM else -17.0)
	for bolt in bolts:
		bolt.node.position = place(bolt.xy,bolt.z)
		var view_scale := Vector3(.44,.44,.25) if view == View.ROOM else Vector3.ONE
		bolt.node.scale = view_scale * (1.65 if bolt.weapon == "ion" else 1.0)
	for target in targets:
		target.node.position = place(target.xy,target.z)
		var drone: bool = target.kind == "drone"
		if target.pickup:
			target.node.rotation = Vector3(PI*.5+0.2, sin(elapsed*4)*.43, 0)
		else:
			target.node.rotation.y += 0.023 if drone else 0.012
		var base_scale := Vector3(1.25,.66,1.0) if drone else Vector3.ONE
		target.node.scale = base_scale * (0.34 if view == View.ROOM else .78)
	for i in range(radar_blips.size()):
		var blip := radar_blips[i]
		blip.visible = i < targets.size() and status == "running"
		if blip.visible:
			var target := targets[i]
			blip.position = Vector3(clampf((float(target.xy.x)-craft.x)*.022,-.06,.06),
				clampf((SHIP_Z-float(target.z))/54.0,0,1)*.105-.051,.01)
	if view != View.EXTERIOR:
		cabin_instruments.refresh(targets, craft, stick*MOVE_SPEED, collision_threat(),
			next_pickup(), active_weapon, ammo, weapons, status == "running")
	update_panel()

func update_panel() -> void:
	var display_time := maxi(0, ceili(TIME_LIMIT-elapsed))
	var line := "%02d s    %04d PTS" % [display_time,points]
	var header := "CABINE  •  ESQUIVA EM RECARGA" if roll_cooldown > 0 else "CABINE  •  ESQUIVA PRONTA"
	if view == View.EXTERIOR:
		header = "VISTA EXTERNA"
	elif view == View.ROOM:
		header = "CABINE NA SALA"
	var hint := "GRIP  Esquiva    A  Câmera    B  Sala" if immersive else "ESPAÇO  Disparo    SHIFT  Esquiva    C  Câmera"
	match status:
		"ready":
			line = "PATRULHA ORBITAL"
			header = room_message if room_message == "REALIDADE MISTA INDISPONÍVEL" else header
			hint = "Gatilho  Iniciar    A  Câmera    B  Sala" if immersive else "ESPAÇO  Iniciar    C  Câmera"
		"calibrating":
			line = "ALINHAR CADEIRA"
			hint = "Sente, olhe em frente e aperte o gatilho."
			if scene_manager:
				line = "ALINHAR CADEIRA   •   Y  SALA"
		"won":
			line = "SETOR LIVRE   %04d" % points
			hint = "Gatilho ou Espaço para reiniciar."
		"lost":
			line = "ESCUDO ESGOTADO"
			hint = "Gatilho ou Espaço para reiniciar."
	if view == View.ROOM and status == "running" and elapsed < 3.0:
		header = banner
	var key := "%s|%s|%s|%d" % [header,line,hint,shield]
	if last_panel == key:
		return
	last_panel = key
	heading_label.text = header
	main_label.text = line
	hint_label.text = hint
	for i in range(shield_lamps.size()):
		shield_lamps[i].visible = i < shield
