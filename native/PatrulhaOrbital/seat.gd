extends Node3D

func setup_scene(entity: Object) -> void:
	for semantic in entity.get_semantic_labels():
		if semantic.to_upper() in ["COUCH", "CHAIR", "SEAT"]:
			add_to_group("room_seats")
			return
