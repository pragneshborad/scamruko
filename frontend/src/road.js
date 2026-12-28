// The 3D road. Everything is built from simple shapes here, so there are no models to download.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { film, grain, lightBeam, skyLight, wetRoad } from "./roadEffects.js";

const INK = "#15284b", RED = "#c8161d", YELLOW = "#ffc21a", WHITE = "#ffffff";
let HEAD = "sans-serif"; // each language has its own family of letters (style.css), read again when the words change
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
const mix = (a, b, p) => a + (b - a) * p;

// Where the camera stands at each stop of the story: 0 opening, 1 fear, 2 hurry, 3 money, 4 gate, 5 milestone.
const VIEW = [
  { at: [0.2, 2.0, 8.6], to: [0.7, 2.05, 0], sky: ["#5fb4ea", "#dff1f8"], sun: 2.6, fill: 1.9, ground: "#9ccc65" },
  { at: [0.4, 2.0, -8.2], to: [-1.5, 2.25, -16], sky: ["#7f9fd6", "#ffd9a8"], sun: 2.3, fill: 1.6, ground: "#a3bd5d" },
  { at: [-0.4, 2.0, -24.2], to: [1.5, 2.25, -32], sky: ["#56549c", "#ff9d6c"], sun: 1.9, fill: 1.3, ground: "#8f9b57" },
  { at: [0.4, 2.0, -40.2], to: [-1.5, 2.25, -48], sky: ["#2b2a5e", "#e0604f"], sun: 1.6, fill: 1.15, ground: "#6d7750" },
  { at: [0, 2.3, -54.6], to: [0, 1.95, -64], sky: ["#3f8fd0", "#fff0c9"], sun: 2.7, fill: 1.8, ground: "#97c765" },
  { at: [0.6, 1.75, -75], to: [1.35, 1.45, -82], sky: ["#66b8e8", "#ffe9b8"], sun: 2.6, fill: 1.9, ground: "#9ccc65" },
].map((v) => ({ ...v, sky: v.sky.map((c) => new THREE.Color(c)), ground: new THREE.Color(v.ground) }));
// The film colours of each stop: how dark the evening is, and the tint of the light
const DUSK = [0, 0.12, 0.7, 1, 0.1, 0];
const TINT = [[1.02, 1.01, 0.98], [1.05, 1, 0.94], [1.07, 0.98, 0.97], [1.06, 0.96, 1.02], [1.04, 1.01, 0.95], [1.03, 1.01, 0.96]].map((c) => new THREE.Color(...c));
const COIN = [1.9, -15.4, -31.4, -47.4, -62.9, -90];
// How far the coin has turned at each stop, in whole turns, so its rupee mark always ends the right way up
const TURN = COIN.map((z) => 2.99 + 2 * Math.PI * Math.round(z / (2 * Math.PI * 0.56)));

function picture(w, h, draw) {
  const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.redraw = (words) => {
    const c = canvas.getContext("2d");
    c.clearRect(0, 0, w, h);
    c.textAlign = "center";
    c.textBaseline = "middle";
    draw(c, words);
    texture.needsUpdate = true;
  };
  return texture;
}

function fitText(c, text, x, y, most, size, weight = 800) {
  do c.font = `${weight} ${size}px ${HEAD}`;
  while (c.measureText(text).width > most && (size -= 4) > 12);
  c.fillText(text, x, y);
}

const matte = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...more });

/** A flat board with a printed front: a thick body, and a picture stretched over exactly the same outline. */
function board(points, depth, side, texture) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const body = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 }), matte(side));
  const front = new THREE.ShapeGeometry(shape);
  front.computeBoundingBox();
  const { min, max } = front.boundingBox, p = front.attributes.position, uv = front.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - min.x) / (max.x - min.x), (p.getY(i) - min.y) / (max.y - min.y));
  const face = new THREE.Mesh(front, new THREE.MeshStandardMaterial({ map: texture, roughness: 0.6, emissive: "#ffffff", emissiveMap: texture, emissiveIntensity: 0.24, envMapIntensity: 0 }));
  face.position.z = depth + 0.034;
  body.castShadow = true;
  const group = new THREE.Group();
  group.add(body, face);
  return group;
}

