/* logic.js — 검수 규칙, 근무일 구성, 상자 뽑기, 확신도 정산 (화면과 무관한 순수 함수) */
export const VERDICTS = ["pass", "repack", "return"];
// 파손 → 찍어야 할 도장. 여러 개면 더 무거운 쪽(반품 > 재포장)
export const DEFECTS = { dent: "repack", tear: "repack", tape: "repack", wet: "return", label: "return", shock: "return", seal: "return" };
export const TRAPS = ["print", "dtape", "shadow", "reuse", "redfree", "crooked"];
// 확신도 → [맞으면, 틀리면]. 셋 중 아무거나 찍으면(정답률 1/3) 60%의 기댓값이 0이 되고,
// 정답일 확률이 71%를 넘으면 80%가, 88%를 넘으면 95%가 유리해진다.
export const PAY = { 60: [60, -30], 80: [80, -80], 95: [95, -190] };
export const CONF = [60, 80, 95];
export const HIT = 15, WRONG_MARK = -10;

export const DAYS = [
  { n: 6, time: 120, target: 270, add: ["dent", "tear"], trap: "print" },
  { n: 7, time: 133, target: 350, add: ["tape"], trap: "dtape" },
  { n: 8, time: 144, target: 430, add: ["wet"], trap: "shadow" },
  { n: 8, time: 152, target: 450, add: ["label"], trap: "reuse" },
  { n: 9, time: 162, target: 530, add: ["shock"], trap: "redfree" },
  { n: 10, time: 170, target: 620, add: ["seal"], trap: "crooked" },
];
export const rulesOf = (day) => ({ d: DAYS.slice(0, day + 1).flatMap((x) => x.add), t: DAYS.slice(0, day + 1).map((x) => x.trap) });

export function rng(seed) { let a = seed >>> 0; const f = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; f.r = (lo, hi) => lo + f() * (hi - lo); f.i = (n) => Math.floor(f() * n); f.pick = (x) => x[f.i(x.length)]; f.mix = (x) => { x = [...x]; for (let i = x.length - 1; i > 0; i--) { const j = f.i(i + 1); [x[i], x[j]] = [x[j], x[i]]; } return x; }; return f; }

export const truth = (spec) => spec.d.reduce((v, k) => (VERDICTS.indexOf(DEFECTS[k]) > VERDICTS.indexOf(v) ? DEFECTS[k] : v), "pass");

const N_ITEMS = 10, N_CO = 6;
const slip = (R) => ({ zone: "ABCDEFGH"[R.i(8)] + "-" + (1 + R.i(9)), no: String(1000 + R.i(9000)), item: R.i(N_ITEMS) });
// 상자 하나: 파손(d)과 함정(t)을 정하면 나머지 모양은 씨앗으로 결정된다. day는 그날 보이는 부속(접수표·감지 스티커·봉인)을 정한다.
export function makeSpec(seed, day, d = [], t = []) {
  const R = rng(seed), label = slip(R), man = { ...label };
  if (d.includes("label")) { // 한 칸만 다르다. 마지막 날에는 숫자 두 개가 바뀐 것도 나온다
    const k = R.pick(["zone", "no", "item"]);
    if (k === "zone") { while (man.zone === label.zone) man.zone = slip(R).zone; }
    if (k === "item") man.item = (label.item + 1 + R.i(N_ITEMS - 1)) % N_ITEMS;
    if (k === "no") { const s = label.no; const sw = s[0] + s[2] + s[1] + s[3]; if (day >= 5 && sw !== s) man.no = sw; else while (man.no[1] === s[1]) man.no = slip(R).no; }
  }
  const sensor = day >= 4 && (d.includes("shock") || t.includes("redfree") || R() < 0.75);
  return { seed, day, d: [...d], t: [...t], size: [R.r(1.6, 1.9), R.r(1.0, 1.32), R.r(1.15, 1.45)], tone: R.i(4), co: R.i(N_CO), label, man, old: slip(R),
    sensor, red: d.includes("shock") || t.includes("redfree"), fragile: d.includes("shock") ? true : t.includes("redfree") ? false : day >= 4 && R() < 0.5, sealed: day >= 5 };
}
const clash = (d, t) => (d.includes("tape") && t.includes("dtape")) || (d.includes("wet") && t.includes("shadow")) || (d.includes("shock") && t.includes("redfree")) || (d.includes("seal") && t.includes("crooked"));

