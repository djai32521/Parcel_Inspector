/* parcel.js — 상자 하나를 그린다: 면 6장의 캔버스 그림 + 찌그러짐·들뜸 같은 실제 변형 + 말린 테이프·찢긴 조각 */
import * as THREE from "three";
import { rng } from "./logic.js";
const PX = 380, V = (a) => new THREE.Vector3(...a);
// 면 순서는 BoxGeometry와 같다: +x -x +y -y +z -z. [바깥 방향, 그림의 오른쪽, 그림의 위]
export const FR = [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]]].map((f) => f.map(V));
const dim = (v, s) => Math.abs(v.x) * s[0] + Math.abs(v.y) * s[1] + Math.abs(v.z) * s[2];
export const faceSize = (i, s) => [dim(FR[i][1], s), dim(FR[i][2], s)];
export const at = (i, u, v, s, off = 0) => { const [n, U, W] = FR[i], [a, b] = faceSize(i, s); return n.clone().multiplyScalar(dim(n, s) / 2 + off).addScaledVector(U, (u - 0.5) * a).addScaledVector(W, (v - 0.5) * b); };
const project = (P, i, s) => { const [n, U, W] = FR[i], [a, b] = faceSize(i, s); return { x: (P.dot(U) + a / 2) * PX, y: (b / 2 - P.dot(W)) * PX, dist: dim(n, s) / 2 - P.dot(n) }; };

const TONES = [["#c99b66", "#a97b47"], ["#d3aa78", "#b08552"], ["#bd8d5a", "#98693a"], ["#d8b588", "#b68f5f"]];
const CO = { ko: ["달토끼문구", "구름제과", "바람개비공방", "소라책방", "솔방울상점", "종이배잡화"], en: ["MOONHARE PAPER", "CLOUD BAKES", "PINWHEEL WORKS", "CONCH BOOKS", "PINECONE SHOP", "PAPERBOAT GOODS"] };
export const ITEMS = { ko: ["찻잔", "장난감", "그림책", "운동화", "양초", "쿠키", "시계", "담요", "화분", "라디오"], en: ["Teacup", "Toy", "Picture book", "Sneakers", "Candle", "Cookies", "Clock", "Blanket", "Flowerpot", "Radio"] };
const W = { ko: { zone: "구역", no: "번호", item: "품목", frag: "깨짐주의", shock: "충격 감지", seal: "봉인", reuse: "재사용 상자", up: "위" }, en: { zone: "Zone", no: "No.", item: "Item", frag: "FRAGILE", shock: "SHOCK", seal: "SEALED", reuse: "REUSED BOX", up: "UP" } };
const F = (px, w = 800) => `${w} ${px}px Pretendard,"Apple SD Gothic Neo","Malgun Gothic",sans-serif`;
const INK = "#2c2117";
const fit = (c, s, max, px, w) => { c.font = F(px, w); const m = c.measureText(s).width; if (m > max) c.font = F((px * max) / m, w); };