const octagon = (r) => Array.from({ length: 8 }, (_, i) => [r * Math.cos(Math.PI / 8 + (i * Math.PI) / 4), r * Math.sin(Math.PI / 8 + (i * Math.PI) / 4)]);
const pole = (height, color = "#d9dee6", r = 0.065) => {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, height, 12), matte(color, { flatShading: false, metalness: 0.2 }));
  mesh.position.y = height / 2;
  mesh.castShadow = true;
  return mesh;
};

const stopPicture = () =>
  picture(1024, 1024, (c, w) => {
    c.fillStyle = WHITE;
    c.fillRect(0, 0, 1024, 1024);
    c.fillStyle = RED;
    c.beginPath();
    for (const [x, y] of octagon(500)) c.lineTo(512 + x, 512 + y);
    c.fill();
    c.fillStyle = WHITE;
    fitText(c, w.stop, 512, 545, 760, 400);
  });

const warningPicture = (icon) =>
  picture(1024, 896, (c) => {
    c.fillStyle = RED;
    c.fillRect(0, 0, 1024, 896);
    c.fillStyle = WHITE;
    c.beginPath();
    c.moveTo(512, 165); c.lineTo(868, 800); c.lineTo(156, 800);
    c.fill();
    c.fillStyle = c.strokeStyle = INK;
    c.lineCap = c.lineJoin = "round";
    icon(c);
  });
const ICONS = [
  (c) => { c.beginPath(); c.moveTo(462, 340); c.lineTo(562, 340); c.lineTo(538, 610); c.lineTo(486, 610); c.fill(); c.beginPath(); c.arc(512, 700, 48, 0, 7); c.fill(); },
  (c) => { c.lineWidth = 38; c.beginPath(); c.arc(512, 590, 145, 0, 7); c.stroke(); c.lineWidth = 32; c.beginPath(); c.moveTo(512, 500); c.lineTo(512, 598); c.lineTo(578, 640); c.stroke(); },
  (c) => { c.lineWidth = 42; c.beginPath(); c.moveTo(405, 430); c.lineTo(620, 430); c.moveTo(405, 512); c.lineTo(620, 512); c.moveTo(405, 430); c.lineTo(470, 430); c.bezierCurveTo(600, 430, 600, 596, 470, 596); c.lineTo(415, 596); c.lineTo(570, 748); c.stroke(); },
];

const platePicture = (key) =>
  picture(1024, 300, (c, w) => {
    c.fillStyle = YELLOW;
    c.fillRect(0, 0, 1024, 300);
    c.strokeStyle = INK;
    c.lineWidth = 16;
    c.strokeRect(24, 24, 976, 252);
    c.fillStyle = INK;
    fitText(c, w[key], 512, 166, 880, 190);
  });

const phonePicture = () =>
  picture(720, 1480, (c, w) => {
    const g = c.createLinearGradient(0, 0, 0, 1480);
    g.addColorStop(0, "#26396b"); g.addColorStop(1, "#0d1730");
    c.fillStyle = g;
    c.fillRect(0, 0, 720, 1480);
    c.fillStyle = "#c9d5f0";
    c.fillStyle = "#51659b";
    c.beginPath(); c.arc(360, 520, 175, 0, 7); c.fill();
    c.fillStyle = "#c9d5f0";
    c.beginPath(); c.arc(360, 470, 66, 0, 7); c.fill();
    c.save(); c.beginPath(); c.arc(360, 520, 175, 0, 7); c.clip(); c.beginPath(); c.ellipse(360, 690, 130, 125, 0, 0, 7); c.fill(); c.restore();
    c.fillStyle = WHITE;
    fitText(c, w.caller, 360, 800, 640, 92);
    c.fillStyle = YELLOW;
    for (const [x, color, turn] of [[190, "#e5262e", 2.36], [530, "#25a55a", 0]]) {
      c.fillStyle = color;
      c.beginPath(); c.arc(x, 1230, 95, 0, 7); c.fill();
      c.save(); c.translate(x, 1230); c.rotate(turn); c.strokeStyle = WHITE; c.lineWidth = 26; c.lineCap = "round";
      c.beginPath(); c.arc(28, -28, 66, 1.75, 2.98); c.stroke(); c.lineWidth = 40;
      c.beginPath(); c.moveTo(-38, -30); c.lineTo(-30, -20); c.moveTo(20, 30); c.lineTo(30, 38); c.stroke(); c.restore();
    }
  });

