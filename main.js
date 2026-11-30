import * as THREE from "three";
import * as opentype from "opentype.js";
import {
  releaseVelocity,
  limitDepth,
  softenLimit,
  wrapOffset,
  stepVortex,
  stepReturn,
  returnSettled,
} from "./motion.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
const canvas = document.querySelector("#scene"),
  status = document.querySelector("#status");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x000000);
const scene = new THREE.Scene(),
  camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
camera.position.z = 14;
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const objects = [],
  raycaster = new THREE.Raycaster(),
  pointer = new THREE.Vector2(),
  clock = new THREE.Clock();
let selected = 0,
  hovered = null,
  grab = null,
  zoom = 14,
  pointers = new Map(),
  pinchDistance = 0,
  tabSelection = false,
  universe = false,
  portraitTimer,
  transitioning = false,
  vortex = null;
const overlay = document.querySelector("#universe");
const fluteMat = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uHighlight: { value: 0 } },
  vertexShader: `varying vec3 vN;varying vec3 vP;void main(){vN=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*p;}`,
  fragmentShader: `uniform float uTime;uniform float uHighlight;varying vec3 vN;varying vec3 vP;void main(){vec3 n=normalize(vN);float light=abs(dot(n,normalize(vec3(.5,.8,1.))));float rim=pow(1.-abs(dot(n,normalize(-vP))),2.);float stripe=pow(abs(sin(n.x*9.+n.y*5.+uTime*.35)),18.);float v=.08+smoothstep(.22,.7,light)*.38+rim*.6+stripe*.22+uHighlight*.14;v=clamp(v,0.,1.);gl_FragColor=vec4(vec3(v),1.);}`,
});
const outlineMat = new THREE.ShaderMaterial({
  uniforms: { uHighlight: { value: 0 } },
  vertexShader: `void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);p.xy+=n.xy*.025;gl_Position=projectionMatrix*p;}`,
  fragmentShader: `uniform float uHighlight;void main(){gl_FragColor=vec4(vec3(.5+uHighlight*.5),1.);}`,
  side: THREE.BackSide,
});
function addBody(root, position, velocity, spin, radius) {
  root.position.copy(position);
  scene.add(root);
  let body = { root, velocity, spin, radius, base: position.clone() };
  objects.push(body);
  return body;
}
status.textContent = "LOADING";
new GLTFLoader().load(
  "/projects/flute-spacemania/flute.glb",
  (g) => {
    const model = g.scene,
      box = new THREE.Box3().setFromObject(model),
      size = box.getSize(new THREE.Vector3()),
      center = box.getCenter(new THREE.Vector3());
    model.position.sub(center);
    let scale = 7.4 / Math.max(size.x, size.y, size.z);
    model.scale.setScalar(scale);
    model.position.multiplyScalar(scale);
    const meshes = [];
    model.traverse((o) => {
      if (o.isMesh) meshes.push(o);
    });
    meshes.forEach((o) => {
      o.material = new THREE.MeshBasicMaterial({ color: 0x000000 });
      const outline = new THREE.Mesh(o.geometry, outlineMat);
      outline.position.copy(o.position);
      outline.rotation.copy(o.rotation);
      outline.scale.copy(o.scale);
      o.parent.add(outline);
    });
    let root = new THREE.Group();
    root.add(model);
    root.rotation.set(-0.15, -0.25, -0.43);
    const flute = addBody(
      root,
      new THREE.Vector3(-0.6, 0.2, 0),
      new THREE.Vector3(0.08, 0.025, 0),
      new THREE.Vector3(0.035, 0.07, 0.025),
      2.5,
    );
    objects.splice(objects.indexOf(flute), 1);
    objects.unshift(flute);
    status.textContent = "";
  },
  undefined,
  () => {
    status.textContent = "FLUTE COULD NOT LOAD";
  },
);
const frame = new THREE.Group(),
  white = new THREE.MeshBasicMaterial({ color: 0xffffff }),
  black = new THREE.MeshBasicMaterial({ color: 0x000000 });
