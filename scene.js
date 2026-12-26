/* scene.js — 작업대·벨트·조명과 상자 돌리기, 도장 연출, 사진 찍기(three.js) */
import * as THREE from "three";
import { buildParcel, FR, faceSize } from "./parcel.js";
const V3 = THREE.Vector3, Qt = THREE.Quaternion, ease = (k) => 1 - (1 - k) ** 3, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export class World {
  constructor(canvas) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: true })); r.setPixelRatio(Math.min(devicePixelRatio, 1.75)); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    const sc = (this.scene = new THREE.Scene()); sc.background = new THREE.Color("#17352c"); sc.fog = new THREE.Fog("#17352c", 9, 22);
    this.cam = new THREE.PerspectiveCamera(30, 1, 0.1, 60); this.dir = new V3(0, 0.2, 1).normalize(); this.up = new V3(0, 1, 0).addScaledVector(this.dir, -this.dir.y).normalize(); this.right = new V3(1, 0, 0);
    sc.add(new THREE.HemisphereLight("#fff6e6", "#a3a794", 1.6)); const sun = (this.sun = new THREE.DirectionalLight("#fff2dc", 2.5)); this.sunDir = new V3(-0.5, 0.62, 0.62).normalize(); sun.position.copy(this.sunDir).multiplyScalar(9); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 1, far: 16 }); sun.shadow.normalBias = 0.025; sun.shadow.radius = 5; sc.add(sun);
    this.room(); this.q = new Qt(); this.w = new THREE.Vector2(); this.key = new THREE.Vector2(); this.zoom = 1; this.rect = [0, 0, 1, 1]; this.tw = []; this.seen = [0, 0, 0, 0, 0, 0]; this.pos = new V3(); this.shake = 0; this.old = []; this.spin = 0; this.lift = 0;
    // 천장에 매달린 물건의 그림자: 화면에는 안 보이고 그림자만 진다
    const sh = new THREE.Shape(); for (let i = 0; i <= 40; i++) { const a = (i / 40) * 6.2832, q = 0.4 * (1 + 0.16 * Math.sin(a * 3 + 1) + 0.09 * Math.sin(a * 5)); sh[i ? "lineTo" : "moveTo"](Math.cos(a) * q, Math.sin(a) * q); }
    this.gobo = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide })); this.gobo.castShadow = true; this.gobo.position.copy(this.sunDir).multiplyScalar(2.6); this.gobo.lookAt(this.sunDir.clone().multiplyScalar(9)); this.gobo.visible = false; sc.add(this.gobo);
  }
  room() {
    const sc = this.scene, mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, ...o }), add = (g, m, x, y, z) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.receiveShadow = true; sc.add(o); return o; };
    const cv = document.createElement("canvas"); cv.width = cv.height = 512; const c = cv.getContext("2d"); c.fillStyle = "#24584a"; c.fillRect(0, 0, 512, 512); for (let i = 0; i <= 512; i += 32) { c.fillStyle = i % 128 ? "#3f7566" : "#7fae9c"; c.fillRect(i, 0, i % 128 ? 1 : 2, 512); c.fillRect(0, i, 512, i % 128 ? 1 : 2); }
    const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(7, 5); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const fl = add(new THREE.PlaneGeometry(28, 20), new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }), 0, -1.9, -2); fl.rotation.x = -Math.PI / 2;
    const b2 = document.createElement("canvas"); b2.width = 256; b2.height = 64; const d = b2.getContext("2d"); d.fillStyle = "#23282a"; d.fillRect(0, 0, 256, 64); d.fillStyle = "#30373a"; for (let i = 0; i < 256; i += 32) d.fillRect(i, 0, 14, 64); d.fillStyle = "#f2b632"; d.fillRect(0, 0, 256, 3); d.fillRect(0, 61, 256, 3);
    this.beltT = new THREE.CanvasTexture(b2); this.beltT.wrapS = THREE.RepeatWrapping; this.beltT.repeat.set(12, 1); this.beltT.colorSpace = THREE.SRGBColorSpace;
    const belt = add(new THREE.PlaneGeometry(26, 1.9), new THREE.MeshStandardMaterial({ map: this.beltT, roughness: 0.8 }), 0, -1.72, -0.4); belt.rotation.x = -Math.PI / 2; add(new THREE.BoxGeometry(26, 0.16, 2.05), mat("#8c969b", { metalness: 0.4, roughness: 0.5 }), 0, -1.815, -0.4);
    // 뒤편 선반과 상자들
    const N = 84, im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat("#ffffff"), N), M = new THREE.Matrix4(), col = new THREE.Color(); let k = 0;
    for (let row = 0; row < 4; row++) { add(new THREE.BoxGeometry(24, 0.1, 1.2), mat("#2c4a48"), 0, -1.35 + row * 1.35, -7); for (let i = 0; i < 21; i++) { const h = 0.5 + ((i * 37 + row * 53) % 50) / 100, w = 0.7 + ((i * 29 + row * 17) % 40) / 100; M.makeScale(w, h, 0.8); M.setPosition(-10.6 + i * 1.06, -1.3 + row * 1.35 + h / 2, -7); im.setMatrixAt(k, M); im.setColorAt(k++, col.set(["#4f4a33", "#5b533a", "#474430", "#655b40"][(i * 7 + row) % 4])); } }
    for (let i = 0; i < 9; i++) add(new THREE.BoxGeometry(0.12, 6, 0.12), mat("#223c3a"), -11.2 + i * 2.8, 1, -6.4); sc.add(im);
    // 도장
    const st = (this.stamp = new THREE.Group()), wood = mat("#8a4b26", { roughness: 0.45 }); this.pad = mat("#c33"); const o1 = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.62, 0.22), wood), o2 = new THREE.Mesh(new THREE.BoxGeometry(1.07, 0.64, 0.09), this.pad), o3 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.6, 20), wood), o4 = new THREE.Mesh(new THREE.SphereGeometry(0.21, 24, 16), wood); o1.position.z = 0.2; o2.position.z = 0.05; o3.rotation.x = Math.PI / 2; o3.position.z = 0.6; o4.position.z = 0.95; st.add(o1, o2, o3, o4); st.visible = false; st.traverse((o) => (o.castShadow = true)); sc.add(st);
  }
  size() { const c = this.r.domElement, w = c.clientWidth || 1, h = c.clientHeight || 1; if (w !== this.W || h !== this.H) { this.W = w; this.H = h; this.r.setSize(w, h, false); } }
  // 상자가 들어갈 화면 구역(px): 이 구역 한가운데에 맞춘다
  frame(x, y, w, h) { this.rect = [x, y, w, h]; }
  aim() { const [x, y, w, h] = this.rect, m = Math.max(60, Math.min(w * 1.04, h * 1.2)), d = (this.H * 2.75) / (2 * Math.tan((this.cam.fov * Math.PI) / 360) * m) / this.zoom; this.cam.aspect = this.W / this.H; this.cam.position.copy(this.dir).multiplyScalar(clamp(d, 3.4, 26)); this.cam.lookAt(0, 0, 0); this.cam.setViewOffset(this.W, this.H, this.W / 2 - (x + w / 2), this.H / 2 - (y + h / 2), this.W, this.H); this.scene.fog.near = d + 3; this.scene.fog.far = d + 17; }
  anim(dur, fn, done) { this.tw.push({ t: 0, dur, fn, done }); }
  setParcel(spec, lang, { enter = true, q } = {}) {
    if (this.p) { this.scene.remove(this.p.group); this.p.dispose(); }
    this.p = buildParcel(spec, lang); this.scene.add(this.p.group); this.gobo.visible = spec.t.includes("shadow"); this.seen.fill(0); this.w.set(0, 0); this.zoom = 1;
    this.q.copy(q || new Qt().setFromEuler(new THREE.Euler(0.32, -0.55, 0)));
    if (enter) { const y0 = -1.72 + spec.size[1] / 2, a = new Qt(), b = this.q.clone(); this.busy = true; this.anim(0.75, (k) => { const s = ease(k); this.pos.set(-7.5 * (1 - s), y0, -0.4); this.q.copy(a); this.beltV = 1 - k; }, () => this.anim(0.32, (k) => { const s = ease(k); this.pos.set(0, y0 * (1 - s), -0.4 * (1 - s)); this.q.copy(a).slerp(b, s); }, () => { this.busy = false; this.beltV = 0; })); } else this.pos.set(0, 0, 0);
    return this.p;
  }
  drag(dx, dy) { const k = 0.0085; this.turn(dx * k, dy * k); this.w.set(dx * k, dy * k); }
  turn(a, b) { this.q.premultiply(new Qt().setFromAxisAngle(this.up, a)).premultiply(new Qt().setFromAxisAngle(this.right, b)).normalize(); }
  flip() { const a = this.q.clone(), b = new Qt().setFromAxisAngle(this.right, Math.PI).multiply(a), m = new Qt().setFromAxisAngle(this.right, Math.PI / 2).multiply(a); this.w.set(0, 0); this.busy = true; this.anim(0.4, (k) => { const s = ease(k); s < 0.5 ? this.q.copy(a).slerp(m, s * 2) : this.q.copy(m).slerp(b, s * 2 - 1); }, () => (this.busy = false)); }
  facing(i) { return FR[i][0].clone().applyQuaternion(this.q).dot(this.dir); }
  front() { let b = 0; for (let i = 1; i < 6; i++) if (this.facing(i) > this.facing(b)) b = i; return b; }
  pick(x, y) { const n = new THREE.Vector2((x / this.W) * 2 - 1, 1 - (y / this.H) * 2), rc = new THREE.Raycaster(); rc.setFromCamera(n, this.cam); const h = rc.intersectObject(this.p.mesh)[0]; if (!h) return null; const f = h.face.materialIndex, c = this.p.cvs[f]; return { face: f, x: h.uv.x * c.width, y: (1 - h.uv.y) * c.height }; }
  screen(r) { const s = this.p.spec.size, [a, b] = faceSize(r.face, s), c = this.p.cvs[r.face], [n, U, W] = FR[r.face], h = Math.abs(n.x) * s[0] + Math.abs(n.y) * s[1] + Math.abs(n.z) * s[2]; const P = n.clone().multiplyScalar(h / 2).addScaledVector(U, (r.x / c.width - 0.5) * a).addScaledVector(W, (0.5 - r.y / c.height) * b).applyQuaternion(this.q).add(this.pos).project(this.cam); return { x: ((P.x + 1) / 2) * this.W, y: ((1 - P.y) / 2) * this.H, face: this.facing(r.face) }; }
  press(color, done) { // 도장 쾅
    this.pad.color.set(color); this.stamp.visible = true; const s = this.p.spec.size, f = this.front(), n = FR[f][0], reach = (Math.abs(n.x) * s[0] + Math.abs(n.y) * s[1] + Math.abs(n.z) * s[2]) / 2 + 0.06; this.w.set(0, 0);
    const side = new V3(1.1, 1.3, 0); this.stamp.quaternion.setFromUnitVectors(new V3(0, 0, 1), this.dir); const put = (k) => this.stamp.position.copy(this.dir).multiplyScalar(reach + k * 1.7).addScaledVector(side, k * k);
    this.anim(0.2, (k) => put(1 - k * k), () => { this.shake = 1; done(f); this.anim(0.1, () => put(0), () => this.anim(0.24, (k) => put(ease(k) * 1.6), () => (this.stamp.visible = false))); });
  }
  stampAt(f, text, color) { const [, U, W] = FR[f], u = U.clone().applyQuaternion(this.q), w = W.clone().applyQuaternion(this.q), c = this.p.cvs[f]; return { face: f, x: c.width / 2, y: c.height / 2, rot: Math.atan2(-w.dot(this.right), u.dot(this.right)), text, color }; }
  view(r) { // 이 자리가 카메라를 향하는 자세
    const n = r.corner ? new V3(...r.corner).normalize() : FR[r.face][0].clone(), up = r.corner ? new V3(0, Math.sign(r.corner[1]), 0) : FR[r.face][2].clone(); up.addScaledVector(n, -up.dot(n)).normalize(); const m1 = new THREE.Matrix4().makeBasis(up.clone().cross(n), up, n), m2 = new THREE.Matrix4().makeBasis(this.right, this.up, this.dir), q = new Qt().setFromRotationMatrix(m2.multiply(m1.transpose()));
    return new Qt().setFromAxisAngle(this.up, r.corner ? 0 : -0.5).multiply(new Qt().setFromAxisAngle(this.right, r.corner ? 0.1 : 0.3)).multiply(q);
  }
  reveal(r, dur = 0.5) { const a = this.q.clone(), b = this.view(r); this.w.set(0, 0); this.anim(dur, (k) => this.q.copy(a).slerp(b, ease(k))); }
  leave(v, done) { const a = this.pos.clone(); this.busy = true; this.anim(0.38, (k) => { const s = k * k; v === "pass" ? this.pos.set(8 * s, 0, 0) : v === "repack" ? this.pos.set(-8 * s, 0, 0) : this.pos.set(0, -5 * s, 1.5 * s); this.beltV = v === "pass" ? 1.5 : v === "repack" ? -1.5 : 0; if (v === "return") this.turn(0, 0.05); }, () => { this.beltV = 0; this.busy = false; done(); }); }
  update(dt) {
    this.size(); const tw = this.tw; this.tw = []; for (const t of tw) { t.t += dt; const k = Math.min(1, t.t / t.dur); t.fn(k); if (k < 1) this.tw.push(t); else t.done?.(); }
    if (this.key.lengthSq() && !this.busy) this.w.lerp(this.key.clone().multiplyScalar(2.8 * dt), Math.min(1, dt * 14)); if (!this.held && !this.busy && this.w.lengthSq() > 1e-8) { this.turn(this.w.x, this.w.y); this.w.multiplyScalar(Math.exp(-dt * 6)); } if (this.held) this.w.multiplyScalar(Math.exp(-dt * 18));
    if (this.spin) this.turn(this.spin * dt, 0);
    if (this.p) { this.shake = Math.max(0, this.shake - dt * 5); this.p.group.position.copy(this.pos).addScaledVector(this.dir, -0.12 * this.shake); this.p.group.quaternion.copy(this.q); if (!this.busy) for (let i = 0; i < 6; i++) if (this.facing(i) > 0.5) this.seen[i] = Math.min(1, this.seen[i] + dt * 6); }
    this.beltT.offset.x -= (this.beltV || 0) * dt * 1.6; this.aim(); this.r.render(this.scene, this.cam);
  }
  // 정해진 자세로 사진을 찍는다: 도감 그림, AI 검수원에게 보낼 사진
  shoot(w, h, views, dist = 5.6, type = "image/jpeg", off) {
    const c = new THREE.PerspectiveCamera(32, w / h, 0.1, 40); c.position.copy(this.dir).multiplyScalar(dist); c.lookAt(0, 0, 0); const pr = this.r.getPixelRatio(), g = this.p.group, p0 = g.position.clone(), q0 = g.quaternion.clone(), st = this.stamp.visible; this.stamp.visible = false; this.r.setPixelRatio(1); this.r.setSize(w, h, false); g.position.copy(off || new V3());
    const f = this.scene.fog; this.scene.fog = null; const out = views.map((q) => { g.quaternion.copy(q); this.r.render(this.scene, c); return this.r.domElement.toDataURL(type, 0.86); }); this.scene.fog = f; g.position.copy(p0); g.quaternion.copy(q0); this.stamp.visible = st; this.r.setPixelRatio(pr); this.r.setSize(this.W || 1, this.H || 1, false); return out;
  }
  corners() { return [[1, 1, 1], [-1, -1, -1]].map((n) => { const m1 = new THREE.Matrix4(), N = new V3(...n).normalize(), up = new V3(0, n[1], 0).addScaledVector(N, -n[1] * N.y).normalize(); m1.makeBasis(up.clone().cross(N), up, N); return new Qt().setFromRotationMatrix(new THREE.Matrix4().makeBasis(this.right, this.up, this.dir).multiply(m1.transpose())); }); }
  snap(spec, lang, type) { // 도감용: 잠깐 다른 상자를 올려 한 장 찍고 되돌린다
    this.size(); const cur = this.p, gv = this.gobo.visible; if (cur) cur.group.visible = false; this.p = buildParcel(spec, lang); this.scene.add(this.p.group); this.gobo.visible = type === "shadow";
    const r = this.p.regions.find((x) => x.type === type) || { face: 4 }, q = type === "shadow" ? this.corners()[0] : this.view(r), near = r.x != null && !r.corner, c = near && this.p.cvs[r.face], fs = near && faceSize(r.face, spec.size), n = FR[r.face]; // 자리를 가운데로 당겨 크게
    const off = near ? new V3().addScaledVector(n[1], (r.x / c.width - 0.5) * fs[0]).addScaledVector(n[2], (0.5 - r.y / c.height) * fs[1]).applyQuaternion(q).multiplyScalar(type === "print" ? -0.6 : -0.85) : null, url = this.shoot(400, 300, [q], near ? (type === "print" || type === "dent" ? 4.2 : 3.4) : 4.6, "image/jpeg", off)[0];
    this.scene.remove(this.p.group); this.p.dispose(); this.p = cur; if (cur) cur.group.visible = true; this.gobo.visible = gv; return url;
  }
}