const milestonePicture = () =>
  picture(700, 1000, (c, w) => {
    c.fillStyle = WHITE;
    c.fillRect(0, 0, 700, 1000);
    c.fillStyle = YELLOW;
    c.fillRect(0, 0, 700, 400);
    c.fillStyle = INK;
    fitText(c, w.lost, 350, 270, 520, 100);
    fitText(c, "1930", 350, 620, 620, 300);
    c.fillStyle = RED;
    fitText(c, w.call, 350, 840, 600, 96);
  });

export function createRoad(canvas, { still = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog("#ffffff", 22, 78);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 260);
  // Computers get everything. Phones get no mirror and no glow, which cost the most, and less grass.
  const gl = renderer.getContext(), info = gl.getExtension("WEBGL_debug_renderer_info");
  const noCard = /swiftshader|llvmpipe|software|basic render/i.test(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : "");
  let rich = innerWidth >= 900 && !noCard;
  const lawn = rich ? 9000 : 1800;
  scene.environment = skyLight(renderer);
  scene.environmentIntensity = 0.32;

  // Sky: two colours, one above and one at the horizon
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(200, 24, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { high: { value: new THREE.Color() }, low: { value: new THREE.Color() } },
      vertexShader: "varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform vec3 high; uniform vec3 low; varying float h; void main(){ gl_FragColor = vec4(mix(low, high, smoothstep(0.0, 0.42, h)), 1.0);\n#include <colorspace_fragment>\n}",
    }),
  );
  scene.add(sky);
  const fill = new THREE.HemisphereLight("#ffffff", "#b59a6a", 1.8);
  const sun = new THREE.DirectionalLight("#fff1d6", 2.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 50 });
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.04;
  scene.add(fill, sun, sun.target);

  // Land and road
  const land = new THREE.Mesh(new THREE.PlaneGeometry(240, 260), matte("#9ccc65", { flatShading: false }));
  land.rotation.x = -Math.PI / 2;
  land.position.set(0, -0.03, -70);
  const flat = (w, l, color, x, y, z) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), matte(color, { flatShading: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    return m;
  };
  land.receiveShadow = true;
  const sand = flat(9.4, 220, "#e6bf88", 0, -0.015, -80), tar = flat(6.8, 220, "#566178", 0, 0, -80);
  Object.assign(land.material, { map: grain([[4, 3], [16, 2], [64, 1]], 165, 255, [14, 15]), bumpMap: grain([[32, 1], [128, 1]], 0, 255, [60, 65]), bumpScale: 2 });
  Object.assign(sand.material, { map: grain([[8, 2], [64, 2]], 175, 255, [3, 70], 11), bumpMap: grain([[64, 1], [128, 1]], 0, 255, [4, 94], 5), bumpScale: 2.5 });
  const stones = grain([[128, 3], [32, 1]], 0, 255, [4, 130], 17);
  Object.assign(tar.material, { map: grain([[4, 3], [128, 2]], 165, 255, [2, 65], 23), bumpMap: stones, bumpScale: 2, roughnessMap: stones, roughness: 1 });
  scene.add(land, sand, tar);
  const water = rich ? wetRoad(6.8, 220) : null;
  if (water) { water.position.z = -80; scene.add(water); }
  const place = new THREE.Object3D();
  const many = (geometry, material, spots, shadow = true) => {
    const mesh = new THREE.InstancedMesh(geometry, material, spots.length);
    spots.forEach(([x, y, z, sx = 1, sy = sx, sz = sx, ry = 0], i) => {
      place.position.set(x, y, z); place.scale.set(sx, sy, sz); place.rotation.set(0, ry, 0); place.updateMatrix();
      mesh.setMatrixAt(i, place.matrix);
    });
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  const box = new THREE.BoxGeometry(1, 1, 1);
  many(box, matte("#ffffff"), Array.from({ length: 40 }, (_, i) => [0, 0.004, 12 - i * 3.6, 0.17, 0.012, 1.8]), false);
  const kerb = (odd) => Array.from({ length: 150 }, (_, i) => [i % 2 ? 3.5 : -3.5, 0.08, 14 - Math.floor(i / 2) * 1.6 - (odd ? 0.8 : 0), 0.24, 0.18, 0.8]);
  many(box, matte(YELLOW), kerb(false), false);
  many(box, matte("#22304d"), kerb(true), false);

  // Trees, village houses on the left, town buildings on the right
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647), seed / 2147483647);
  const trees = Array.from({ length: 84 }, (_, i) => { const side = i % 2 ? 1 : -1; return [side * (6 + random() * (side > 0 ? 4 : 16)), 0, 10 - (i / 84) * 122 + random() * 2, 0.75 + random() * 0.65]; })
    .filter(([x, , z]) => !(Math.abs(x) < 8 && z > -2 && z < 6));
  many(new THREE.CylinderGeometry(0.13, 0.2, 1.6, 6), matte("#80583a"), trees.map(([x, , z, s]) => [x, 0.8 * s, z, s]));
  const leaf = new THREE.IcosahedronGeometry(1, 0);
  many(leaf, matte("#3e8e4e"), trees.map(([x, , z, s]) => [x, 2.25 * s, z, 1.1 * s, 1.05 * s, 1.1 * s, z]));
  many(leaf, matte("#62ad52"), trees.map(([x, , z, s]) => [x + 0.4 * s, 2.95 * s, z + 0.2, 0.75 * s, 0.7 * s, 0.75 * s, z + 1]));
  const huts = Array.from({ length: 11 }, (_, i) => [-10.5 - random() * 6, 0, 1 - i * 9.6 - random() * 3, 0.9 + random() * 0.3, random() * 0.5 - 0.1]);
  many(box, matte("#f3e2c0"), huts.map(([x, , z, s, r]) => [x, 0.95 * s, z, 3.2 * s, 1.9 * s, 2.7 * s, r]));
  many(new THREE.ConeGeometry(1, 1, 4, 1).rotateY(Math.PI / 4), matte("#c65f38"), huts.map(([x, , z, s, r]) => [x, 2.5 * s, z, 2.8 * s, 1.3 * s, 2.45 * s, r]));
  many(box, matte("#2f6f8f"), huts.map(([x, , z, s, r]) => [x + Math.cos(r) * 1.61 * s, 0.7 * s, z - Math.sin(r) * 1.61 * s, 0.06, 1.35 * s, 0.75 * s, r]), false);
  const windows = picture(128, 128, (c) => { c.fillStyle = "#fff"; c.fillRect(0, 0, 128, 128); c.fillStyle = "#54708f"; for (const x of [18, 76]) c.fillRect(x, 30, 34, 58); });
  windows.redraw();
  const lit = picture(128, 128, (c) => { c.fillStyle = "#000"; c.fillRect(0, 0, 128, 128); c.fillStyle = "#ffb24d"; c.fillRect(18, 30, 34, 58); });
  lit.redraw();
  const plaster = grain([[8, 1], [64, 1]], 0, 255, [2, 3], 31), windowLight = [];
  ["#f4b8a0", "#a9cfe3", "#f6d98d", "#d7c6e6"].forEach((color, n) => {
    for (let i = 0; i < 4; i++) {
      const w = 3.4 + random() * 1.6, h = 5 + random() * 8, map = windows.clone();
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.repeat.set(2, Math.round(h / 1.5));
      const glow = lit.clone();
      glow.wrapS = glow.wrapT = THREE.RepeatWrapping;
      glow.repeat.set(2, map.repeat.y);
      const house = new THREE.Mesh(box, matte(color, { map, bumpMap: plaster, bumpScale: 0.4, emissive: "#ffffff", emissiveMap: glow, emissiveIntensity: 0, flatShading: false }));
      windowLight.push(house.material);
      house.scale.set(w, h, w);
      house.position.set(13.5 + random() * 9, h / 2, -2 - (i * 4 + n) * 6.6);
      house.castShadow = true;
      scene.add(house);
    }
  });
  const hills = many(new THREE.SphereGeometry(1, 9, 6), matte("#7fae93", { fog: false }), Array.from({ length: 15 }, (_, i) => [-112 + i * 16, -3, -150 - random() * 12, 17 + random() * 9, 11 + random() * 10, 10, random() * 3]), false);
  const hillGreen = new THREE.Color("#5f9c86");
  const posts = Array.from({ length: 10 }, (_, i) => [5.3, 2.7, 4 - i * 12]);
  many(new THREE.CylinderGeometry(0.07, 0.1, 5.4, 6), matte("#8c8f98"), posts);
  many(box, matte("#8c8f98"), posts.map(([x, , z]) => [x, 5, z, 1.5, 0.1, 0.1]));
  const wire = [];
  for (const dx of [-0.65, 0.65]) for (let i = 0; i < 9; i++) for (let k = 0; k < 8; k++) for (const q of [k / 8, (k + 1) / 8]) wire.push(5.3 + dx, 5.08 - Math.sin(q * Math.PI) * 0.45, 4 - (i + q) * 12);
  scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(wire, 3)), new THREE.LineBasicMaterial({ color: "#4b566b" })));
  // Grass, stones and marigolds: thousands of them, but each kind is drawn in one go
  const scatter = (count, size, near, wide) => Array.from({ length: count }, () => {
    const side = random() < 0.5 ? -1 : 1, s = size * (0.6 + random() * 0.8);
    return [side * (near + random() ** 1.8 * wide), 0, 11 - random() * 112, s, s * (0.7 + random() * 0.6), s, random() * 6];
  });
  const blades = new THREE.BufferGeometry(), corners = [], up = [];
  for (let i = 0; i < 5; i++) {
    const turn = i * 1.26, x = Math.cos(turn), z = Math.sin(turn);
    corners.push(x * 0.05 - z * 0.03, 0, z * 0.05 + x * 0.03, x * 0.05 + z * 0.03, 0, z * 0.05 - x * 0.03, x * 0.2, 0.3 + (i % 3) * 0.06, z * 0.2);
    for (let k = 0; k < 3; k++) up.push(0, 1, 0);
  }
  blades.setAttribute("position", new THREE.Float32BufferAttribute(corners, 3)).setAttribute("normal", new THREE.Float32BufferAttribute(up, 3));
  const colours = (mesh, list) => {
    const color = new THREE.Color();
    for (let i = 0; i < mesh.count; i++) mesh.setColorAt(i, color.set(list[Math.floor(random() * list.length)]));
    mesh.layers.set(1); // small things are left out of the mirror
    return mesh;
  };
  camera.layers.enable(1);
  const grass = colours(many(blades, matte("#ffffff", { side: THREE.DoubleSide, flatShading: false }), scatter(lawn, 0.62, 4.75, 13), false), ["#7fb24c", "#8fc257", "#6ea246", "#a3cb62"]);
  colours(many(new THREE.DodecahedronGeometry(0.1, 0), matte("#ffffff"), scatter(lawn / 24, 1, 3.75, 1.6), false), ["#b9a78a", "#9c9384", "#cdbb98"]);
  colours(many(new THREE.IcosahedronGeometry(0.07, 0).translate(0, 0.3, 0), matte("#ffffff"), scatter(lawn / 16, 0.9, 4.9, 7), false), ["#ffb400", "#ff8a1f", "#ffd84a", "#ffffff"]);

  // Street lamps on the left. They come on, with a beam of light, as the evening gets dark.
  const lamps = Array.from({ length: 9 }, (_, i) => [-4.5, 0, -10 - i * 12.5]);
  many(new THREE.CylinderGeometry(0.05, 0.085, 4.9, 8), matte("#3b4761", { flatShading: false, metalness: 0.6, roughness: 0.45 }), lamps.map(([x, , z]) => [x, 2.45, z]));
  many(box, matte("#3b4761", { metalness: 0.6, roughness: 0.45 }), lamps.map(([x, , z]) => [x + 0.5, 4.86, z, 1.1, 0.07, 0.09]), false);
  const bulb = new THREE.MeshStandardMaterial({ color: "#fff3d6", emissive: "#ffb45a" });
  many(box, bulb, lamps.map(([x, , z]) => [x + 0.95, 4.78, z, 0.42, 0.09, 0.2]), false);
  const beam = lightBeam();
  const beams = many(beam.geometry, beam.material, lamps.map(([x, , z]) => [x + 0.95, 4.74, z]), false);
  const kites = [["#e5262e", -5, 9, -14], ["#ffc21a", 3.4, 8.6, -20], ["#25a55a", -7, 8.5, -76], ["#e5262e", 4, 8, -90]].map(([color, x, y, z]) => {
    const kite = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), matte(color, { side: THREE.DoubleSide }));
    kite.position.set(x, y, z);
    kite.userData = { x, y };
    scene.add(kite);
    return kite;
  });

  // The big stop sign and the ringing phone of the opening
  const pictures = [];
  const keep = (texture) => (pictures.push(texture), texture);
  const stopFace = keep(stopPicture());
  const stop = new THREE.Group();
  const octa = board(octagon(1.42), 0.14, "#eef1f5", stopFace);
  octa.position.set(0, 2.75, 0.07);
  stop.add(pole(2.6), octa);
  stop.position.set(2.05, 0, 0);
  stop.rotation.y = -0.2;
  scene.add(stop);
  const phone = new THREE.Group();
  phone.scale.setScalar(0.94);
  const shell = new THREE.Mesh(new RoundedBoxGeometry(1.24, 2.5, 0.16, 5, 0.09), new THREE.MeshStandardMaterial({ color: "#101a30", roughness: 0.35, metalness: 0.3 }));
  shell.castShadow = true;
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 2.3), new THREE.MeshBasicMaterial({ map: keep(phonePicture()), toneMapped: false }));
  glass.position.z = 0.083;
  phone.add(shell, glass);
  scene.add(phone);

  // The coin that rolls towards the scammer
  const coin = new THREE.Group();
  const coinFace = picture(512, 512, (c) => {
    c.fillStyle = "#ffcf3d"; c.fillRect(0, 0, 512, 512);
    c.strokeStyle = "#b9790b"; c.lineWidth = 20; c.beginPath(); c.arc(256, 256, 205, 0, 7); c.stroke();
    c.save(); c.translate(256, 262); c.scale(0.62, 0.62); c.translate(-505, -585); c.strokeStyle = "#8a5605"; c.lineCap = "round"; ICONS[2](c); c.restore();
  });
  coinFace.redraw();
  const gold = new THREE.MeshStandardMaterial({ color: "#ffb92a", roughness: 0.28, metalness: 0.75, envMapIntensity: 3 });
  const printed = new THREE.MeshStandardMaterial({ map: coinFace, bumpMap: coinFace, bumpScale: 3, roughness: 0.32, metalness: 0.5, envMapIntensity: 3 });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.13, 40), [gold, printed, printed]);
  disc.rotation.z = Math.PI / 2;
  disc.castShadow = true;
  const roll = new THREE.Group();
  roll.add(disc);
  coin.add(roll);
  scene.add(coin);

  // The three warning signs
  ["fear", "hurry", "money"].forEach((key, i) => {
    const sign = new THREE.Group();
    const triangle = board([[-1.3, 0], [1.3, 0], [0, 2.25]], 0.1, "#eef1f5", keep(warningPicture(ICONS[i])));
    triangle.position.set(0, 2.1, 0.07);
    const plate = board([[-1.15, 0], [1.15, 0], [1.15, 0.68], [-1.15, 0.68]], 0.07, INK, keep(platePicture(key)));
    plate.position.set(0, 1.25, 0.07);
    sign.add(pole(3.4), triangle, plate);
    const side = i % 2 ? 1 : -1;
    sign.position.set(side * 2.15, 0, -16 - i * 16);
    sign.rotation.y = -side * 0.22;
    scene.add(sign);
  });

  // The gate, like the one at a railway crossing
  const gate = new THREE.Group();
  gate.position.set(0, 0, -64);
  const house = new THREE.Mesh(box, matte(WHITE));
  house.scale.set(0.6, 1.5, 0.6);
  house.position.set(-3.75, 0.75, 0);
  house.castShadow = true;
  const arm = new THREE.Group();
  arm.position.set(-3.75, 1.32, 0.2);
  for (let i = 0; i < 12; i++) {
    const bit = new THREE.Mesh(box, matte(i % 2 ? WHITE : RED));
    bit.scale.set(0.64, 0.24, 0.14);
    bit.position.x = 0.32 + i * 0.64;
    bit.castShadow = true;
    arm.add(bit);
  }
  const hanging = board(octagon(0.98), 0.1, "#eef1f5", stopFace);
  hanging.position.set(3.75, 0.62, 0.1);
  arm.add(hanging);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), new THREE.MeshStandardMaterial({ color: RED, emissive: "#ff2a2a" }));
  lamp.position.set(-3.75, 1.72, 0);
  const rest = pole(1.2, "#22304d", 0.09);
  rest.position.x = 3.85;
  gate.add(house, arm, lamp, rest);
  scene.add(gate);

  // The milestone that says 1930
  const arc = Array.from({ length: 17 }, (_, i) => [0.85 * Math.cos((i / 16) * Math.PI), 1.5 + 0.85 * Math.sin((i / 16) * Math.PI)]);
  const stone = board([[-0.85, 0], [0.85, 0], ...arc], 0.42, "#f2efe6", keep(milestonePicture()));
  stone.position.set(1.6, 0, -82);
  stone.rotation.y = -0.16;
  stone.scale.setScalar(1.15);
  scene.add(stone);

  let movie = rich ? film(renderer, scene, camera) : null;
  /** Without the film steps, the browser itself makes the colours a little richer. */
  const plain = () => { canvas.style.filter = "contrast(1.03) saturate(1.05)"; canvas.dataset.quality = "plain"; };
  if (rich) canvas.dataset.quality = "full"; else plain();
  let slow = 0, light = false, stopped = false;
  let T = 0, target = 0, wide = true, running = true, time = 0, last = 0, frame = 0;
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  const from = new THREE.Vector3(), to = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();

  function pose() {
    const i = Math.min(VIEW.length - 2, Math.floor(T)), p = T - i, u = VIEW[i], v = VIEW[i + 1];
    from.lerpVectors(a.fromArray(u.at), b.fromArray(v.at), p);
    to.lerpVectors(a.fromArray(u.to), b.fromArray(v.to), smooth(p));
    // A tall phone screen sees less from side to side, so it stands further back
    const back = wide ? 0 : clamp(1.35 - camera.aspect, 0, 1) * 7;
    from.z += back + (wide ? 0 : 4.4 * (1 - clamp(T)));
    if (!wide) { from.x += 0.35 * (1 - clamp(T)); to.x += 0.3 * (1 - clamp(T)); }
    camera.position.set(from.x + pointer.sx * 0.35, from.y + pointer.sy * 0.18, from.z);
    camera.lookAt(to);
    sky.position.copy(camera.position);
    sky.material.uniforms.high.value.lerpColors(u.sky[0], v.sky[0], p);
    scene.fog.color.copy(sky.material.uniforms.low.value.lerpColors(u.sky[1], v.sky[1], p));
    land.material.color.lerpColors(u.ground, v.ground, p);
    hills.material.color.copy(scene.fog.color).lerp(hillGreen, 0.42);
    hills.position.z = from.z;
    sun.intensity = mix(u.sun, v.sun, p);
    fill.intensity = mix(u.fill, v.fill, p);
    sun.position.set(to.x - 7, 13, to.z + 9);
    sun.target.position.set(to.x, 0, to.z);
    const dusk = mix(DUSK[i], DUSK[i + 1], p);
    grass.material.color.setScalar(mix(1, 0.62, dusk));
    scene.environmentIntensity = mix(0.32, 0.2, dusk);
    bulb.emissiveIntensity = dusk * 7;
    beam.material.uniforms.power.value = dusk;
    beams.visible = dusk > 0.02;
    windowLight.forEach((x) => (x.emissiveIntensity = dusk * 1.5));
    if (movie) { movie.look.dusk.value = dusk; movie.look.tint.value.lerpColors(TINT[i], TINT[i + 1], p); }

    const z = mix(COIN[i], COIN[i + 1], p);
    coin.position.set(i === 0 ? mix(0.55, 0, p) : 0, 0.57, z);
    coin.rotation.y = -0.95;
    roll.rotation.x = mix(TURN[i], TURN[i + 1], p);
    const ring = still ? 0 : Math.max(0, Math.sin(time * 1.9)) * Math.sin(time * 42) * 0.045;
    phone.visible = T < 0.75;
    phone.position.set(-0.55, 2.2 + (still ? 0 : Math.sin(time * 1.3) * 0.06) + T * 2.6, 1.2);
    phone.rotation.set(-0.04, 0.36, 0.1 + ring);
    stop.rotation.z = still ? 0 : Math.sin(time * 1.1) * 0.012;
    const shut = smooth((T - 3.45) / 0.45);
    arm.rotation.z = (1 - shut) * 1.3 + (shut > 0.98 && !still ? Math.sin(time * 1.6) * 0.004 : 0);
    lamp.material.emissiveIntensity = still ? 1.5 : 0.6 + 1.6 * (Math.sin(time * 7) > 0);
    kites.forEach((kite, k) => {
      kite.position.x = kite.userData.x + Math.sin(time * 0.5 + k * 2) * 0.7;
      kite.position.y = kite.userData.y + Math.sin(time * 0.8 + k) * 0.35;
      kite.rotation.set(0.35, 0.25, Math.PI / 4 + Math.sin(time + k) * 0.12);
    });
  }

  function draw() { pose(); movie ? movie.composer.render() : renderer.render(scene, camera); }
  function dropFilm() {
    rich = false;
    movie.stop();
    movie = null;
    scene.remove(water);
    water.dispose();
    water.geometry.dispose();
    plain();
  }
  function loop(now) {
    frame = requestAnimationFrame(loop);
    // A device that cannot keep up gets a simpler picture: first no mirror and glow, then fewer dots and no shadows
    if (!light && last) {
      const gap = now - last, most = rich ? 26 : 34;
      slow = gap > most ? slow + Math.min(8, gap / most) : Math.max(0, slow - 0.5); // very slow pictures count for more
      if (slow > 40 && rich) { slow = 0; dropFilm(); }
      else if (slow > 50) { light = true; canvas.dataset.quality = "light"; renderer.setPixelRatio(1); renderer.setSize(canvas.clientWidth, canvas.clientHeight, false); sun.castShadow = false; }
    }
    const passed = last ? (now - last) / 1000 : 0;
    T += (target - T) * (1 - Math.exp(-7 * passed)); // by the clock, so a slow phone arrives just as soon
    time += Math.min(0.05, passed);
    last = now;
    pointer.sx += (pointer.x - pointer.sx) * 0.05;
    pointer.sy += (pointer.y - pointer.sy) * 0.05;
    draw();
  }
  const api = {
    /** Moves the camera towards a stop of the story, or puts it there at once. */
    go(value, atOnce = still) {
      target = clamp(value, 0, VIEW.length - 1);
      if (atOnce) T = target;
      if (still) draw();
    },
    point(x, y) { pointer.x = x; pointer.y = y; },
    async words(w) {
      HEAD = getComputedStyle(document.documentElement).getPropertyValue("--head");
      const text = Object.values(w).join("");
      await Promise.all([600, 800].map((weight) => document.fonts.load(`${weight} 40px ${HEAD}`, text))).catch(() => {});
      if (stopped) return;
      pictures.forEach((x) => x.redraw(w));
      draw();
    },
    stop() {
      stopped = true;
      cancelAnimationFrame(frame);
      movie?.stop();
      renderer.dispose();
      renderer.forceContextLoss();
    },
    resize(w, h) {
      wide = w >= 900;
      renderer.setPixelRatio(light ? 1 : Math.min(devicePixelRatio, wide ? 1.75 : 1.5));
      renderer.setSize(w, h, false);
      if (movie) { movie.composer.setPixelRatio(renderer.getPixelRatio()); movie.composer.setSize(w, h); }
      camera.aspect = w / h;
      // The words stand on the left (or below, on a phone), so the scene is moved to the free side
      if (wide) camera.setViewOffset(w, h, -w * 0.21, h * 0.02, w, h);
      else camera.setViewOffset(w, h, 0, h * 0.27, w, h);
      camera.updateProjectionMatrix();
      draw();
    },
    run(on) {
      if (still || on === running) return;
      running = on;
      cancelAnimationFrame(frame);
      if (on) { last = performance.now(); frame = requestAnimationFrame(loop); }
    },
  };
  if (!still) frame = requestAnimationFrame(loop);
  return api;
}
