import * as THREE from 'three';

/**
 * Night Ulaanbaatar for the landing page: a street canyon of lit towers, snow, traffic and the
 * mountains behind. Scrolling swings the camera down the avenue on a web line; the hero web
 * in front of the camera is a small verlet cloth that ripples under the pointer; clicks shoot webs.
 */

export interface SceneOptions { mobile: boolean; calm: boolean }
export interface FrameInfo { altitude: number; speed: number; progress: number }

const AVENUE = 22;            // half width of the street the camera flies down
const Z_START = 36, Z_END = -560, SWINGS = 6;
const CITY_FAR = -900;
const FOG = new THREE.Color(0.1, 0.045, 0.115);

function rng(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const FOG_GLSL = `
uniform vec3 uFog; uniform float uFogNear; uniform float uFogFar;
vec3 applyFog(vec3 c, float depth) { return mix(c, uFog, smoothstep(uFogNear, uFogFar, depth)); }`;

/* ------------------------------------------------------------------ web */

class SpiderWeb {
  readonly group = new THREE.Group();
  private pos: Float32Array; private old: Float32Array; private rest: Float32Array; private pinned: Uint8Array;
  private links: Uint16Array; private len: Float32Array;
  private lineGeo = new THREE.BufferGeometry();
  private dew: THREE.Points;
  private dewIdx: number[] = [];
  readonly center: THREE.Vector3;

  constructor(center: THREE.Vector3, radius: number, spokes: number, rings: number) {
    this.center = center.clone();
    const n = 1 + spokes * rings;
    this.pos = new Float32Array(n * 3); this.old = new Float32Array(n * 3); this.rest = new Float32Array(n * 3); this.pinned = new Uint8Array(n);
    const r = rng(11);
    const set = (i: number, x: number, y: number, z: number) => { this.rest.set([x, y, z], i * 3); };
    set(0, center.x, center.y, center.z);
    const angles: number[] = [];
    for (let s = 0; s < spokes; s++) angles.push((s / spokes) * Math.PI * 2 + (r() - 0.5) * 0.18);
    const idx = (ring: number, s: number) => 1 + ring * spokes + s;
    for (let ring = 0; ring < rings; ring++) {
      for (let s = 0; s < spokes; s++) {
        // radius grows a little per spoke so consecutive rings read as one spiral
        const k = (ring + s / spokes) / rings;
        const rr = radius * (0.12 + 0.88 * Math.pow(k, 0.92)) * (ring === rings - 1 ? 1 : 0.97 + r() * 0.06);
        const a = angles[s];
        set(idx(ring, s), center.x + Math.cos(a) * rr, center.y + Math.sin(a) * rr * 0.96, center.z);
        if (ring === rings - 1) this.pinned[idx(ring, s)] = 1;
      }
    }
    this.pos.set(this.rest); this.old.set(this.rest);

    const links: number[] = [];
    for (let s = 0; s < spokes; s++) {
      links.push(0, idx(0, s));
      for (let ring = 1; ring < rings; ring++) links.push(idx(ring - 1, s), idx(ring, s));
    }
    // the capture spiral skips the innermost ring (the hub) like a real orb web
    for (let ring = 1; ring < rings; ring++) {
      for (let s = 0; s < spokes; s++) {
        const next = s + 1 < spokes ? idx(ring, s + 1) : ring + 1 < rings ? idx(ring + 1, 0) : idx(ring, 0);
        links.push(idx(ring, s), next);
      }
    }
    this.links = new Uint16Array(links);
    this.len = new Float32Array(links.length / 2);
    for (let i = 0; i < this.len.length; i++) {
      const a = this.links[i * 2] * 3, b = this.links[i * 2 + 1] * 3;
      this.len[i] = Math.hypot(this.rest[a] - this.rest[b], this.rest[a + 1] - this.rest[b + 1], this.rest[a + 2] - this.rest[b + 2]);
    }

    // anchor threads: outer ring extended until they meet a wall, the street or the sky
    const anchors: number[] = [];
    for (let s = 0; s < spokes; s += 1) {
      const i = idx(rings - 1, s) * 3, x = this.rest[i], y = this.rest[i + 1], z = this.rest[i + 2];
      const dx = x - center.x, dy = y - center.y, l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l;
      let t = 200;
      if (ux > 0.01) t = Math.min(t, (AVENUE - x) / ux);
      if (ux < -0.01) t = Math.min(t, (-AVENUE - x) / ux);
      if (uy < -0.01) t = Math.min(t, (0.2 - y) / uy);
      if (uy > 0.01) t = Math.min(t, (center.y + radius * 2.4 - y) / uy);
      if (s % 2 === 1 && Math.abs(uy) < 0.9) continue;
      anchors.push(x, y, z, x + ux * t, y + uy * t, z - 1.5);
    }
    const anchorGeo = new THREE.BufferGeometry();
    anchorGeo.setAttribute('position', new THREE.Float32BufferAttribute(anchors, 3));
    const silk = new THREE.LineBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false });
    this.group.add(new THREE.LineSegments(anchorGeo, silk.clone()));

    this.lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.links.length * 3), 3));
    const lines = new THREE.LineSegments(this.lineGeo, silk);
    lines.frustumCulled = false;
    this.group.add(lines);

    // dew drops sit on some spiral crossings and catch the light
    for (let i = 1; i < n; i++) if (r() < 0.22) this.dewIdx.push(i);
    const dg = new THREE.BufferGeometry();
    dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.dewIdx.length * 3), 3));
    dg.setAttribute('aSeed', new THREE.BufferAttribute(new Float32Array(this.dewIdx.map(() => r())), 1));
    this.dew = new THREE.Points(dg, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uDpr: { value: 1 } },
      vertexShader: `attribute float aSeed; uniform float uTime; uniform float uDpr; varying float vA;
        void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); vA = 0.55 + 0.45*sin(uTime*2.2 + aSeed*40.);
        gl_PointSize = (2.0 + aSeed*2.5) * uDpr * (40.0 / -mv.z); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord-0.5); float a = smoothstep(0.5,0.0,d); gl_FragColor = vec4(vec3(0.85,0.92,1.0), a*vA); }`,
    }));
    this.dew.frustumCulled = false;
    this.group.add(this.dew);
    this.writeLines();
  }

  /** Push the silk near a point on the web plane (pointer or click). */
  poke(x: number, y: number, strength: number, reach = 5) {
    for (let i = 1; i < this.pinned.length; i++) {
      if (this.pinned[i]) continue;
      const d = Math.hypot(this.pos[i * 3] - x, this.pos[i * 3 + 1] - y);
      if (d < reach) this.pos[i * 3 + 2] -= (1 - d / reach) ** 2 * strength;
    }
  }

  step(time: number, calm: boolean) {
    const p = this.pos, o = this.old, r = this.rest, n = this.pinned.length;
    const sway = calm ? 0 : Math.sin(time * 0.6) * 0.004;
    for (let i = 0; i < n; i++) {
      if (this.pinned[i]) continue;
      const j = i * 3;
      for (let k = 0; k < 3; k++) {
        const v = (p[j + k] - o[j + k]) * 0.95;
        o[j + k] = p[j + k];
        p[j + k] += v + (r[j + k] - p[j + k]) * 0.018;
      }
      p[j + 2] += sway * (1 + Math.sin(i));
      p[j + 1] -= 0.0012;
    }
    for (let it = 0; it < 3; it++) {
      for (let c = 0; c < this.len.length; c++) {
        const a = this.links[c * 2], b = this.links[c * 2 + 1], ai = a * 3, bi = b * 3;
        const dx = p[bi] - p[ai], dy = p[bi + 1] - p[ai + 1], dz = p[bi + 2] - p[ai + 2];
        const d = Math.hypot(dx, dy, dz) || 1e-6, diff = ((d - this.len[c]) / d) * 0.5;
        const wa = this.pinned[a] ? 0 : 1, wb = this.pinned[b] ? 0 : 1;
        if (!wa && !wb) continue;
        const sa = diff * (wb ? 1 : 2), sb = diff * (wa ? 1 : 2);
        if (wa) { p[ai] += dx * sa; p[ai + 1] += dy * sa; p[ai + 2] += dz * sa; }
        if (wb) { p[bi] -= dx * sb; p[bi + 1] -= dy * sb; p[bi + 2] -= dz * sb; }
      }
    }
    this.writeLines();
    const dm = this.dew.material as THREE.ShaderMaterial;
    dm.uniforms.uTime.value = time;
  }

  setDpr(dpr: number) { (this.dew.material as THREE.ShaderMaterial).uniforms.uDpr.value = dpr; }

  private writeLines() {
    const out = this.lineGeo.attributes.position as THREE.BufferAttribute, arr = out.array as Float32Array;
    for (let i = 0; i < this.links.length; i++) { const s = this.links[i] * 3; arr[i * 3] = this.pos[s]; arr[i * 3 + 1] = this.pos[s + 1]; arr[i * 3 + 2] = this.pos[s + 2]; }
    out.needsUpdate = true;
    const dp = this.dew.geometry.attributes.position as THREE.BufferAttribute, da = dp.array as Float32Array;
    this.dewIdx.forEach((v, i) => { da[i * 3] = this.pos[v * 3]; da[i * 3 + 1] = this.pos[v * 3 + 1]; da[i * 3 + 2] = this.pos[v * 3 + 2] + 0.05; });
    dp.needsUpdate = true;
  }

  dispose() { this.group.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material | undefined)?.dispose(); }); }
}