/* ---------- 부속 그림 (중심이 0,0 / 단위 px) ---------- */
function label(c, L, lang, R, old) {
  const w = 0.7 * PX, h = 0.5 * PX, T = W[lang]; c.save(); c.shadowColor = "#0005"; c.shadowBlur = 5; c.shadowOffsetY = 2; c.fillStyle = old ? "#e2d3a8" : "#fbfaf4"; c.fillRect(-w / 2, -h / 2, w, h); c.restore();
  c.fillStyle = old ? "#6b5d43" : INK; c.fillRect(-w / 2, -h / 2, w, 7); c.textBaseline = "middle"; c.textAlign = "left";
  c.font = F(20, 700); c.fillText(T.zone, -w / 2 + 14, -h / 2 + 34); c.font = F(56, 900); c.fillText(L.zone, -w / 2 + 14, -h / 2 + 74);
  c.font = F(20, 700); c.fillText(T.no, 12, -h / 2 + 34); c.font = F(44, 900); c.fillText(L.no, 12, -h / 2 + 72);
  c.fillRect(-w / 2 + 12, -h / 2 + 106, w - 24, 2); c.font = F(20, 700); c.fillText(T.item, -w / 2 + 14, h / 2 - 28); fit(c, ITEMS[lang][L.item], 96, 30, 900); c.fillText(ITEMS[lang][L.item], -w / 2 + 14 + (lang === "ko" ? 48 : 50), h / 2 - 28);
  let x = 40; while (x < w / 2 - 16) { const b = 2 + R.i(5); c.fillRect(x, h / 2 - 58, b, 44); x += b + 2 + R.i(5); }
  if (old) { c.strokeStyle = "#3b332a"; c.lineWidth = 9; c.lineCap = "round"; c.beginPath(); c.moveTo(-w / 2 + 12, -h / 2 + 14); c.lineTo(w / 2 - 12, h / 2 - 12); c.moveTo(w / 2 - 14, -h / 2 + 12); c.lineTo(-w / 2 + 12, h / 2 - 14); c.stroke();
    c.save(); c.rotate(-0.12); c.font = F(34, 900); const m = c.measureText(T.reuse).width + 26; c.fillStyle = "#f3ead0"; c.fillRect(-m / 2, -26, m, 52); c.strokeStyle = c.fillStyle = "#1f5f8a"; c.lineWidth = 5; c.strokeRect(-m / 2, -26, m, 52); c.textAlign = "center"; c.fillText(T.reuse, 0, 2); c.restore(); }
}
function fragile(c, lang) {
  const s = 0.36 * PX; c.fillStyle = "#fff"; c.fillRect(-s / 2, -s / 2, s, s); c.fillStyle = "#cf3b1f"; c.fillRect(-s / 2 + 5, -s / 2 + 5, s - 10, s - 10); c.fillStyle = c.strokeStyle = "#fff"; c.lineWidth = 6;
  c.beginPath(); c.moveTo(-26, -50); c.lineTo(26, -50); c.quadraticCurveTo(24, -6, 4, -2); c.lineTo(4, 20); c.lineTo(22, 26); c.lineTo(-22, 26); c.lineTo(-4, 20); c.lineTo(-4, -2); c.quadraticCurveTo(-24, -6, -26, -50); c.fill();
  c.strokeStyle = "#cf3b1f"; c.lineWidth = 4; c.beginPath(); c.moveTo(4, -52); c.lineTo(-6, -36); c.lineTo(6, -28); c.lineTo(-2, -14); c.stroke();
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#fff"; fit(c, W[lang].frag, s - 20, 28, 900); c.fillText(W[lang].frag, 0, s / 2 - 23);
}
function sensor(c, red, lang) {
  const w = 0.44 * PX, h = 0.25 * PX; c.fillStyle = "#f4f6f7"; c.fillRect(-w / 2, -h / 2, w, h); c.strokeStyle = "#30566b"; c.lineWidth = 5; c.strokeRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 6);
  c.fillStyle = "#30566b"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = F(22, 900); c.fillText(W[lang].shock, 0, -h / 2 + 24);
  c.beginPath(); c.roundRect(-52, -2, 104, 32, 16); c.fillStyle = red ? "#e0171c" : "#fff"; c.fill(); c.strokeStyle = "#222"; c.lineWidth = 4; c.stroke();
  if (!red) { c.fillStyle = "#cfd8dc"; c.fillRect(-34, 11, 68, 5); } else { c.fillStyle = "#ff8a80"; c.fillRect(-34, 5, 50, 5); }
}
function sealHalf(c, lang) {
  const r = 0.165 * PX; c.fillStyle = "#1f6f8f"; c.beginPath(); for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.2832, q = i % 2 ? r : r * 0.92; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.fill();
  c.strokeStyle = "#fff"; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, r * 0.76, 0, 7); c.stroke(); c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; fit(c, W[lang].seal, r * 1.3, 36, 900); c.fillText(W[lang].seal, 0, 2);
}
const ZIG = [[-0.26, -90], [0.1, -46], [-0.2, -14], [0.16, 18], [-0.12, 48], [0.2, 90]];
function seal(c, how, lang, R) {
  if (how !== "broken") { if (how === "crooked") { c.translate(12, 7); c.rotate(0.5 * (R() < 0.5 ? -1 : 1)); } return sealHalf(c, lang); }
  const r = 0.165 * PX; c.fillStyle = "#e9dcc0"; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.fillStyle = "#1f6f8f77"; for (let i = 0; i < 26; i++) { c.beginPath(); c.arc(R.r(-r, r) * 0.7, R.r(-r, r) * 0.7, R.r(1, 4), 0, 7); c.fill(); }
  for (const s of [-1, 1]) { c.save(); c.translate(s * 17, s * 7); c.rotate(s * 0.13); c.beginPath(); c.moveTo(s * 99, -99); for (const [x, y] of ZIG) c.lineTo(x * 60, y); c.lineTo(s * 99, 99); c.closePath(); c.clip(); sealHalf(c, lang); c.restore(); }
}
function tape(c, x, y, w, h) { c.fillStyle = "#e3c58dd8"; c.fillRect(x, y, w, h); c.fillStyle = "#fff5d855"; const v = w > h; v ? c.fillRect(x, y + h * 0.18, w, h * 0.16) : c.fillRect(x + w * 0.18, y, w * 0.16, h); c.strokeStyle = "#8f6a3666"; c.lineWidth = 2; c.strokeRect(x, y, w, h); }

