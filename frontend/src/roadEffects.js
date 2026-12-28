// What makes the road look real: surfaces, wet patches, light beams, glow and colour. All made by code, nothing to download.
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

/** A small grey picture of random grains that repeats without a seam. `layers` are [cells across, strength]. */
export function grain(layers, low, high, repeat, seed = 3) {
  const size = 256, sum = new Float32Array(size * size);
  const random = () => ((seed = (seed * 16807) % 2147483647), seed / 2147483647);
  let most = 0;
  for (const [cells, strength] of layers) {
    const dots = Float32Array.from({ length: cells * cells }, random), step = cells / size;
    most += strength;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const u = x * step, v = y * step, i = Math.floor(u), j = Math.floor(v), i2 = (i + 1) % cells, j2 = (j + 1) % cells;
      const p = (u - i) ** 2 * (3 - 2 * (u - i)), q = (v - j) ** 2 * (3 - 2 * (v - j));
      const top = dots[j * cells + i] * (1 - p) + dots[j * cells + i2] * p, below = dots[j2 * cells + i] * (1 - p) + dots[j2 * cells + i2] * p;
      sum[y * size + x] += (top * (1 - q) + below * q) * strength;
    }
  }
  const canvas = Object.assign(document.createElement("canvas"), { width: size, height: size }), c = canvas.getContext("2d");
  const image = c.createImageData(size, size);
  sum.forEach((x, i) => {
    const grey = low + (high - low) * (x / most);
    image.data.set([grey, grey, grey, 255], i * 4);
  });
  c.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(...repeat);
  texture.anisotropy = 8;
  return texture;
}

/** Light from the whole sky, so that metal and glass have something to mirror. */
export function skyLight(renderer) {
  const room = new THREE.Scene();
  const ball = (r, color, at = [0, 0, 0]) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    mesh.position.set(...at);
    room.add(mesh);
    return mesh;
  };
  ball(50, "#a9cfe8");
  ball(9, "#ffffff", [-16, 24, 20]).material.color.setScalar(9);
  ball(7, "#ffd9a0", [22, 8, 14]).material.color.multiplyScalar(4);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(49, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#6d6a55" }));
  ground.position.y = -4;
  room.add(ground);
  const maker = new THREE.PMREMGenerator(renderer), light = maker.fromScene(room, 0.03);
  maker.dispose();
  room.traverse((x) => { x.geometry?.dispose(); x.material?.dispose(); });
  return light.texture;
}

/** Wet patches on the road that mirror the scene. Drawn as a clear sheet just above the road. */
export function wetRoad(width, length) {
  const sheet = new Reflector(new THREE.PlaneGeometry(width, length), {
    textureWidth: 768, textureHeight: 432, multisample: 0, clipBias: 0.003,
    shader: {
      name: "WetRoad",
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
      vertexShader: "uniform mat4 textureMatrix; varying vec4 seen; varying vec3 at; void main(){ seen = textureMatrix * vec4(position, 1.0); vec4 w = modelMatrix * vec4(position, 1.0); at = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
      fragmentShader: `uniform sampler2D tDiffuse; varying vec4 seen; varying vec3 at;
        float dots(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float cloud(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(dots(i), dots(i + vec2(1, 0)), f.x), mix(dots(i + vec2(0, 1)), dots(i + vec2(1, 1)), f.x), f.y); }
        void main(){
          float n = cloud(at.xz * vec2(0.62, 0.34)) * 0.65 + cloud(at.xz * vec2(1.7, 1.1)) * 0.25 + cloud(at.xz * 5.0) * 0.1;
          float water = smoothstep(0.54, 0.66, n);
          vec3 eye = cameraPosition - at;
          float far = length(eye), glance = pow(1.0 - clamp(eye.y / far, 0.0, 1.0), 2.0);
          vec2 uv = seen.xy / seen.w + (cloud(at.xz * 9.0) - 0.5) * mix(0.02, 0.003, water);
          float blur = mix(0.012, 0.002, water);
          vec3 light = (texture2D(tDiffuse, uv).rgb * 2.0 + texture2D(tDiffuse, uv + vec2(0.0, blur)).rgb + texture2D(tDiffuse, uv - vec2(0.0, blur)).rgb + texture2D(tDiffuse, uv + vec2(blur, 0.0)).rgb + texture2D(tDiffuse, uv - vec2(blur, 0.0)).rgb) / 6.0;
          float edge = smoothstep(3.4, 2.7, abs(at.x));
          gl_FragColor = vec4(light * 0.92, mix(0.1, 0.72, water) * mix(0.35, 1.0, glance) * edge * smoothstep(70.0, 30.0, far));
        }`,
    },
  });
  sheet.material.transparent = true;
  sheet.material.depthWrite = false;
  sheet.rotation.x = -Math.PI / 2;
  sheet.position.set(0, 0.006, 0);
  return sheet;
}

/** The beam under a street lamp. `power` goes from 0 by day to 1 at dusk. */
export function lightBeam() {
  const geometry = new THREE.CylinderGeometry(0.16, 1.75, 4.5, 24, 1, true).translate(0, -2.25, 0);
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { power: { value: 0 } },
    vertexShader: "varying float down; varying float facing; varying float far; void main(){ down = uv.y; vec4 v = modelViewMatrix * instanceMatrix * vec4(position, 1.0); vec3 n = normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * normal); facing = abs(dot(n, normalize(-v.xyz + vec3(0.0, 0.0, 0.0001)))); far = -v.z; gl_Position = projectionMatrix * v; }",
    fragmentShader: "uniform float power; varying float down; varying float facing; varying float far; void main(){ gl_FragColor = vec4(vec3(1.0, 0.72, 0.36) * power * 0.34 * pow(clamp(down, 0.0, 1.0), 1.6) * pow(clamp(facing, 0.0, 1.0), 2.2) * smoothstep(75.0, 25.0, far) * smoothstep(0.5, 3.0, far), 1.0); }",
  });
  return { geometry, material };
}

/** Glow around bright things, then the colours of the film. Returns the last step's settings. */
export function film(renderer, scene, camera) {
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  const glow = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.55, 2.4); // only things brighter than a white wall in the sun
  const grade = new ShaderPass(new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: null }, tint: { value: new THREE.Color() }, dusk: { value: 0 } },
    vertexShader: "varying vec2 at; void main(){ at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 tint; uniform float dusk; varying vec2 at;
      void main(){
        vec3 c = texture2D(tDiffuse, at).rgb;
        float grey = dot(c, vec3(0.2126, 0.7152, 0.0722));
        c = max(vec3(0.0), mix(vec3(grey), c, 1.03));
        c *= mix(mix(vec3(0.94, 0.98, 1.08), vec3(0.88, 0.92, 1.18), dusk), tint, smoothstep(0.0, 0.5, grey)); // cool shadows, warm light
        c = mix(c, c * c * (3.0 - 2.0 * min(c, 1.0)), 0.14 * step(grey, 1.0)); // a little more contrast
        c = mix(c, 1.0 - 0.22 * exp(-(c - 0.78) / 0.22), step(0.78, c)); // bright parts fade softly to white
        vec2 d = at - 0.5;
        c *= 1.0 - dot(d, d) * mix(0.28, 0.5, dusk);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(glow);
  composer.addPass(grade);
  return {
    composer, glow, look: grade.uniforms,
    stop() { composer.passes.forEach((pass) => pass.dispose()); composer.dispose(); },
  };
}
