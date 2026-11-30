export function releaseVelocity(existing, drag, elapsedMs) {
  return elapsedMs > 100 ? existing : existing + drag;
}
export function limitDepth(position, velocity, origin, range = 1.5) {
  const min = origin - range,
    max = origin + range;
  return {
    position: Math.max(min, Math.min(max, position)),
    velocity:
      (position >= max && velocity > 0) || (position <= min && velocity < 0)
        ? 0
        : velocity,
  };
}
export function softenLimit(value, limit, dt) {
  const target = Math.max(-limit, Math.min(limit, value));
  return target + (value - target) * Math.exp(-10 * dt);
}
export function wrapOffset(min, max, velocity, margin = 0.02) {
  // Only wrap in the direction of travel, so an object entering from the
  // opposite edge cannot immediately wrap back while still off screen.
  if (velocity > 0 && min > 1 + margin) return -1 - margin - max;
  if (velocity < 0 && max < -1 - margin) return 1 + margin - min;
  return 0;
}

// Semi-implicit force integration: a ramped tangential wind, radial spring,
// and height spring create a vertical funnel without prescribing object paths.
export function stepVortex(state, dt, elapsed, index, count) {
  const height = count > 1 ? index / (count - 1) : 0.5,
    targetY = -2.8 + height * 5.6,
    targetRadius = 0.6 + height * 2.2;
  const radius = Math.hypot(state.x, state.z),
    ux = radius > 1e-5 ? state.x / radius : Math.cos(index * 2.4),
    uz = radius > 1e-5 ? state.z / radius : Math.sin(index * 2.4);
  const ramp = Math.min(1, Math.max(0, elapsed / 2.5));
  const tangentialVelocity = -uz * state.vx + ux * state.vz;
  const centripetal = Math.min(
    160,
    (tangentialVelocity * tangentialVelocity) / Math.max(radius, 0.5),
  );
  const radial = ((targetRadius - radius) * 20 - centripetal) * ramp;
  const burst =
    1 + 0.8 * Math.pow(Math.sin(Math.PI * Math.min(1, elapsed / 8)), 2);
  const tangent = 22 * ramp * burst;
  const ax = ux * radial - uz * tangent - state.vx * 1.05,
    az = uz * radial + ux * tangent - state.vz * 1.05;
  const ay = (targetY - state.y) * 1.8 * ramp - state.vy * 1.4 * ramp;
  state.vx += ax * dt;
  state.vy += ay * dt;
  state.vz += az * dt;
  const speed = Math.hypot(state.vx, state.vy, state.vz),
    maxSpeed = 24;
  if (speed > maxSpeed) {
    const scale = maxSpeed / speed;
    state.vx *= scale;
    state.vy *= scale;
    state.vz *= scale;
  }
  state.x += state.vx * dt;
  state.y += state.vy * dt;
  state.z += state.vz * dt;
  state.spin += (1.3 * ramp - state.spin) * Math.min(1, dt * 1.6);
  state.rz += state.spin * dt;
  return state;
}
// A critically damped spring returns each simulated body without an abrupt reversal.
export function stepReturn(state, start, dt) {
  const stiffness = 9,
    damping = 6;
  for (const [position, velocity] of [
    ["x", "vx"],
    ["y", "vy"],
    ["z", "vz"],
  ]) {
    state[velocity] +=
      (stiffness * (start[position] - state[position]) -
        damping * state[velocity]) *
      dt;
    state[position] += state[velocity] * dt;
  }
  const angleError = Math.atan2(
    Math.sin(start.rz - state.rz),
    Math.cos(start.rz - state.rz),
  );
  state.spin += (stiffness * angleError - damping * state.spin) * dt;
  state.rz += state.spin * dt;
  return state;
}
export function returnSettled(state, start) {
  const distance = Math.hypot(
    state.x - start.x,
    state.y - start.y,
    state.z - start.z,
  );
  const speed = Math.hypot(state.vx, state.vy, state.vz);
  const angle = Math.abs(
    Math.atan2(Math.sin(start.rz - state.rz), Math.cos(start.rz - state.rz)),
  );
  return (
    distance < 0.01 &&
    speed < 0.025 &&
    angle < 0.01 &&
    Math.abs(state.spin) < 0.025
  );
}