const blobR = (R) => { const p = Array.from({ length: 6 }, () => R() * 6.28), a = Array.from({ length: 6 }, (_, i) => R.r(0.03, 0.12) / (1 + i * 0.25)); return (t) => 1 + p.reduce((s, q, i) => s + a[i] * Math.sin(t * (i + 2) + q), 0); };
function wet(c, x, y, r, R) {
  const f = blobR(R), path = (k) => { c.beginPath(); for (let i = 0; i <= 90; i++) { const a = (i / 90) * 6.2832; c.lineTo(x + Math.cos(a) * r * f(a) * k, y + Math.sin(a) * r * f(a) * k); } c.closePath(); };
  c.save(); c.globalCompositeOperation = "multiply"; path(1.05); c.fillStyle = "#ece0d2"; c.fill(); path(1); c.fillStyle = "#a99c8d"; c.fill(); path(0.72); c.fillStyle = "#d8cfc4"; c.fill();
  path(1); c.lineWidth = 7; c.strokeStyle = "#8b7762"; c.stroke(); path(0.72); c.lineWidth = 4; c.strokeStyle = "#b3a290"; c.stroke(); c.restore();
  for (let i = 0; i < 16; i++) { const a = R() * 6.28, q = r * R.r(0.15, 1.12), s = R.r(3, 9), X = x + Math.cos(a) * q, Y = y + Math.sin(a) * q; c.fillStyle = "#4c2f1470"; c.beginPath(); c.ellipse(X, Y, s, s * 1.2, 0, 0, 7); c.fill(); c.fillStyle = "#fff9"; c.beginPath(); c.arc(X - s * 0.3, Y - s * 0.4, s * 0.28, 0, 7); c.fill(); }
}
function tear(c, len, wid, R) { // 벌어진 구멍 + 골심지 + 뜯긴 종이 가장자리
  const n = 9, up = [], dn = []; for (let i = 0; i <= n; i++) { const k = i / n, b = Math.sin(k * Math.PI) ** 0.7 * wid; up.push([(k - 0.5) * len, -b * R.r(0.55, 1.2) - 2]); dn.push([(k - 0.5) * len, b * R.r(0.55, 1.2) + 2]); }
  const path = (g) => { c.beginPath(); for (const [x, y] of up) c.lineTo(x * g, y * (g + 0.08)); for (const [x, y] of [...dn].reverse()) c.lineTo(x * g, y * (g + 0.08)); c.closePath(); };
  path(1.14); c.fillStyle = "#f0d9b2"; c.fill(); c.strokeStyle = "#8a6233"; c.lineWidth = 2; c.stroke(); path(0.98); c.fillStyle = "#1b110a"; c.fill(); c.save(); c.clip();
  c.strokeStyle = "#c79a62"; c.lineWidth = 6; for (const yy of [-wid * 0.62, wid * 0.66]) { c.beginPath(); for (let x = -len / 2; x < len / 2; x += 3) c.lineTo(x, yy + Math.sin(x * 0.42) * 6); c.stroke(); } c.restore();
  c.strokeStyle = "#f6e6c8"; c.lineWidth = 1.6; for (let i = 0; i < 44; i++) { const [x, y] = R.pick(R() < 0.5 ? up : dn); c.beginPath(); c.moveTo(x + R.r(-14, 14), y * 1.1); c.lineTo(x + R.r(-22, 22), y * R.r(0.6, 1.5)); c.stroke(); }
}
function creases(c, x, y, r, R, a0 = 0, a1 = 6.2832, n = 8) {
  for (let i = 0; i < n; i++) { let a = a0 + ((i + R.r(0.2, 0.8)) / n) * (a1 - a0), px = x, py = y; const pts = [[x, y]]; for (let k = 0; k < 4; k++) { a += R.r(-0.35, 0.35); px += Math.cos(a) * r * R.r(0.16, 0.28); py += Math.sin(a) * r * R.r(0.16, 0.28); pts.push([px, py]); }
    for (const [o, col, w] of [[2.4, "#fff0d2aa", 2.4], [0, "#4a2b0fbb", 3]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (const [X, Y] of pts) c.lineTo(X + o, Y + o); c.stroke(); } }
}
function pattern(c, w, h, kind) { // 인쇄 무늬: 잉크 한 색, 같은 모양이 일정한 간격으로 되풀이
  c.fillStyle = c.strokeStyle = kind ? "#6d4a2a" : "#5a3a20"; const y = h - 100, step = kind ? 112 : 128;
  for (let x = ((w % step) + step) / 2; x < w; x += step) { if (kind) { c.beginPath(); c.moveTo(x - 48, h - 24); c.bezierCurveTo(x - 48, y + 6, x - 16, y + 34, x - 12, y - 14); c.bezierCurveTo(x + 6, y + 34, x + 42, y + 2, x + 48, h - 24); c.closePath(); c.fill(); } else { c.beginPath(); for (const [a, b] of [[-30, -34], [-6, -8], [-14, 0], [30, 36], [4, 12], [12, 4]]) c.lineTo(x + a * 1.75, y + 30 + b * 1.15); c.closePath(); c.fill(); } }
  c.fillRect(0, h - 18, w, 6); c.fillRect(0, y - 24, w, 4);
}

/* ---------- 상자 한 개 그리기 ---------- */
export function buildParcel(spec, lang = "ko") {
  const s = spec.size, R = rng(spec.seed ^ 0x5bd1e995), has = (k) => spec.d.includes(k), trap = (k) => spec.t.includes(k), regions = [], bends = [], group = new THREE.Group(), T = W[lang];
  const base = FR.map((_, i) => { const [a, b] = faceSize(i, s), cv = document.createElement("canvas"); cv.width = Math.round(a * PX); cv.height = Math.round(b * PX); return cv; }), C = base.map((b) => b.getContext("2d"));
  const [col, edge] = TONES[spec.tone];
  C.forEach((c, i) => { const w = base[i].width, h = base[i].height; c.fillStyle = col; c.fillRect(0, 0, w, h); c.lineJoin = "round"; for (let y = 3; y < h; y += 7) { c.fillStyle = "#5b371008"; c.fillRect(0, y, w, 3); } for (let k = 0; k < 260; k++) { c.fillStyle = R() < 0.5 ? "#6b431a18" : "#fff3d61c"; c.fillRect(R() * w, R() * h, R.r(3, 22), 1.4); } c.strokeStyle = edge; c.lineWidth = 7; c.globalAlpha = 0.55; c.strokeRect(0, 0, w, h); c.globalAlpha = 1; });
  const put = (i, u, v, fn, rot = 0) => { const c = C[i]; c.save(); c.translate(u * base[i].width, (1 - v) * base[i].height); c.rotate(rot); fn(c); c.restore(); };
  const reg = (type, i, u, v, r) => regions.push({ type, face: i, x: u * base[i].width, y: (1 - v) * base[i].height, r: r * PX });

  if (trap("print")) { const kind = spec.day >= 2 && R() < 0.5 ? 1 : 0; for (const i of [0, 1, 4, 5]) pattern(C[i], base[i].width, base[i].height, kind); reg("print", 4, 0.5, 0.2, 0.3); }
  // 자리: 넓은 앞뒤 면은 두 칸, 옆면과 바닥은 한 칸씩
  const zs = R.mix([[4, 0.27], [4, 0.73], [5, 0.27], [5, 0.73]]), xs = R.mix([[0, 0.5], [1, 0.5]]), bt = R.mix([[3, 0.25], [3, 0.75]]);
  const front = zs.splice(zs.findIndex((z) => z[0] === (R() < 0.7 ? 4 : 5)), 1)[0]; put(front[0], front[1], 0.56, (c) => label(c, spec.label, lang, R), R.r(-0.05, 0.05));
  const lab = at(front[0], front[1], 0.56, s); if (has("label")) reg("label", front[0], front[1], 0.56, 0.4);
  if (trap("reuse")) { const z = zs.shift(); put(z[0], z[1], 0.56, (c) => label(c, spec.old, lang, R, true), R.r(-0.08, 0.08)); reg("reuse", z[0], z[1], 0.56, 0.4); }
  if (spec.fragile) { const z = R() < 0.6 ? xs.shift() : zs.shift(); put(z[0], z[1], 0.46, (c) => fragile(c, lang), R.r(-0.05, 0.05)); }
  if (spec.sensor) { const z = (R() < 0.5 && xs.length ? xs : zs).shift(); put(z[0], z[1], 0.55, (c) => sensor(c, spec.red, lang), R.r(-0.04, 0.04)); if (spec.red) reg(has("shock") ? "shock" : "redfree", z[0], z[1], 0.55, 0.3); }

  // 테이프
  const th = 0.18 * PX, cx = base[2].width, cy = base[2].height / 2, open = has("tape") ? (R() < 0.5 ? 1 : -1) : 0, drop = 0.27 * PX;
  tape(C[3], 0, base[3].height / 2 - th / 2, base[3].width, th); C[3].fillStyle = "#4a2b0f66"; C[3].fillRect(0, base[3].height / 2 - 1.5, base[3].width, 3);
  C[2].fillStyle = "#3a200a99"; C[2].fillRect(0, cy - 2, cx, 4);
  tape(C[2], open < 0 ? cx * 0.45 : 0, cy - th / 2, open ? cx * 0.55 : cx, th);
  for (const [i, sg] of [[0, 1], [1, -1]]) if (open !== sg) tape(C[i], base[i].width / 2 - th / 2, 0, th, drop);
  if (open) {
    const c = C[2], X = (k) => (open > 0 ? cx * (0.55 + 0.45 * k) : cx * (0.45 - 0.45 * k)); c.fillStyle = "#efdcb6"; for (let k = 0; k < 60; k++) c.fillRect(X(R()), cy + R.r(-th / 2, th / 2), R.r(6, 30), R.r(2, 6));
    c.fillStyle = "#140c06"; c.beginPath(); c.moveTo(X(0), cy); for (let k = 0.2; k <= 1.01; k += 0.2) c.lineTo(X(k), cy - 6 - 26 * k + R.r(-2, 2)); for (let k = 1; k > 0.1; k -= 0.2) c.lineTo(X(k), cy + 6 + 26 * k + R.r(-2, 2)); c.closePath(); c.fill();
    const i = open > 0 ? 0 : 1, e = C[i], m = base[i].width / 2; e.fillStyle = "#efdcb6"; for (let k = 0; k < 40; k++) e.fillRect(m + R.r(-th / 2, th / 2), R() * drop, R.r(3, 7), R.r(6, 24)); e.fillStyle = "#140c06"; e.beginPath(); e.moveTo(m - 0.42 * PX, 0); e.lineTo(m - 20, 30); e.lineTo(m + 20, 30); e.lineTo(m + 0.42 * PX, 0); e.fill();
    reg("tape", 2, open > 0 ? 0.78 : 0.22, 0.5, 0.36); reg("tape", i, 0.5, 0.93, 0.28); bends.push({ k: "lift", sg: open });
  }
  if (trap("dtape")) { const c = C[2]; c.save(); c.translate(cx / 2, cy); c.rotate(0.05); tape(c, -cx * 0.36, -th * 0.62, cx * 0.72, th * 1.24); c.restore(); for (const dx of [0.24, 0.76]) tape(c, cx * dx - th / 2, cy - th * 1.5, th, th * 3); reg("dtape", 2, 0.5, 0.5, 0.4); }
  if (spec.sealed) { const u = open > 0 ? 0.3 : open < 0 ? 0.7 : 0.5, how = has("seal") ? "broken" : trap("crooked") ? "crooked" : "ok"; put(2, u, 0.5, (c) => seal(c, how, lang, R)); if (how !== "ok") reg(how === "broken" ? "seal" : "crooked", 2, u, 0.5, 0.24); }

  // 남은 자리에 파손
  const free = () => { const pool = [xs, zs, bt].filter((x) => x.length); return R.pick(pool).shift(); };
  if (has("wet")) {
    const z = (R() < 0.5 && xs.length ? xs : zs.length ? zs : xs).shift() || [1, 0.5], P = at(z[0], z[1], 0, s), r = R.r(0.5, 0.6);
    for (let i = 0; i < 6; i++) { const q = project(P, i, s); if (i !== 2 && Math.abs(q.dist) < r * 0.8) { const rr = Math.sqrt(r * r - q.dist * q.dist); wet(C[i], q.x, q.y, rr * PX, R); if (q.dist < 0.05) regions.push({ type: "wet", face: i, x: q.x, y: i === 3 ? q.y : q.y - rr * PX * 0.4, r: rr * PX * 0.95 }); } }
    regions.sort((a, b) => (a.type === "wet" && b.type === "wet" ? (a.face === z[0] ? -1 : b.face === z[0] ? 1 : 0) : 0));
  }
  if (has("tear")) {
    const z = free() || [3, 0.25], v = z[0] === 3 ? 0.24 : R.r(0.36, 0.5), rot = R.r(-0.5, 0.5), len = R.r(0.44, 0.56) * PX, wid = R.r(0.075, 0.1) * PX; put(z[0], z[1], v, (c) => tear(c, len, wid, R), rot); reg("tear", z[0], z[1], v, 0.3);
    const [n, U, Y] = FR[z[0]], g = new THREE.BufferGeometry(), pos = [], K = 6, L = len / PX, dir = U.clone().multiplyScalar(Math.cos(rot)).addScaledVector(Y, -Math.sin(rot)), up = n.clone().cross(dir), o = at(z[0], z[1], v, s, 0.004); // 바깥으로 말려 나온 조각
    for (let k = 0; k < K; k++) { const q = (a, lift) => { const e = Math.sin(a * Math.PI); return o.clone().addScaledVector(dir, (a - 0.5) * L * 0.86).addScaledVector(up, (0.07 + lift * 0.13) * e).addScaledVector(n, lift * 0.15 * e * (k % 2 ? 1 : 0.8)); }; const a = k / K, b = (k + 1) / K; for (const p of [q(a, 0), q(b, 0), q(b, 1), q(a, 0), q(b, 1), q(a, 1)]) pos.push(p.x, p.y, p.z); }
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: "#e9cfa3", side: THREE.DoubleSide, roughness: 1 })); m.castShadow = m.receiveShadow = true; group.add(m);
  }
  if (has("dent")) {
    const corners = [[1, 1, 1], [1, 1, -1], [-1, 1, 1], [-1, 1, -1], [1, -1, 1], [1, -1, -1], [-1, -1, 1], [-1, -1, -1]].map((q) => V([(q[0] * s[0]) / 2, (q[1] * s[1]) / 2, (q[2] * s[2]) / 2])).filter((P) => P.distanceTo(lab) > 0.85 && !(open && P.y > 0 && P.x * open > 0) && !regions.some((r) => (r.type === "wet" || r.type === "tear") && Math.hypot(project(P, r.face, s).x - r.x, project(P, r.face, s).y - r.y) < r.r + 60 && Math.abs(project(P, r.face, s).dist) < 0.1));
    const z = xs[0] || bt[0];
    if (corners.length && (R() < 0.6 || !z)) { const P = R.pick(corners), r = R.r(0.62, 0.74); bends.push({ k: "corner", P, r, dep: R.r(0.32, 0.4), n: P.clone().set(-Math.sign(P.x), -Math.sign(P.y), -Math.sign(P.z)).normalize(), ph: R() * 6 }); for (let i = 0; i < 6; i++) { const q = project(P, i, s); if (Math.abs(q.dist) < 0.05) { const a = Math.atan2(base[i].height / 2 - q.y, base[i].width / 2 - q.x); creases(C[i], q.x, q.y, r * PX, R, a - 0.8, a + 0.8, 5); regions.push({ type: "dent", face: i, x: q.x + Math.cos(a) * r * PX * 0.35, y: q.y + Math.sin(a) * r * PX * 0.35, r: r * PX * 0.62, corner: P.toArray() }); } } }
    else { const f = z || [3, 0.25]; (xs[0] ? xs : bt).shift(); const v = f[0] === 3 ? 0.3 : 0.45, P = at(f[0], f[1], v, s), r = R.r(0.46, 0.54); bends.push({ k: "face", P, r, dep: R.r(0.2, 0.26), n: FR[f[0]][0].clone().negate(), ph: R() * 6 }); put(f[0], f[1], v, (c) => creases(c, 0, 0, r * PX, R)); reg("dent", f[0], f[1], v, r * 0.85); }
  }
  // 상호는 남은 앞뒤 자리에 옅게
  if (zs[0]) { const z = zs[0]; put(z[0], z[1], 0.72, (c) => { c.fillStyle = "#5a3a20cc"; c.textAlign = "center"; c.textBaseline = "middle"; fit(c, CO[lang][spec.co], 0.62 * PX, 38, 900); c.fillText(CO[lang][spec.co], 0, 0); c.font = F(30, 900); c.fillText("↑ " + T.up, 0, 44); }); }

  const geo = new THREE.BoxGeometry(...s, 30, 24, 26), pa = geo.attributes.position, p = new THREE.Vector3();
  if (bends.length) { for (let i = 0; i < pa.count; i++) { p.fromBufferAttribute(pa, i); for (const b of bends) { if (b.k === "lift") { const kx = (p.x * b.sg) / (s[0] / 2); if (p.y > s[1] / 2 - 1e-3 && kx > 0.05) p.y += 0.13 * Math.max(0, 1 - Math.abs(p.z) / (s[2] / 2)) * kx * kx; continue; } const d = p.distanceTo(b.P); if (d < b.r) { const k = 1 - d / b.r, f = k * k * (3 - 2 * k), crumple = 1 + 0.32 * Math.sin(p.x * 17 + b.ph) * Math.cos(p.y * 19 + p.z * 15 + b.ph); p.addScaledVector(b.n, b.dep * f * crumple); } } pa.setXYZ(i, p.x, p.y, p.z); } geo.computeVertexNormals(); }
  if (open) { const g = new THREE.PlaneGeometry(1, 0.17, 18, 1), q = g.attributes.position; let x = open * s[0] * 0.05, y = s[1] / 2 + 0.012; const pts = [[x, y]]; for (let i = 1; i <= 18; i++) { const a = 0.15 + (i / 18) * 3.4; x += open * Math.cos(a) * 0.042; y += Math.sin(a) * 0.042; pts.push([x, y]); } for (let i = 0; i < q.count; i++) { const [X, Y] = pts[i % 19]; q.setXYZ(i, X, Y, i < 19 ? 0.085 : -0.085); } g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: "#eccf98", side: THREE.DoubleSide, roughness: 0.35 })); m.castShadow = true; group.add(m); }

  // 표시(동그라미)와 정답 고리는 바탕 위에 덧그린다
  const cvs = base.map((b) => { const c = document.createElement("canvas"); c.width = b.width; c.height = b.height; c.getContext("2d").drawImage(b, 0, 0); return c; });
  const tex = cvs.map((c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; });
  const mesh = new THREE.Mesh(geo, tex.map((map) => new THREE.MeshStandardMaterial({ map, roughness: 0.9 }))); mesh.castShadow = mesh.receiveShadow = true; group.add(mesh);
  const redraw = (marks, rings = [], stamp) => cvs.forEach((cv, i) => {
    const c = cv.getContext("2d"); c.drawImage(base[i], 0, 0);
    for (const m of marks) if (m.face === i) for (const [w, col, o] of [[13, "#fff", 0], [8, "#d81f2a", 0]]) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = "round"; c.beginPath(); for (let k = 0; k <= 34; k++) { const a = -1 + (k / 30) * 6.2832, q = 52 + k * 0.35 + Math.sin(a * 2) * 3; c.lineTo(m.x + Math.cos(a) * q, m.y + Math.sin(a) * q * 0.94 + o); } c.stroke(); }
    for (const r of rings) if (r.face === i) { c.save(); c.setLineDash(r.miss ? [26, 16] : []); for (const [w, col] of [[18, "#1b1b1b"], [10, r.color]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(r.x, r.y, /^(label|reuse)$/.test(r.type) ? 168 : Math.max(66, Math.min(r.r, 120)), 0, 7); c.stroke(); } c.restore(); }
    if (stamp?.face === i) { c.save(); c.translate(stamp.x, stamp.y); c.rotate(stamp.rot - 0.16); c.font = F(100, 900); const w = c.measureText(stamp.text).width + 44; c.strokeStyle = c.fillStyle = stamp.color; c.globalAlpha = 0.9; c.lineWidth = 11; c.strokeRect(-w / 2, -72, w, 144); c.lineWidth = 3; c.strokeRect(-w / 2 + 12, -60, w - 24, 120); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(stamp.text, 0, 5); c.restore(); }
    tex[i].needsUpdate = true;
  });
  return { spec, group, mesh, regions, cvs, redraw, dispose: () => { group.traverse((o) => { o.geometry?.dispose(); [o.material].flat().forEach((m) => m?.dispose?.()); }); tex.forEach((t) => t.dispose()); } };
}
export const same = (a, b) => a.face === b.face && Math.hypot(a.x - b.x, a.y - b.y) < 56;
export const hits = (m, r) => m.face === r.face && Math.hypot(m.x - r.x, m.y - r.y) < r.r + 26;