/* ---------------------------------------------------------------- shots */

interface Shot { line: THREE.Line; splat: THREE.LineSegments; from: THREE.Vector3; to: THREE.Vector3; born: number; sag: number }

function splatGeometry(): THREE.BufferGeometry {
  const v: number[] = [], spokes = 9;
  for (let i = 0; i < spokes; i++) { const a = (i / spokes) * Math.PI * 2 + (i % 2) * 0.12, l = 1 + (i % 3) * 0.18; v.push(0, 0, 0, Math.cos(a) * l, Math.sin(a) * l, 0); }
  for (const rr of [0.38, 0.7]) for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2, b = ((i + 1) / spokes) * Math.PI * 2, k = rr * (0.92 + (i % 2) * 0.12);
    v.push(Math.cos(a) * k, Math.sin(a) * k, 0, Math.cos(b) * rr, Math.sin(b) * rr, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  return g;
}

/* ---------------------------------------------------------------- scene */

export class CityScene {
  static supported(): boolean {
    try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
  }

  onFrame?: (f: FrameInfo) => void;

  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private raf = 0;
  private time = 0;
  private progress = 0;
  private target = 0;
  private city!: THREE.InstancedMesh;
  private web: SpiderWeb;
  private swing: THREE.Line;
  private shots: Shot[] = [];
  private splatGeo = splatGeometry();
  private shared: Record<string, THREE.IUniform> = {
    uTime: { value: 0 }, uFog: { value: FOG }, uFogNear: { value: 60 }, uFogFar: { value: 520 }, uDpr: { value: 1 }, uCam: { value: new THREE.Vector3() },
  };
  private ray = new THREE.Raycaster();
  private ndc = new THREE.Vector2(-9, -9);
  private lastNdc = new THREE.Vector2(-9, -9);
  private hand = 1;
  private lastPos = new THREE.Vector3();
  private disposed = false;

  constructor(private host: HTMLElement, private opts: SceneOptions) {
    this.renderer = new THREE.WebGLRenderer({ antialias: !opts.mobile, powerPreference: 'high-performance' });
    this.renderer.setClearColor(0x04050c);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(this.renderer.domElement);
    this.camera = new THREE.PerspectiveCamera(opts.mobile ? 62 : 50, 1, 0.3, 3200);

    this.buildSky();
    this.buildCity();
    this.buildGround();
    this.buildLights();
    this.buildSnow();

    this.web = new SpiderWeb(new THREE.Vector3(opts.mobile ? 0 : 4, 33, 0), opts.mobile ? 13 : 15.5, 18, 15);
    this.scene.add(this.web.group);

    const swingGeo = new THREE.BufferGeometry();
    swingGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    this.swing = new THREE.Line(swingGeo, new THREE.LineBasicMaterial({ color: 0xf4f7ff, transparent: true, opacity: 0, depthWrite: false }));
    this.swing.frustumCulled = false;
    this.scene.add(this.swing);

    this.resize();
    this.placeCamera();
    this.lastPos.copy(this.camera.position);
    window.addEventListener('resize', this.resize);
    this.raf = requestAnimationFrame(this.tick);
  }

  /* ---------- public API ---------- */
  setProgress(p: number) { this.target = Math.min(1, Math.max(0, p)); }

  pointer(clientX: number, clientY: number) {
    this.ndc.set((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
  }

  /** Shoot a web line from the camera's "wrist" to whatever is under the cursor. */
  shoot(clientX: number, clientY: number) {
    const ndc = new THREE.Vector2((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
    this.ray.setFromCamera(ndc, this.camera);
    const hit = this.hitWeb(this.ray) ?? this.ray.intersectObject(this.city, false)[0];
    const to = hit ? hit.point.clone() : this.ray.ray.at(260, new THREE.Vector3());
    const normal = hit?.face ? hit.face.normal.clone() : this.ray.ray.direction.clone().negate();
    if (hit && hit.object === this.city) normal.normalize();
    this.hand = -this.hand;
    const from = this.camera.localToWorld(new THREE.Vector3(this.hand * (this.opts.mobile ? 0.7 : 1.3), -1.1, -2.4));
    const pts = new Float32Array(18 * 3);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false }));
    line.frustumCulled = false;
    const splat = new THREE.LineSegments(this.splatGeo, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false }));
    splat.position.copy(to).addScaledVector(normal, 0.08);
    splat.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
    splat.scale.setScalar(0.001);
    const dist = from.distanceTo(to);
    splat.userData.size = Math.min(6, Math.max(1.2, dist * 0.035));
    this.scene.add(line, splat);
    this.shots.push({ line, splat, from, to, born: this.time, sag: dist * 0.05 });
    if (this.shots.length > 14) this.killShot(this.shots.shift()!);
    if (hit && !hit.face) this.web.poke(to.x, to.y, 2.4, 6);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.resize);
    this.shots.forEach(s => this.killShot(s));
    this.web.dispose();
    this.scene.traverse(o => { const m = o as THREE.Mesh; m.geometry?.dispose(); const mat = m.material as THREE.Material | THREE.Material[] | undefined; if (Array.isArray(mat)) mat.forEach(x => x.dispose()); else mat?.dispose(); });
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  /* ---------- world ---------- */
  private buildSky() {
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1800, 32, 16), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `varying vec3 vDir; void main(){ float y = normalize(vDir).y;
        vec3 hor = vec3(0.42,0.09,0.17), mid = vec3(0.07,0.06,0.18), top = vec3(0.012,0.016,0.05);
        vec3 c = mix(hor, mid, smoothstep(-0.03, 0.16, y)); c = mix(c, top, smoothstep(0.16, 0.75, y));
        gl_FragColor = vec4(c, 1.); }`,
    }));
    sky.renderOrder = -10;
    this.scene.add(sky);

    // stars
    const r = rng(3), n = this.opts.mobile ? 700 : 1400, p = new Float32Array(n * 3), s = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const th = r() * Math.PI * 2, ph = Math.acos(0.15 + r() * 0.85), R = 1600;
      p.set([Math.sin(ph) * Math.cos(th) * R, Math.cos(ph) * R, Math.sin(ph) * Math.sin(th) * R], i * 3); s[i] = r();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(s, 1));
    const stars = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.shared,
      vertexShader: `attribute float aSeed; uniform float uTime; uniform float uDpr; varying float vA;
        void main(){ vA = (0.35 + 0.65*aSeed) * (0.6 + 0.4*sin(uTime*(0.6+aSeed*2.) + aSeed*90.)); gl_PointSize = (0.8 + aSeed*1.8) * uDpr;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord-0.5); gl_FragColor = vec4(vec3(0.9,0.93,1.), vA*smoothstep(0.5,0.1,d)); }`,
    }));
    stars.renderOrder = -9;
    this.scene.add(stars);

    // moon
    const moon = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
      fragmentShader: `varying vec2 vUv;
        float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        void main(){ vec2 p = vUv - 0.5; float d = length(p);
          float disc = smoothstep(0.112, 0.105, d);
          float tex = 0.82 + 0.18 * n(p*38.) - 0.12 * smoothstep(0.4, 0.7, n(p*9. + 3.));
          vec3 c = vec3(1.0, 0.95, 0.86) * disc * tex;
          float glow = exp(-d*9.) * 0.38 + exp(-d*24.) * 0.25;
          c += vec3(1.0, 0.55, 0.6) * glow * (1. - disc);
          gl_FragColor = vec4(c, max(disc, glow)); }`,
    }));
    moon.position.set(-330, 300, -1300);
    moon.lookAt(0, 30, 0);
    moon.renderOrder = -8;
    this.scene.add(moon);

    // the mountain ridge around the valley, two layers
    for (const [z, h, col, seed] of [[-1250, 150, 0x0c0b1e, 5], [-1080, 95, 0x110d22, 9]] as const) {
      const rr = rng(seed), pts: THREE.Vector2[] = [new THREE.Vector2(-2200, -20)];
      let y = h * 0.5;
      for (let x = -2200; x <= 2200; x += 40) {
        y += (rr() - 0.5) * h * 0.28; y = Math.max(h * 0.2, Math.min(h, y));
        pts.push(new THREE.Vector2(x, y + Math.sin(x * 0.004 + seed) * h * 0.25));
      }
      pts.push(new THREE.Vector2(2200, -20));
      const m = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts)), new THREE.MeshBasicMaterial({ color: col, fog: false }));
      m.position.z = z; m.renderOrder = -7;
      this.scene.add(m);
    }
  }

  private buildCity() {
    const r = rng(42), boxes: { x: number; z: number; w: number; d: number; h: number }[] = [];
    const cols = this.opts.mobile ? 3 : 5;
    for (let z = 80; z > CITY_FAR; z -= 28) {
      for (const side of [-1, 1]) {
        let x = AVENUE + 1;
        for (let c = 0; c < cols; c++) {
          const w = 9 + r() * 10, d = 12 + r() * 12;
          const near = c === 0;
          // the two towers that hold the hero web are always tall
          const hero = near && z <= 24 && z > -10;
          let h = near ? 26 + r() * 62 : 14 + r() * 52;
          if (r() < 0.08) h = 95 + r() * 60;
          if (hero) h = 70 + r() * 30;
          boxes.push({ x: side * (x + w / 2), z: z - d / 2 - r() * 4, w, d, h });
          if (near && r() < 0.5) boxes.push({ x: side * (x + w / 2 + (r() - 0.5) * 3), z: z - d - 3 - r() * 4, w: w * 0.8, d: 6 + r() * 4, h: h * (0.5 + r() * 0.5) });
          x += w + 5 + r() * 5;
        }
      }
    }
    const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
    const mat = new THREE.ShaderMaterial({
      uniforms: this.shared,
      vertexShader: `attribute float aSeed; varying vec3 vW; varying vec3 vN; varying float vSeed; varying float vDepth; varying float vH;
        void main(){ vec4 wp = modelMatrix * instanceMatrix * vec4(position,1.); vW = wp.xyz; vN = normalize(mat3(instanceMatrix) * normal);
          vSeed = aSeed; vH = instanceMatrix[1][1]; vec4 mv = viewMatrix * wp; vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `uniform float uTime; varying vec3 vW; varying vec3 vN; varying float vSeed; varying float vDepth; varying float vH;
        ${FOG_GLSL}
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        void main(){
          vec3 col = vec3(0.034,0.034,0.07);
          if (vN.y > 0.5) { col = vec3(0.04,0.035,0.08); }
          else {
            vec2 uv = abs(vN.x) > 0.5 ? vec2(vW.z, vW.y) : vec2(vW.x, vW.y);
            vec2 g = uv / vec2(1.45, 2.3); vec2 id = floor(g); vec2 f = fract(g); vec2 fw = fwidth(g);
            float wx = smoothstep(0.17 - fw.x, 0.17 + fw.x, f.x) * (1. - smoothstep(0.83 - fw.x, 0.83 + fw.x, f.x));
            float wy = smoothstep(0.22 - fw.y, 0.22 + fw.y, f.y) * (1. - smoothstep(0.82 - fw.y, 0.82 + fw.y, f.y));
            float win = wx * wy;
            float h = hash(id + vSeed * 17.31), h2 = hash(id.yx * 1.7 + vSeed * 3.1);
            // some buildings are mostly dark offices, some are busy apartments
            float busy = 0.55 + 0.3 * fract(vSeed * 7.13);
            float lit = step(busy + 0.1, h) * step(1.2, vW.y) * step(vW.y, vH - 1.2);
            vec3 wc = h2 < 0.6 ? vec3(1.0,0.68,0.38) : (h2 < 0.95 ? vec3(0.5,0.66,1.0) : vec3(1.0,0.22,0.3));
            float flick = h > 0.985 ? 0.35 + 0.65*step(0.5, fract(uTime*0.45 + h*13.)) : 1.;
            float curtain = mix(0.55, 1.0, smoothstep(0.2, 0.9, hash(id * 3.7 + 1.3)));
            vec3 lightCol = wc * (0.32 + 0.48*h2) * flick * curtain * mix(0.8, 1.08, f.y);
            // dark glass still catches a little of the red sky
            vec3 glass = vec3(0.03,0.035,0.075) + vec3(0.07,0.02,0.05) * smoothstep(0., 90., vW.y) * (0.4 + 0.6*h2);
            float slab = 1. - smoothstep(0.0, 0.06 + fw.y, f.y) * (1. - smoothstep(0.94 - fw.y, 1.0, f.y));
            vec3 facade = mix(glass, lightCol, lit);
            float far = clamp(max(fw.x, fw.y) * 1.8, 0., 1.);
            col = mix(mix(col, facade, win), mix(col, vec3(0.13,0.09,0.09), 0.5), far);
            col *= 1. - slab * 0.25 * (1. - far);
            col *= mix(0.5, 1., smoothstep(0., 26., vW.y));
            // street level shop glow
            col += vec3(0.9,0.25,0.3) * 0.16 * smoothstep(4.5, 0., vW.y) * step(0.5, hash(vec2(vSeed, floor(uv.x/6.))));
          }
          // a faint rim from the red sky on the tops of tall towers
          col += vec3(0.25,0.05,0.1) * smoothstep(vH - 14., vH, vW.y) * 0.35;
          gl_FragColor = vec4(applyFog(col, vDepth), 1.);
        }`,
    });
    (mat.extensions as { derivatives?: boolean }).derivatives = true;
    const mesh = new THREE.InstancedMesh(geo, mat, boxes.length);
    const m4 = new THREE.Matrix4(), seeds = new Float32Array(boxes.length);
    boxes.forEach((b, i) => { m4.makeScale(b.w, b.h, b.d).setPosition(b.x, 0, b.z); mesh.setMatrixAt(i, m4); seeds[i] = r(); });
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seeds, 1));
    mesh.computeBoundingSphere();
    this.city = mesh;
    this.scene.add(mesh);

    // red aviation lights on the tall towers
    const tops: number[] = [], seedsT: number[] = [];
    boxes.forEach(b => { if (b.h > 80) { tops.push(b.x, b.h + 1.5, b.z); seedsT.push(r()); } });
    const tg = new THREE.BufferGeometry();
    tg.setAttribute('position', new THREE.Float32BufferAttribute(tops, 3)); tg.setAttribute('aSeed', new THREE.Float32BufferAttribute(seedsT, 1));
    this.scene.add(new THREE.Points(tg, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.shared,
      vertexShader: `attribute float aSeed; uniform float uTime; uniform float uDpr; varying float vA; varying float vD;
        void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); vD = -mv.z; vA = smoothstep(0.55, 1., sin(uTime*2.6 + aSeed*20.));
          gl_PointSize = clamp(900. / vD, 2., 22.) * uDpr; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vA; varying float vD; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(1.,0.15,0.2, vA * exp(-d*d*28.) * smoothstep(900., 200., vD)); }`,
    })));
  }

  private buildGround() {
    const g = new THREE.PlaneGeometry(1400, 1300, 1, 1); g.rotateX(-Math.PI / 2); g.translate(0, 0, -400);
    this.scene.add(new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: this.shared,
      vertexShader: `varying vec3 vW; varying float vDepth; void main(){ vec4 wp = modelMatrix * vec4(position,1.); vW = wp.xyz; vec4 mv = viewMatrix * wp; vDepth = -mv.z; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec3 vW; varying float vDepth; ${FOG_GLSL}
        void main(){
          float ax = abs(vW.x);
          vec3 c = ax < ${AVENUE.toFixed(1)} ? vec3(0.03,0.03,0.05) : vec3(0.05,0.045,0.075);
          // lane markings
          float dash = step(0.5, fract(vW.z / 9.));
          c += vec3(0.5,0.42,0.2) * 0.35 * smoothstep(0.18, 0.05, abs(vW.x)) * dash;
          c += vec3(0.4) * 0.12 * smoothstep(0.12, 0.03, abs(ax - 9.)) * dash;
          c += vec3(0.5) * 0.08 * smoothstep(0.25, 0.05, abs(ax - ${(AVENUE - 1).toFixed(1)}));
          // warm pools under the street lamps
          float dz = mod(vW.z, 16.) - 8.;
          float pool = exp(-(pow(ax - ${(AVENUE - 2.5).toFixed(1)}, 2.) + dz*dz) / 24.);
          c += vec3(1.,0.62,0.32) * pool * 0.32;
          // wet street: a soft red/blue sheen from the traffic
          c += vec3(0.6,0.05,0.1) * 0.05 * smoothstep(9., 2., abs(vW.x - 4.));
          c += vec3(0.4,0.5,1.) * 0.04 * smoothstep(9., 2., abs(vW.x + 4.));
          gl_FragColor = vec4(applyFog(c, vDepth), 1.);
        }`,
    })));
  }

  private buildLights() {
    // street lamps
    const lamps: number[] = [];
    for (let z = 72; z > CITY_FAR; z -= 16) for (const s of [-1, 1]) lamps.push(s * (AVENUE - 2.5), 8, z - 8);
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lamps, 3));
    this.scene.add(new THREE.Points(lg, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.shared,
      vertexShader: `uniform float uDpr; varying float vD; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); vD = -mv.z; gl_PointSize = clamp(1400. / vD, 2., 70.) * uDpr; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vD; void main(){ float d = length(gl_PointCoord-.5); float a = exp(-d*d*30.) + exp(-d*d*200.)*0.8; gl_FragColor = vec4(vec3(1.,0.72,0.42), a * smoothstep(700., 120., vD)); }`,
    })));

    // traffic: white headlights coming, red tail lights going
    const r = rng(8), n = this.opts.mobile ? 120 : 260, p = new Float32Array(n * 3), dir = new Float32Array(n), seed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const out = i % 2 === 0, lane = out ? (r() < 0.5 ? 3.5 : 7.5) : (r() < 0.5 ? -3.5 : -7.5);
      p.set([lane, 0.7, r()], i * 3); dir[i] = out ? -1 : 1; seed[i] = 0.6 + r() * 0.8;
    }
    const tg = new THREE.BufferGeometry();
    tg.setAttribute('position', new THREE.BufferAttribute(p, 3)); tg.setAttribute('aDir', new THREE.BufferAttribute(dir, 1)); tg.setAttribute('aSpeed', new THREE.BufferAttribute(seed, 1));
    const traffic = new THREE.Points(tg, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.shared,
      vertexShader: `attribute float aDir; attribute float aSpeed; uniform float uTime; uniform float uDpr; varying float vD; varying float vOut;
        void main(){ float L = ${(80 - CITY_FAR).toFixed(1)}; float z = 80. - mod(position.z * L + aDir * -uTime * 14. * aSpeed, L);
          vec4 mv = viewMatrix * vec4(position.x, position.y, z, 1.); vD = -mv.z; vOut = step(aDir, 0.);
          gl_PointSize = clamp(520. / vD, 1.5, 26.) * uDpr; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vD; varying float vOut; void main(){ vec2 q = gl_PointCoord - .5; q.x *= 0.6; float d = length(q);
        vec3 c = mix(vec3(0.85,0.9,1.), vec3(1.,0.12,0.18), vOut); gl_FragColor = vec4(c, exp(-d*d*40.) * smoothstep(800., 60., vD)); }`,
    }));
    traffic.frustumCulled = false;
    this.scene.add(traffic);
  }

  private buildSnow() {
    const r = rng(21), n = this.opts.mobile ? 500 : 1400, p = new Float32Array(n * 3), s = new Float32Array(n);
    for (let i = 0; i < n; i++) { p.set([(r() - 0.5) * 90, (r() - 0.5) * 70, (r() - 0.5) * 90], i * 3); s[i] = 1.2 + r() * 2.4; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aSpeed', new THREE.BufferAttribute(s, 1));
    const snow = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: this.shared,
      vertexShader: `attribute float aSpeed; uniform float uTime; uniform vec3 uCam; uniform float uDpr; varying float vA;
        void main(){ vec3 box = vec3(90., 70., 90.); vec3 p = position;
          p.y -= uTime * aSpeed; p.x += sin(uTime * 0.4 + position.z) * 1.6; p.z += cos(uTime * 0.3 + position.x) * 1.2;
          p = mod(p - uCam + box * 0.5, box) - box * 0.5 + uCam;
          vec4 mv = viewMatrix * vec4(p, 1.); float d = -mv.z; vA = smoothstep(70., 12., d) * smoothstep(0.5, 3., d);
          gl_PointSize = clamp(42. / d, 1., 7.) * uDpr; gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(vec3(0.92,0.95,1.), vA * smoothstep(0.5, 0.15, d) * 0.85); }`,
    }));
    snow.frustumCulled = false;
    this.scene.add(snow);
  }

  /* ---------- per frame ---------- */
  private resize = () => {
    const w = window.innerWidth, h = window.innerHeight, dpr = Math.min(window.devicePixelRatio || 1, this.opts.mobile ? 1.5 : 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.shared.uDpr.value = dpr;
    this.web.setDpr(dpr);
  };

  /** Where the camera is for a scroll progress: a run of pendulum swings down the avenue. */
  private pathAt(p: number, out: { pos: THREE.Vector3; look: THREE.Vector3; roll: number; anchor: THREE.Vector3; grip: number }) {
    const calm = this.opts.calm ? 0.35 : 1;
    const seg = p * SWINGS, i = Math.min(SWINGS - 1, Math.floor(seg)), t = seg - i;
    const segLen = (Z_START - Z_END) / SWINGS, side = i % 2 === 0 ? 1 : -1;
    const z = Z_START - p * (Z_START - Z_END);
    const dip = Math.sin(Math.PI * t);
    const y = 30 - 19 * dip * calm + 6 * THREE.MathUtils.smoothstep(p, 0, 0.17);
    const x = side * 7 * dip * calm;
    out.pos.set(x, y, z);
    out.look.set(x * 0.4, y + 3 - Math.sin(Math.PI * 2 * t) * 6 * calm, z - 60);
    out.roll = -side * 0.1 * Math.sin(Math.PI * 2 * t) * calm;
    const zA = Z_START - (i + 0.5) * segLen - 18;
    out.anchor.set(side * (AVENUE + 3), 82, zA);
    out.grip = p < 0.01 ? 0 : Math.min(1, Math.sin(Math.PI * t) * 3);
  }

  private tmp = { pos: new THREE.Vector3(), look: new THREE.Vector3(), roll: 0, anchor: new THREE.Vector3(), grip: 0 };

  private placeCamera() {
    this.pathAt(this.progress, this.tmp);
    const c = this.camera, d = this.opts.mobile ? 0 : 1;
    // a little parallax from the pointer
    const px = this.ndc.x > -2 ? this.ndc.x : 0, py = this.ndc.y > -2 ? this.ndc.y : 0;
    c.position.copy(this.tmp.pos).add(new THREE.Vector3(px * 1.6 * d, py * 0.9 * d, 0));
    if (this.opts.mobile) c.position.z += 10 * Math.max(0, 1 - this.progress * 40);
    c.up.set(0, 1, 0);
    c.lookAt(this.tmp.look);
    c.rotateZ(this.tmp.roll);
    const sw = this.swing.geometry.attributes.position as THREE.BufferAttribute;
    const hand = c.localToWorld(new THREE.Vector3(0.9, -0.6, -2));
    sw.setXYZ(0, hand.x, hand.y, hand.z); sw.setXYZ(1, this.tmp.anchor.x, this.tmp.anchor.y, this.tmp.anchor.z);
    sw.needsUpdate = true;
    (this.swing.material as THREE.LineBasicMaterial).opacity = this.tmp.grip * 0.85;
  }

  private hitWeb(ray: THREE.Raycaster) {
    if (!ray.ray.direction.z) return null;
    const t = (this.web.center.z - ray.ray.origin.z) / ray.ray.direction.z;
    if (t <= 0) return null;
    const p = ray.ray.at(t, new THREE.Vector3());
    const d = Math.hypot(p.x - this.web.center.x, p.y - this.web.center.y);
    return d < (this.opts.mobile ? 13 : 15.5) ? { point: p, face: null as THREE.Face | null, object: null as unknown } : null;
  }

  private updateShots() {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i], age = this.time - s.born;
      const reach = Math.min(1, age / 0.16), ease = 1 - Math.pow(1 - reach, 3);
      const arr = (s.line.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array, n = arr.length / 3;
      const tension = reach < 1 ? 1 : Math.max(0.15, 1 - (age - 0.16) * 3);
      for (let k = 0; k < n; k++) {
        const f = (k / (n - 1)) * ease;
        arr[k * 3] = s.from.x + (s.to.x - s.from.x) * f;
        arr[k * 3 + 1] = s.from.y + (s.to.y - s.from.y) * f - Math.sin(Math.PI * (k / (n - 1))) * s.sag * tension * ease;
        arr[k * 3 + 2] = s.from.z + (s.to.z - s.from.z) * f;
      }
      s.line.geometry.attributes.position.needsUpdate = true;
      const pop = reach < 1 ? 0 : Math.min(1, (age - 0.16) / 0.12);
      s.splat.scale.setScalar(Math.max(0.001, (1 - Math.pow(1 - pop, 3)) * (s.splat.userData.size as number)));
      const fade = age < 2.2 ? 1 : Math.max(0, 1 - (age - 2.2) / 0.8);
      (s.line.material as THREE.LineBasicMaterial).opacity = 0.95 * fade * (age > 0.5 ? 0.7 : 1);
      (s.splat.material as THREE.LineBasicMaterial).opacity = 0.95 * fade;
      if (fade <= 0) { this.killShot(s); this.shots.splice(i, 1); }
    }
  }

  private killShot(s: Shot) {
    this.scene.remove(s.line, s.splat);
    s.line.geometry.dispose(); (s.line.material as THREE.Material).dispose(); (s.splat.material as THREE.Material).dispose();
  }

  private tick = () => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.tick);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.time += dt;
    this.progress += (this.target - this.progress) * (1 - Math.exp(-dt * 3.2));
    if (Math.abs(this.target - this.progress) < 1e-5) this.progress = this.target;
    this.shared.uTime.value = this.opts.calm ? this.time * 0.4 : this.time;

    // pointer drags the silk when it crosses the web
    if (this.ndc.x > -2 && this.progress < 0.2) {
      const moved = Math.hypot(this.ndc.x - this.lastNdc.x, this.ndc.y - this.lastNdc.y);
      if (moved > 0.0005 && this.lastNdc.x > -2) {
        this.ray.setFromCamera(this.ndc, this.camera);
        const hit = this.hitWeb(this.ray);
        if (hit) this.web.poke(hit.point.x, hit.point.y, Math.min(1.6, moved * 26), 4.2);
      }
      this.lastNdc.copy(this.ndc);
    }
    this.web.step(this.time, this.opts.calm);
    this.placeCamera();
    (this.shared.uCam.value as THREE.Vector3).copy(this.camera.position);
    this.updateShots();
    this.renderer.render(this.scene, this.camera);

    const speed = this.camera.position.distanceTo(this.lastPos) / Math.max(dt, 1e-3);
    this.lastPos.copy(this.camera.position);
    this.onFrame?.({ altitude: this.camera.position.y * 3.2, speed, progress: this.progress });
  };
}