// 하루치 상자 구성: 새 파손은 꼭 두 번 이상, 새 함정도 두 번 이상, 통과·재포장·반품이 고르게
export function makeDay(day, seed, n = DAYS[day].n) {
  const R = rng(seed), { d: ds, t: ts } = rulesOf(day), cur = DAYS[day], old = ds.filter((x) => !cur.add.includes(x));
  const rep = ds.filter((x) => DEFECTS[x] === "repack"), ret = ds.filter((x) => DEFECTS[x] === "return");
  const nPass = Math.round(n * 0.36), plan = [];
  for (let i = 0; i < nPass; i++) plan.push({ d: [], t: i < 2 ? [cur.trap] : R() < 0.6 ? [R.pick(ts)] : [] });
  const must = cur.add.length > 1 ? cur.add : [cur.add[0], cur.add[0]];
  for (const k of must) plan.push({ d: [k], t: [] });
  while (plan.length < n) {
    const have = (v) => plan.filter((p) => p.d.length && truth(p) === v).length;
    const pool = ret.length && have("return") <= have("repack") ? ret : rep; let k = R.pick(pool); if (old.length && R() < 0.5) { const o = pool.filter((x) => old.includes(x)); if (o.length) k = R.pick(o); }
    const p = { d: [k], t: [] };
    if (day >= 2 && R() < 0.3) { const k2 = R.pick(ds.filter((x) => x !== k)); p.d.push(k2); }
    if (R() < 0.3) { const t = R.pick(ts); if (!clash(p.d, [t])) p.t.push(t); }
    plan.push(p);
  }
  const first = plan.splice(plan.findIndex((p) => p.d.length === 1 && p.d[0] === cur.add[0]), 1)[0]; // 첫 상자는 새 파손을 또렷하게
  first.t = [];
  return [first, ...R.mix(plan)].map((p) => makeSpec(1 + R.i(2 ** 30), day, p.d, p.t));
}
// 무한 근무: 뒤로 갈수록 파손과 함정이 겹친다
export function makeEndless(i, seed) {
  const R = rng(seed + i * 7919), { d: ds, t: ts } = rulesOf(5), hard = Math.min(1, i / 25), d = [], t = [];
  if (R() > 0.34) { d.push(R.pick(ds)); if (R() < 0.15 + hard * 0.25) d.push(R.pick(ds.filter((x) => x !== d[0]))); }
  if (R() < (d.length ? 0.3 : 0.6) + hard * 0.3) { const k = R.pick(ts); if (!clash(d, [k])) t.push(k); }
  return makeSpec(1 + R.i(2 ** 30), 5, d, t);
}
export const endlessGain = (i) => Math.max(6, 12 - i * 0.25);

// 도장 하나 정산. hits: 맞게 표시한 파손 수, wrong: 잘못 표시한 수, combo: 직전까지 연속 정답
export function settle(spec, verdict, conf, hits, wrong, combo) {
  const want = truth(spec), ok = verdict === want; let base = PAY[conf][ok ? 0 : 1];
  const bare = ok && want !== "pass" && !hits; if (bare) base /= 2; // 근거를 표시하지 않은 재포장·반품은 절반
  const mult = ok ? 1 + Math.min(combo, 5) * 0.1 : 1, marks = hits * HIT + wrong * WRONG_MARK;
  return { ok, want, bare, mult, marks, total: Math.round(base * mult) + marks };
}
// 확신도별 실제 정답률
export function calib(log) {
  const rows = CONF.map((c) => { const x = log.filter((l) => l.conf === c), k = x.filter((l) => l.ok).length; return { c, n: x.length, k, real: x.length ? Math.round((k / x.length) * 100) : null }; });
  const n = log.length, said = n ? log.reduce((a, l) => a + l.conf, 0) / n : 0, real = n ? (log.filter((l) => l.ok).length / n) * 100 : 0;
  return { rows, n, gap: Math.round(said - real), said: Math.round(said), real: Math.round(real) };
}
export function dayStars(day, g) {
  const bad = g.log.filter((l) => !l.ok), left = g.total - g.log.length;
  return [g.score >= DAYS[day].target, bad.length <= 1 && !left, !left && !bad.some((l) => l.conf === 95) && g.log.every((l) => l.found === l.need)];
}

// 데모 대결용 상자 여섯 개와 사전에 써 둔 AI 답변(실시간 응답 아님)
export const DEMO_DUEL = [
  { s: [4101, ["tear"], []], a: { verdict: "repack", confidence: 95, types: ["tear"], ko: "옆면 골판지가 벌어져 안쪽 골이 보입니다. 확실한 찢어짐이에요.", en: "The corrugated layer is split and the inner flutes show. A clear tear." } },
  { s: [4102, [], ["shadow"]], a: { verdict: "return", confidence: 80, types: ["wet"], ko: "윗부분에 어두운 얼룩이 보여 젖음으로 판단했습니다.", en: "I see a dark patch on the upper area, so I call it water damage." } },
  { s: [4103, ["label"], []], a: { verdict: "return", confidence: 95, types: ["label"], ko: "송장과 접수표의 한 칸이 서로 다릅니다.", en: "One field on the label does not match the manifest." } },
  { s: [4104, ["wet", "dent"], []], a: { verdict: "return", confidence: 80, types: ["wet"], ko: "바닥 쪽에서 번진 물자국이 있습니다. 가장자리가 진해요.", en: "Water has spread from the base, with a darker tide line at the edge." } },
  { s: [4105, [], ["redfree"]], a: { verdict: "return", confidence: 95, types: ["shock"], ko: "충격 감지 스티커가 빨갛게 변했습니다.", en: "The shock sensor has turned red." } },
  { s: [4106, ["seal"], ["print"]], a: { verdict: "return", confidence: 80, types: ["seal"], ko: "봉인 스티커가 두 쪽으로 갈라졌습니다.", en: "The seal sticker is split in two." } },
];
