function pullOf(body, point) {
  const dx = body.x - point.x;
  const dy = body.y - point.y;
  const dz = body.z - point.z;
  const soft = body.soft ?? 0;
  const denom = (dx * dx + dy * dy + dz * dz + soft * soft) ** 1.5;
  if (denom === 0) return { x: 0, y: 0 };
  return { x: (body.mu * dx) / denom, y: (body.mu * dy) / denom };
}

export function pullAt(bodies, point) {
  const total = { x: 0, y: 0 };
  for (const body of bodies) {
    if (body.active === false) continue;
    const pull = pullOf(body, point);
    total.x += pull.x;
    total.y += pull.y;
  }
  return total;
}