const back = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.5, 0.12), white);
frame.add(back);
const inset = new THREE.Mesh(new THREE.BoxGeometry(1.62, 2.37, 0.13), black);
inset.position.z = 0.035;
frame.add(inset);
new THREE.TextureLoader().load(
  "/projects/flute-spacemania/mona-lisa.jpg",
  (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    const imageMat = new THREE.ShaderMaterial({
      uniforms: { map: { value: texture } },
      vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform sampler2D map;varying vec2 vUv;void main(){vec3 c=texture2D(map,vUv).rgb;float g=dot(c,vec3(.299,.587,.114));g=clamp((g-.18)*1.35,0.,1.);gl_FragColor=vec4(vec3(g),1.);}`,
    });
    let painting = new THREE.Mesh(
      new THREE.PlaneGeometry(1.48, 2.23),
      imageMat,
    );
    painting.position.z = 0.105;
    frame.add(painting);
  },
  undefined,
  () => {
    status.textContent = "PAINTING COULD NOT LOAD";
  },
);
frame.rotation.set(0.08, -0.25, 0.12);
const painting = addBody(
  frame,
  new THREE.Vector3(3, 1, -1.2),
  new THREE.Vector3(-0.035, 0.045, 0),
  new THREE.Vector3(0.025, -0.05, 0.02),
  1.15,
);
// Bravura glyph outlines are extruded into 3D meshes.
const musicInk = new THREE.MeshBasicMaterial({ color: 0x000000 });
function makeMusic(font, code, pos, velocity, spin) {
  const path = font.getPath(String.fromCodePoint(code), 0, 0, 100),
    shapes = new THREE.ShapePath();
  for (const c of path.commands) {
    switch (c.type) {
      case "M":
        shapes.moveTo(c.x, -c.y);
        break;
      case "L":
        shapes.lineTo(c.x, -c.y);
        break;
      case "Q":
        shapes.quadraticCurveTo(c.x1, -c.y1, c.x, -c.y);
        break;
      case "C":
        shapes.bezierCurveTo(c.x1, -c.y1, c.x2, -c.y2, c.x, -c.y);
        break;
      case "Z":
        shapes.currentPath.closePath();
        break;
    }
  }
  const geometry = new THREE.ShapeGeometry(shapes.toShapes(), 24);
  geometry.computeBoundingBox();
  const size = new THREE.Vector3(),
    center = new THREE.Vector3();
  geometry.boundingBox.getSize(size);
  geometry.boundingBox.getCenter(center);
  geometry.translate(-center.x, -center.y, -center.z);
  geometry.scale(1.6 / size.y, 1.6 / size.y, 1.6 / size.y);
  const root = new THREE.Group();
  const face = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide }),
  );
  const lines = new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry),
    new THREE.LineBasicMaterial({ color: 0xffffff }),
  );
  lines.position.z = 0.002;
  root.add(face, lines);
  root.rotation.z = 0.15;
  const body = addBody(
    root,
    new THREE.Vector3(...pos),
    new THREE.Vector3(...velocity),
    new THREE.Vector3(0, 0, spin[2]),
    0.8,
  );
  body.flat = true;
}
fetch("/projects/flute-spacemania/Bravura.otf")
  .then((r) => {
    if (!r.ok) throw Error("font");
    return r.arrayBuffer();
  })
  .then((data) => {
    const font = opentype.parse(data);
    makeMusic(
      font,
      0xe1d7,
      [-4, 2.5, -2],
      [0.08, -0.055, 0],
      [0.08, 0.13, 0.04],
    );
    makeMusic(
      font,
      0xe1d7,
      [1, -2.3, -1],
      [-0.045, 0.075, 0],
      [0.05, -0.08, 0.07],
    );
    makeMusic(
      font,
      0xe050,
      [4, -1.7, -2],
      [-0.06, 0.035, 0],
      [0.04, 0.1, -0.03],
    );
    makeMusic(
      font,
      0xe062,
      [-3, -1.8, -1],
      [0.04, 0.055, 0],
      [-0.06, 0.08, 0.04],
    );
  })
  .catch(() => {
    status.textContent = "MUSICAL SYMBOLS COULD NOT LOAD";
  });
// The second universe contains a separate framed 3D portrait.
const einstein = new THREE.Group();
const eBack = new THREE.Mesh(
  new THREE.BoxGeometry(2.8, 3.8, 0.16),
  new THREE.MeshBasicMaterial({ color: 0xffffff }),
);
einstein.add(eBack);
const eInset = new THREE.Mesh(
  new THREE.BoxGeometry(2.68, 3.68, 0.17),
  new THREE.MeshBasicMaterial({ color: 0x000000 }),
);
eInset.position.z = 0.03;
einstein.add(eInset);
new THREE.TextureLoader().load(
  "/projects/flute-spacemania/einstein.jpg",
  (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    const portrait = new THREE.Mesh(
      new THREE.PlaneGeometry(2.5, 3.5),
      new THREE.ShaderMaterial({
        uniforms: { map: { value: texture } },
        vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `uniform sampler2D map;varying vec2 vUv;void main(){vec3 c=texture2D(map,vUv).rgb;float g=dot(c,vec3(.299,.587,.114));gl_FragColor=vec4(vec3(g),1.);}`,
      }),
    );
    portrait.position.z = 0.13;
    einstein.add(portrait);
  },
);
einstein.position.set(3.2, 0, 0);
einstein.rotation.set(0.03, -0.2, 0.03);
einstein.visible = false;
scene.add(einstein);
const einsteinBody = {
  root: einstein,
  velocity: new THREE.Vector3(0.035, 0.025, 0),
  spin: new THREE.Vector3(0.02, 0.035, 0.02),
};
// Move the actual camera forward through the scene while objects follow at a
// slower rate. Their saved positions are restored before the universe changes.
let flight = null;
function travelToUniverse(next = true) {
  if (transitioning) return;
  transitioning = true;
  grab = null;
  document.querySelector("main").classList.add("in-flight");
  const bodies = next ? objects.filter((o) => o.root.visible) : [einsteinBody];
  flight = {
    next,
    started: performance.now(),
    cameraZ: camera.position.z,
    bodies: bodies.map((body, index) => ({
      body,
      position: body.root.position.clone(),
      rotation: body.root.rotation.clone(),
      lag: 0.43 + (index % 5) * 0.055,
      turn: (index % 2 ? 1 : -1) * (0.12 + (index % 3) * 0.04),
    })),
  };
}
function updateFlight() {
  const t = Math.min(1, (performance.now() - flight.started) / 2550),
    ease = t * t * (3 - 2 * t),
    distance = 34 * ease;
  camera.position.z = flight.cameraZ - distance;
  const shake = 0.065 * Math.sin(Math.PI * t);
  camera.position.x = Math.sin(t * 87) * shake;
  camera.position.y = Math.cos(t * 71) * shake;
  for (const item of flight.bodies) {
    const root = item.body.root;
    root.position.z = item.position.z - distance * item.lag;
    root.position.x = item.position.x * (1 + ease * 0.18);
    root.position.y = item.position.y * (1 + ease * 0.18);
    root.rotation.z = item.rotation.z + item.turn * ease;
    if (!item.body.flat)
      root.rotation.y = item.rotation.y + item.turn * ease * 0.35;
  }
  camera.updateMatrixWorld();
  renderer.render(scene, camera);
  if (t >= 1) {
    const next = flight.next;
    for (const item of flight.bodies) {
      item.body.root.position.copy(item.position);
      item.body.root.rotation.copy(item.rotation);
    }
    flight = null;
    camera.position.set(0, 0, 14);
    setUniverse(next);
    document.querySelector("main").classList.remove("in-flight");
    document.querySelector("#warp").classList.add("arrival-shake");
    setTimeout(() => {
      document.querySelector("#warp").classList.remove("arrival-shake");
      transitioning = false;
    }, 450);
  }
}
function setUniverse(next) {
  universe = next;
  grab = null;
  hovered = null;
  clearTimeout(portraitTimer);
  for (const o of objects) o.root.visible = !next;
  document.querySelector(".top").classList.toggle("hidden", next);
  document.querySelector(".command").classList.toggle("hidden", next);
  document.querySelector("footer").classList.toggle("hidden", next);
  overlay.classList.toggle("active", next);
  overlay.setAttribute("aria-hidden", String(!next));
  einstein.visible = false;
  if (next) {
    zoom = 14;
    portraitTimer = setTimeout(() => {
      if (universe) einstein.visible = true;
    }, 1900);
  } else canvas.focus();
}

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  einstein.position.x = innerWidth < 700 ? 1.05 : 3.2;
  einstein.position.y = innerWidth < 700 ? -1.45 : 0;
  einstein.scale.setScalar(innerWidth < 700 ? 0.72 : 1);
}
addEventListener("resize", resize);
resize();
function coords(e) {
  pointer.set(
    (e.clientX / innerWidth) * 2 - 1,
    (-e.clientY / innerHeight) * 2 + 1,
  );
  raycaster.setFromCamera(pointer, camera);
}
function hit(e) {
  coords(e);
  if (universe)
    return einstein.visible && raycaster.intersectObject(einstein, true).length
      ? einsteinBody
      : null;
  let hits = raycaster.intersectObjects(
    objects.map((o) => o.root),
    true,
  );
  if (!hits.length) return null;
  let root = hits[0].object;
  while (root.parent && root.parent !== scene) root = root.parent;
  return objects.find((o) => o.root === root) || null;
}
function world(e, z) {
  coords(e);
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -z),
    v = new THREE.Vector3();
  return raycaster.ray.intersectPlane(plane, v) || v;
}
function impulse(body, x, y) {
  body.velocity.x = THREE.MathUtils.clamp(body.velocity.x + x, -2, 2);
  body.velocity.y = THREE.MathUtils.clamp(body.velocity.y + y, -2, 2);
  body.spin.z = THREE.MathUtils.clamp(body.spin.z + x * 0.2, -0.8, 0.8);
  body.spin.y = THREE.MathUtils.clamp(body.spin.y + y * 0.2, -0.8, 0.8);
}
// Empty-space clicks deliberately slow fast objects toward the scene speed limits.
function spaceImpulse(body, x, y) {
  body.velocity.x += x;
  body.velocity.y += y;
  body.spin.z += x * 0.2;
  body.spin.y += y * 0.2;
  body.impulseDamping = true;
}
function dampImpulse(body, dt) {
  if (!body.impulseDamping) return;
  body.velocity.x = softenLimit(body.velocity.x, 2, dt);
  body.velocity.y = softenLimit(body.velocity.y, 2, dt);
  body.spin.z = softenLimit(body.spin.z, 0.8, dt);
  body.spin.y = softenLimit(body.spin.y, 0.8, dt);
  if (
    Math.abs(body.velocity.x) <= 2.001 &&
    Math.abs(body.velocity.y) <= 2.001 &&
    Math.abs(body.spin.z) <= 0.801 &&
    Math.abs(body.spin.y) <= 0.801
  )
    body.impulseDamping = false;
}
canvas.addEventListener("pointerdown", (e) => {
  if (transitioning || vortex) return;
  canvas.focus();
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 2) {
    const p = [...pointers.values()];
    pinchDistance = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
    grab = null;
    return;
  }
  let body = hit(e);
  if (body) {
    if (body !== einsteinBody) selected = objects.indexOf(body);
    let point = world(e, body.root.position.z);
    grab = {
      body,
      offset: body.root.position.clone().sub(point),
      last: point,
      time: performance.now(),
      started: performance.now(),
      vx: 0,
      vy: 0,
      moved: false,
    };
    canvas.style.cursor = "grabbing";
  } else {
    let p = world(e, 0);
    objects.forEach((o) => {
      let d = o.root.position.clone().sub(p).normalize();
      spaceImpulse(o, d.x * 0.32, d.y * 0.32);
    });
  }
});
canvas.addEventListener("pointermove", (e) => {
  if (pointers.has(e.pointerId))
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size >= 2) {
    const p = [...pointers.values()],
      dist = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
    if (pinchDistance)
      zoom = THREE.MathUtils.clamp(
        zoom + (pinchDistance - dist) * 0.025,
        9,
        21,
      );
    pinchDistance = dist;
    return;
  }
  if (grab) {
    const p = world(e, grab.body.root.position.z),
      dt = Math.max((performance.now() - grab.time) / 1000, 0.016),
      dx = p.x - grab.last.x,
      dy = p.y - grab.last.y;
    grab.vx = dx / dt;
    grab.vy = dy / dt;
    if (Math.abs(dx) + Math.abs(dy) > 0.005) grab.moved = true;
    grab.body.root.position.x += dx;
    grab.body.root.position.y += dy;
    if (!grab.body.flat) {
      grab.body.root.rotation.y += dx * 0.12;
      grab.body.root.rotation.x -= dy * 0.12;
    }
    grab.last = p;
    grab.time = performance.now();
    return;
  }
  hovered = hit(e);
  canvas.style.cursor = hovered ? "grab" : "crosshair";
});
function release(e, cancel = false) {
  pointers.delete(e.pointerId);
  if (pointers.size < 2) pinchDistance = 0;
  if (grab) {
    if (!cancel && !grab.moved && grab.body === einsteinBody) {
      grab = null;
      travelToUniverse(false);
      return;
    }
    if (!cancel && !grab.moved && grab.body === painting) {
      grab = null;
      travelToUniverse();
      return;
    }
    if (!cancel) {
      if (grab.moved) {
        const elapsed = performance.now() - grab.time;
        grab.body.velocity.x = releaseVelocity(
          grab.body.velocity.x,
          grab.vx,
          elapsed,
        );
        grab.body.velocity.y = releaseVelocity(
          grab.body.velocity.y,
          grab.vy,
          elapsed,
        );
        grab.body.spin.x = THREE.MathUtils.clamp(
          grab.body.spin.x - grab.vy * 0.1,
          -1,
          1,
        );
        grab.body.spin.y = THREE.MathUtils.clamp(
          grab.body.spin.y + grab.vx * 0.1,
          -1,
          1,
        );
        grab.body.spin.z = THREE.MathUtils.clamp(
          grab.body.spin.z + grab.vx * 0.08,
          -1,
          1,
        );
      } else if (performance.now() - grab.started < 200)
        impulse(grab.body, 0.35, 0.2);
    }
    grab = null;
  }
  canvas.style.cursor = "crosshair";
}
canvas.addEventListener("pointerup", (e) => release(e));
canvas.addEventListener("pointercancel", (e) => release(e, true));
canvas.addEventListener(
  "wheel",
  (e) => {
    e.preventDefault();
  },
  { passive: false },
);
canvas.addEventListener("keydown", (e) => {
  if (vortex) {
    e.preventDefault();
    return;
  }
  if (universe && e.key === "Enter" && einstein.visible) {
    e.preventDefault();
    travelToUniverse(false);
    return;
  }
  let body = universe ? einsteinBody : objects[selected];
  if (e.key === "Tab" && !e.shiftKey && !tabSelection && objects.length > 1) {
    e.preventDefault();
    selected = (selected + 1) % objects.length;
    tabSelection = true;
    return;
  }
  if (!body) return;
  let handled = true;
  switch (e.key) {
    case "ArrowLeft":
      impulse(body, -0.5, 0);
      break;
    case "ArrowRight":
      impulse(body, 0.5, 0);
      break;
    case "ArrowUp":
      impulse(body, 0, 0.5);
      break;
    case "ArrowDown":
      impulse(body, 0, -0.5);
      break;
    case " ":
      impulse(body, 0.35, 0.25);
      break;
    case "+":
    case "=":
      zoom = Math.max(9, zoom - 1);
      break;
    case "-":
      zoom = Math.min(21, zoom + 1);
      break;
    case "Escape":
      grab = null;
      break;
    default:
      handled = false;
  }
  if (handled) e.preventDefault();
});
canvas.addEventListener("blur", () => {
  tabSelection = false;
  grab = null;
});
// Project all eight corners of the world-space bounds. Wrapping happens only after
// the entire conservative projected rectangle has cleared an edge.
const bounds = new THREE.Box3(),
  corner = new THREE.Vector3();
function wrap(body) {
  body.root.updateWorldMatrix(true, true);
  bounds.setFromObject(body.root);
  if (bounds.isEmpty()) return;
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity;
  for (const x of [bounds.min.x, bounds.max.x])
    for (const y of [bounds.min.y, bounds.max.y])
      for (const z of [bounds.min.z, bounds.max.z]) {
        corner.set(x, y, z).project(camera);
        minX = Math.min(minX, corner.x);
        maxX = Math.max(maxX, corner.x);
        minY = Math.min(minY, corner.y);
        maxY = Math.max(maxY, corner.y);
      }
  const height =
      2 *
      Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) *
      (camera.position.z - body.root.position.z),
    width = height * camera.aspect;
  // Leave a small margin for the shader's extruded outline.
  const margin = 0.02;
  body.root.position.x +=
    (wrapOffset(minX, maxX, body.velocity.x, margin) * width) / 2;
  body.root.position.y +=
    (wrapOffset(minY, maxY, body.velocity.y, margin) * height) / 2;
}
function startVortex() {
  if (vortex || universe || transitioning) return;
  grab = null;
  hovered = null;
  vortex = {
    started: performance.now(),
    simulated: 0,
    items: objects
      .filter((o) => o.root.visible)
      .map((body) => {
        const start = {
          x: body.root.position.x,
          y: body.root.position.y,
          z: body.root.position.z,
          rx: body.root.rotation.x,
          ry: body.root.rotation.y,
          rz: body.root.rotation.z,
        };
        return {
          body,
          start,
          velocity: body.velocity.clone(),
          spin: body.spin.clone(),
          state: {
            ...start,
            vx: body.velocity.x,
            vy: body.velocity.y,
            vz: body.velocity.z,
            spin: body.spin.z,
          },
          end: null,
        };
      }),
  };
}
function updateVortex() {
  const elapsed = (performance.now() - vortex.started) / 1000,
    step = 1 / 120,
    target = Math.min(elapsed, 16);
  while (vortex.simulated + step <= target) {
    vortex.items.forEach((item, index) => {
      if (vortex.simulated < 8)
        stepVortex(
          item.state,
          step,
          vortex.simulated,
          index,
          vortex.items.length,
        );
      else stepReturn(item.state, item.start, step);
    });
    vortex.simulated += step;
  }
  for (const item of vortex.items) {
    const p = item.state;
    item.body.root.position.set(p.x, p.y, p.z);
    item.body.root.rotation.set(p.rx, p.ry, p.rz);
  }
  if (
    elapsed >= 8 &&
    (vortex.items.every((item) => returnSettled(item.state, item.start)) ||
      elapsed >= 16)
  ) {
    for (const item of vortex.items) {
      const p = item.start;
      item.body.root.position.set(p.x, p.y, p.z);
      item.body.root.rotation.set(p.rx, p.ry, p.rz);
      item.body.velocity.copy(item.velocity);
      item.body.spin.copy(item.spin);
    }
    vortex = null;
  }
}
function animate() {
  requestAnimationFrame(animate);
  let dt = Math.min(clock.getDelta(), 0.04);
  fluteMat.uniforms.uTime.value += dt;
  fluteMat.uniforms.uHighlight.value =
    hovered && hovered !== painting ? 0.18 : 0;
  outlineMat.uniforms.uHighlight.value = 1;
  white.color.setHex(
    hovered === painting ||
      (document.activeElement === canvas && objects[selected] === painting)
      ? 0xffffff
      : 0x999999,
  );
  if (flight) {
    updateFlight();
    return;
  }
  camera.position.z += (zoom - camera.position.z) * 0.06;
  if (vortex) {
    const t = (performance.now() - vortex.started) / 1000,
      amp =
        (reduced.matches ? 0.008 : 0.045) *
        Math.sin((Math.PI * Math.min(t, 8)) / 8);
    camera.position.x = Math.sin(t * 29) * amp;
    camera.position.y = Math.sin(t * 37) * amp;
    updateVortex();
    camera.updateMatrixWorld();
    renderer.render(scene, camera);
    return;
  }
  camera.position.x = 0;
  camera.position.y = 0;
  camera.updateMatrixWorld();
  if (universe && einstein.visible) {
    let strength = reduced.matches ? 0.15 : 1;
    if (grab?.body === einsteinBody) {
      const damping = Math.exp(-4 * dt);
      einsteinBody.velocity.multiplyScalar(damping);
      einsteinBody.spin.multiplyScalar(damping);
    }
    einstein.position.addScaledVector(einsteinBody.velocity, dt * strength);
    einstein.rotation.x += einsteinBody.spin.x * dt * strength;
    einstein.rotation.y += einsteinBody.spin.y * dt * strength;
    einstein.rotation.z += einsteinBody.spin.z * dt * strength;
    wrap(einsteinBody);
  }
  for (const o of objects) {
    if (universe) continue;
    dampImpulse(o, dt);
    let strength = reduced.matches ? 0.15 : 1;
    if (grab?.body === o) {
      const damping = Math.exp(-4 * dt);
      o.velocity.multiplyScalar(damping);
      o.spin.multiplyScalar(damping);
    }
    o.root.position.addScaledVector(o.velocity, dt * strength);
    const depth = limitDepth(o.root.position.z, o.velocity.z, o.base.z);
    o.root.position.z = depth.position;
    o.velocity.z = depth.velocity;
    if (!o.flat) {
      o.root.rotation.x += o.spin.x * dt * strength;
      o.root.rotation.y += o.spin.y * dt * strength;
    }
    o.root.rotation.z += o.spin.z * dt * strength;
    wrap(o);
  }
  if (!universe)
    for (let i = 0; i < objects.length; i++)
      for (let j = i + 1; j < objects.length; j++) {
        let a = objects[i],
          b = objects[j],
          d = a.root.position.clone().sub(b.root.position),
          len = d.length();
        if (len < 1.2 && len > 0.01) {
          d.normalize().multiplyScalar(dt * 0.12);
          if (grab?.body !== a) a.velocity.add(d);
          if (grab?.body !== b) b.velocity.sub(d);
        }
      }
  renderer.render(scene, camera);
}
animate();

// Typography follows the same weightless pointer field as the objects.
const floatingText = document.querySelectorAll(".mark,.edition,footer span");
function moveText(x, y) {
  floatingText.forEach((el, i) => {
    const r = el.getBoundingClientRect(),
      dx = x - (r.left + r.width / 2),
      dy = y - (r.top + r.height / 2),
      distance = Math.hypot(dx, dy),
      influence = Math.max(0, 1 - distance / 300);
    el.style.setProperty("--tx", `${-dx * influence * 0.08}px`);
    el.style.setProperty("--ty", `${-dy * influence * 0.08}px`);
    el.style.setProperty("--glow", `${influence * 9}px`);
  });
}
window.addEventListener("pointermove", (e) => moveText(e.clientX, e.clientY));
window.addEventListener("pointerdown", (e) => moveText(e.clientX, e.clientY));
window.addEventListener("pointerout", (e) => {
  if (!e.relatedTarget)
    floatingText.forEach((el) => {
      el.style.setProperty("--tx", "0px");
      el.style.setProperty("--ty", "0px");
      el.style.setProperty("--glow", "0px");
    });
});

// Text is a flat scene object, so it shares drag, momentum and wrapping.
function createTextBody(value, position, velocity, pixelFontSize = null) {
  const surface = document.createElement("canvas"),
    ctx = surface.getContext("2d");
  const fontSize = 64;
  ctx.font = "400 " + fontSize + "px monospace";
  const measured = ctx.measureText(value).width;
  surface.width = Math.ceil(measured + 48);
  surface.height = 112;
  ctx.font = "600 " + fontSize + "px monospace";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(value, 24, 56);
  const texture = new THREE.CanvasTexture(surface);
  texture.colorSpace = THREE.SRGBColorSpace;
  const worldPerPixel =
    (2 *
      Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) *
      camera.position.z) /
    innerHeight;
  const height =
      pixelFontSize === null
        ? 0.35
        : (surface.height / fontSize) * pixelFontSize * worldPerPixel,
    width = (height * surface.width) / surface.height;
  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const root = new THREE.Group();
  root.add(new THREE.Mesh(new THREE.PlaneGeometry(width, height), material));
  const body = addBody(
    root,
    position,
    velocity,
    new THREE.Vector3(0, 0, 0.035),
    Math.max(width, height) / 2,
  );
  body.flat = true;
  root.visible = !universe;
  return body;
}
createTextBody(
  "BLACK IS BORING",
  new THREE.Vector3(-4, -2, 0),
  new THREE.Vector3(0.09, 0.06, 0),
);
createTextBody(
  "ЧТО СО МНОЙ?",
  new THREE.Vector3(2.5, 2.3, 0),
  new THREE.Vector3(-0.06, 0.04, 0),
  12,
);
const command = document.querySelector("#command"),
  commandInput = document.querySelector("#command-input");
command.addEventListener("submit", (e) => {
  e.preventDefault();
  const value = commandInput.value.trim();
  if (!value) return;
  const normalized = value.toLowerCase();
  if (normalized === "exit") {
    window.location.assign("/");
    return;
  }
  if (normalized === "vortex") {
    commandInput.value = "";
    startVortex();
    return;
  }
  if (vortex) return;
  const output =
    normalized === "whoami"
      ? "no idea"
      : /^sudo(?:\s|$)/i.test(value)
        ? "password for sudo: "
        : value;
  const rect = commandInput.getBoundingClientRect(),
    style = getComputedStyle(commandInput),
    measure = document.createElement("canvas").getContext("2d");
  measure.font = style.font;
  const textWidth =
    measure.measureText(value).width +
    (parseFloat(style.letterSpacing) || 0) * Math.max(0, value.length - 1);
  const visibleCenter = Math.max(
    0,
    Math.min(rect.width, textWidth / 2 - commandInput.scrollLeft),
  );
  const start = world(
    {
      clientX: rect.left + parseFloat(style.paddingLeft) + visibleCenter,
      clientY: rect.top + rect.height / 2,
    },
    0,
  );
  createTextBody(
    output,
    start,
    new THREE.Vector3(0.05, 1.5, 0),
    parseFloat(style.fontSize),
  );
  commandInput.value = "";
});
