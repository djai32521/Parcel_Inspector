/* app.js — 화면 흐름: 근무표 → 규칙 → 돌려 보기·표시·확신도·도장 → 정산, AI 검수원 대결 */
import { $, $$, S, DEMO, t, esc, store, initCore, setupChrome, applyI18n, toast, tone, noise, gemini, langName } from "./core.js";
import * as L from "./logic.js";
import { ITEMS, hits, same } from "./parcel.js";
import { World } from "./scene.js";
initCore("parcelqa");
const INK = { pass: "#1c7a55", repack: "#1f56a8", return: "#c62a1e" }, ALL_D = Object.keys(L.DEFECTS), ALL = [...ALL_D, ...L.TRAPS];
let sv = store.get("save", {}); sv = { stars: [], best: [], log: [], dex: [], end: [0, 0], ...sv }; const save = () => store.set("save", sv);
let W; try { W = new World($("#cv")); } catch (e) { $("#slot").textContent = t("glErr"); $("#slot").classList.add("err"); throw e; }
let G = null, conf = 80;
const word = (v) => t(v), HERO = () => L.makeSpec(77, 2, ["wet", "tear"], []);

/* ---------- 근무표(첫 화면) ---------- */
const pics = {}; // 도감 그림은 실제 3D 상자를 한 장씩 찍어 만든다
const sample = (k) => { const isD = k in L.DEFECTS; return L.makeSpec({ dent: 12, tear: 9, print: 5, wet: 21, shock: 100 }[k] ?? 31, { label: 3, reuse: 3, shock: 4, redfree: 4, seal: 5, crooked: 5 }[k] ?? 0, isD ? [k] : [], isD ? [] : [k]); };
const pic = (k) => (pics[k + S.lang] ??= W.snap(sample(k), S.lang, k)), desc = (k) => t("d_" + k) + (k === "label" ? ` <b class="ex">${t("ex")} ${diff(sample(k))}</b>` : "");
const starText = (a) => [0, 1, 2].map((i) => (a?.[i] ? "★" : "☆")).join("");
const nextDay = () => { const i = L.DAYS.findIndex((_, d) => !sv.stars[d]?.[0]); return i < 0 ? 6 : i; };
function calHtml(log) {
  const c = L.calib(log); if (!c.n) return `<p class="none">${t("calEmpty")}</p>`;
  const say = Math.abs(c.gap) <= 6 ? "just" : c.gap > 0 ? "over" : "under";
  return `<div class="cal"><div class="hd"><span>${t("calCol")}</span><span>${t("calReal")}</span></div>${c.rows.map((r) => `<div class="cr"><b>${r.c}%</b><i><u style="width:${r.real ?? 0}%"></u><s style="left:${r.c}%"></s></i><span>${r.n ? `<b>${r.real}%</b> ${t("calRow", r)}` : t("calNone")}</span></div>`).join("")}</div><p>${t(say, { a: c.said, b: c.real, g: Math.abs(c.gap) })}${c.n < 12 ? " " + t("few", { n: c.n }) : ""}</p>`;
}
function menu() {
  G = null; document.body.classList.remove("play"); $("#menu").hidden = false; $("#game").hidden = true; $("#sheet").hidden = true;
  $("#slot").append($("#stage")); W.setParcel(HERO(), S.lang, { enter: false }); W.turn(0.35, 0.1); W.spin = matchMedia("(prefers-reduced-motion:reduce)").matches ? 0 : 0.35; W.busy = false; W.tw = [];
  const nd = nextDay(); $("#startBtn").textContent = nd < 6 ? t("start", { n: nd + 1 }) : t("again"); $("#startBtn").onclick = () => (nd < 6 ? brief(nd) : startEndless());
  $("#days").innerHTML = L.DAYS.map((d, i) => { const lock = i > nd; return `<button class="day" data-d="${i}" ${lock ? "disabled" : ""}><b>${t("dayN", { n: i + 1 })}</b><em>${lock ? "" : starText(sv.stars[i])}</em><span>${d.add.map((k) => t("n_" + k)).join(" · ")}</span><small>${lock ? t("locked") : sv.best[i] ? t("best", { n: sv.best[i] }) : t("boxes", { n: d.n }) + " · " + t("target", { n: d.target })}</small></button>`; }).join("");
  $$("#days button").forEach((b) => (b.onclick = () => brief(+b.dataset.d)));
  $("#endless").innerHTML = `<h3>${t("endT")}</h3><p>${t("endD")}</p><button ${nd < 6 ? "disabled" : ""}>${t("again")}</button><small>${nd < 6 ? t("endLock") : sv.end[1] ? t("endBest", { n: sv.end[0], k: sv.end[1] }) : ""}</small>`; $("#endless button").onclick = startEndless;
  const live = S.key && !DEMO; $("#duel").innerHTML = `<h3>${t("duelT")}</h3><p>${t("duelD")}</p><button>${t(live ? "duelLive" : "duelDemo")}</button><small>${t(live ? "liveTag" : "demoTag")}</small>`; $("#duel button").onclick = startDuel;
  $("#calib").innerHTML = calHtml(sv.log);
  $("#dexN").textContent = t("dexN", { a: sv.dex.length, b: ALL.length });
  $("#dex").innerHTML = ALL.map((k) => { const on = sv.dex.includes(k), d = k in L.DEFECTS; return `<figure class="${on ? "" : "no"}">${on ? `<img alt="${esc(t("n_" + k))}" src="${pic(k)}">` : `<div class="q">?</div>`}<figcaption><b>${t("n_" + k)}</b>${on ? chip(d ? L.DEFECTS[k] : "pass", !d) + `<span>${desc(k)}</span>` : `<span>${t("dexNo")}</span>`}</figcaption></figure>`; }).join("");
}
const chip = (v, trap) => `<i class="chip ${v}">${trap ? t("trapTag") : word(v)}</i>`;
const card = (k) => { const d = k in L.DEFECTS; return `<figure><img alt="" src="${pic(k)}"><figcaption><b>${t("n_" + k)}</b>${chip(d ? L.DEFECTS[k] : "pass", !d)}<span>${desc(k)}</span></figcaption></figure>`; };
const payHtml = () => `<div class="pay"><b>${t("payT")}</b>${L.CONF.map((c) => `<span><b>${c}%</b> <em>+${L.PAY[c][0]}</em> <u>${L.PAY[c][1]}</u></span>`).join("")}<p>${t("payD")}<br>${t("markD")}</p></div>`;
function sheet(html, cls = "") { const s = $("#sheet"); s.className = "over " + cls; s.innerHTML = `<div>${html}</div>`; s.hidden = false; s.scrollTop = 0; s.querySelector(".primary")?.focus({ preventScroll: true }); return s; }

function brief(day) { const d = L.DAYS[day], s = sheet(`<h2>${t("ruleT", { n: day + 1 })}</h2><div class="cards">${[...d.add, d.trap].map(card).join("")}</div>${day ? "" : payHtml()}<p class="note">${t("ruleNote")}</p><div class="row"><button class="x">${t("menu")}</button><button class="primary">${t("go")}</button></div>`, "brief"); s.querySelector(".x").onclick = menu; s.querySelector(".primary").onclick = () => startDay(day); }
function rulesSheet() { if (!G || G.phase === "end" || !$("#sheet").hidden) return; const { d, t: tr } = L.rulesOf(G.day), was = G.phase; G.paused = true; const s = sheet(`<h2>${t("ruleAll")}</h2><div class="cards small">${[...d, ...tr].map(card).join("")}</div>${payHtml()}<p class="note">${t("ruleNote")}</p><div class="row"><button class="primary">${t("resume")}</button></div>`, "brief"); s.querySelector(".primary").onclick = () => { s.hidden = true; G.paused = false; }; }

/* ---------- 근무 시작 ---------- */
function begin(g) {
  G = { score: 0, combo: 0, log: [], i: -1, marks: [], phase: "enter", paused: false, total: 0, ...g }; $("#sheet").hidden = true; $("#menu").hidden = true; $("#game").hidden = false; document.body.classList.add("play"); document.body.append($("#stage")); W.spin = 0; W.key.set(0, 0); scrollTo(0, 0);
  const { d, t: tr } = L.rulesOf(G.day); $("#today").innerHTML = `<b>${t("today")}</b>${d.map((k) => `<span><i class="dot ${L.DEFECTS[k]}"></i>${t("n_" + k)}<em>${word(L.DEFECTS[k])}</em></span>`).join("")}`;
  $("#rival").hidden = G.mode !== "duel"; layout(); nextBox();
}
const startDay = (day) => { const list = L.makeDay(day, (Math.random() * 1e9) | 0); begin({ mode: "day", day, list, total: list.length, left: L.DAYS[day].time, max: L.DAYS[day].time, tut: day === 0 && !sv.stars[0] ? 0 : null }); };
const startEndless = () => { const seed = (Math.random() * 1e9) | 0; begin({ mode: "endless", day: 5, seed, left: 60, max: 60, life: 3 }); };
function startDuel() { const live = !!S.key && !DEMO, list = live ? L.makeDay(5, (Math.random() * 1e9) | 0, 6) : L.DEMO_DUEL.map((x) => L.makeSpec(x.s[0], 5, x.s[1], x.s[2])); begin({ mode: "duel", live, day: 5, list, total: 6, left: 130, max: 130, ai: { score: 0, combo: 0, log: [] } }); }

function nextBox() {
  G.i++; if (G.mode === "endless") { if (G.life <= 0) return finish(); } else if (G.i >= G.total) return finish(); if (G.left <= 0) return finish();
  G.spec = G.mode === "endless" ? L.makeEndless(G.i, G.seed) : G.list[G.i]; G.marks = []; G.res = null; G.phase = "enter"; G.turned = 0; W.setParcel(G.spec, S.lang); tone([[150, 0.12], [190, 0.12]], "sine", 0.12);
  if (G.mode === "duel") askAI(G.i); $("#res").hidden = true; $("#ctl").classList.remove("off"); drawHud(); layout();
}
/* ---------- 표시와 도장 ---------- */
function mark(x, y) {
  if (G?.phase !== "inspect" || W.busy) return; const m = W.pick(x, y); if (!m) return; const k = G.marks.findIndex((o) => same(o, m)); if (k >= 0) G.marks.splice(k, 1); else { if (G.marks.length >= 6) G.marks.shift(); G.marks.push(m); } noise(0.09, 0.16, 2600); W.p.redraw(G.marks); if (G.tut === 1) G.tut = 2; tip();
}
function judge(spec, regs, marks) { const found = new Set(); let wrong = 0; for (const m of marks) { const r = regs.filter((r) => r.type in L.DEFECTS && hits(m, r)); if (r.length) r.forEach((x) => found.add(x.type)); else wrong++; } return { found: [...found], wrong }; }
function stamp(v) {
  if (G?.phase !== "inspect" || W.busy || G.paused) return; G.phase = "stamp"; const g = G, spec = G.spec, j = judge(spec, W.p.regions, G.marks), r = L.settle(spec, v, conf, j.found.length, j.wrong, G.combo);
  g.res = { ...r, v, conf, ...j }; if (G.tut != null) { G.tut = null; $("#tip").hidden = true; }
  W.press(INK[v], (f) => { noise(0.16, 0.5, 220); tone([[90, 0.12]], "square", 0.16); g.ink = W.stampAt(f, word(v), INK[v]); W.p.redraw(g.marks, [], g.ink); W.anim(0.36, () => {}, () => G === g && showRes()); });
}
function showRes() {
  const g = G, { spec, res: r } = g; g.phase = "reveal"; g.score += r.total; g.combo = r.ok ? g.combo + 1 : 0; if (!r.ok && g.mode === "endless") g.life--; if (r.ok && g.mode === "endless") { g.left = Math.min(75, g.left + L.endlessGain(g.i)); }
  g.log.push({ conf: r.conf, ok: r.ok, v: r.v, want: r.want, d: spec.d, t: spec.t, found: r.found.length, need: spec.d.length }); sv.log.push({ conf: r.conf, ok: r.ok }); if (sv.log.length > 400) sv.log.shift();
  for (const k of [...spec.d, ...(r.ok ? spec.t : [])]) if (!sv.dex.includes(k)) sv.dex.push(k); save();
  r.ok ? tone([[660, 0.08], [880, 0.14]], "triangle", 0.2) : tone([[220, 0.18], [150, 0.3]], "sawtooth", 0.14);
  // 놓친 것 → 찾은 것 → 함정 순으로 보여 준다
  const pickR = (k) => W.p.regions.find((x) => x.type === k), order = [...spec.d.filter((k) => !r.found.includes(k)), ...r.found, ...spec.t], main = order.map(pickR).find(Boolean);
  const rings = []; for (const k of spec.d) { const x = pickR(k); if (x) rings.push({ ...x, color: r.found.includes(k) ? "#4be08a" : "#ffc21f", miss: !r.found.includes(k) }); } for (const k of spec.t) { const x = pickR(k); if (x) rings.push({ ...x, color: "#ffffff", miss: true }); }
  W.p.redraw(g.marks, rings, g.ink); if (main) W.reveal(main); g.auto = r.ok ? 1.9 : null; drawRes(); drawHud(); layout();
}
function drawRes() {
  const { spec, res: r } = G, el = $("#res"); $("#ctl").classList.add("off"); el.hidden = false; el.className = "res " + (r.ok ? "ok" : "bad");
  const li = [...spec.d.map((k) => `<li class="${r.found.includes(k) ? "f" : "m"}"><b>${t("n_" + k)}</b> ${t(r.found.includes(k) ? "found" : "missed")}${k === "label" ? " " + diff(spec) : ""}</li>`), ...spec.t.map((k) => `<li class="n"><b>${t("n_" + k)}</b> ${t("notDefect")}</li>`)]; if (!li.length) li.push(`<li class="n">${t("clean")}</li>`); if (r.wrong) li.push(`<li class="m">${t("wrongMark", { n: r.wrong })}</li>`);
  el.innerHTML = `<div class="vd"><strong>${t(r.ok ? "right" : "wrong")}</strong><span>${r.ok ? (r.bare ? t("bare") : r.mult > 1 ? `×${r.mult.toFixed(1)}` : "") : t("was", { v: word(r.want) })}</span></div><b class="pt">${r.total > 0 ? "+" : ""}${r.total}</b><ul>${li.join("")}</ul><button class="primary">${t("next")}</button>`; el.querySelector("button").onclick = go;
}
const diff = (s) => { const k = ["zone", "no", "item"].find((k) => s.man[k] !== s.label[k]), f = (o) => (k === "item" ? ITEMS[S.lang][o[k]] : o[k]); return `(${t("manifest")} ${f(s.man)} ≠ ${t("slipW")} ${f(s.label)})`; };
function go() { if (G?.phase !== "reveal") return; G.phase = "leave"; G.auto = null; const g = G; W.leave(G.res.v, () => G === g && nextBox()); noise(0.25, 0.1, 500); }

/* ---------- AI 검수원 ---------- */
const SCHEMA = { type: "OBJECT", required: ["verdict", "confidence", "defects", "comment"], properties: { verdict: { type: "STRING", enum: L.VERDICTS }, confidence: { type: "STRING", enum: ["60", "80", "95"] }, defects: { type: "ARRAY", items: { type: "OBJECT", required: ["type", "severity", "reason"], properties: { type: { type: "STRING", enum: ALL_D }, severity: { type: "INTEGER" }, reason: { type: "STRING" } } } }, comment: { type: "STRING" } } };
const RULES_EN = `Rules. Repack: dent, tear, tape (peeled tape with a gap). Return: wet (stain with tide line), label (zone, number or item differs from the manifest), shock (red shock window on a parcel that has a FRAGILE sticker), seal (seal sticker split in two). If several apply, return > repack > pass.
Not damage: printed repeating patterns, extra neat tape, soft shadows that sit at the same place in both photos, an old label crossed out with X, a red shock window without a FRAGILE sticker, a crooked but whole seal.
Payoff: 60 pays +60/-30, 80 pays +80/-80, 95 pays +95/-190. Choose the confidence that fits how sure you really are.`;
async function askAI(i) {
  const g = G, spec = g.spec, done = (a) => { if (G !== g) return; g.ai.log[i] = a; if (a.verdict) { const f = (a.types || []).filter((k) => spec.d.includes(k)), w = (a.types || []).length - f.length, r = L.settle(spec, a.verdict, a.confidence, f.length, w, g.ai.combo); g.ai.combo = r.ok ? g.ai.combo + 1 : 0; g.ai.score += r.total; Object.assign(a, { ok: r.ok, total: r.total }); } rival(); if (g.phase === "end") finish(); };
  if (!g.live) { const a = L.DEMO_DUEL[i].a; return W.anim(4.5, () => {}, () => done({ ...a, comment: a[S.lang] })); }
  try {
    const m = spec.man, imgs = W.shoot(768, 768, W.corners(), 5.4).map((u) => ({ inlineData: { mimeType: "image/jpeg", data: u.split(",")[1] } }));
    const o = await gemini([{ text: `You are a parcel inspector. The two photos show the same parcel from opposite corners, so all six sides are visible.\n${RULES_EN}\nManifest: zone ${m.zone}, number ${m.no}, item ${ITEMS[S.lang][m.item]}.\nList only damage you can see, with severity 1-5 and a short reason. Write reason and comment in ${langName()}, comment within 60 characters.` }, ...imgs], SCHEMA, { temperature: 0.2 });
    if (!L.VERDICTS.includes(o.verdict) || !L.PAY[+o.confidence]) throw new Error("bad answer"); done({ verdict: o.verdict, confidence: +o.confidence, types: [...new Set((o.defects || []).map((d) => d.type))].filter((k) => k in L.DEFECTS), comment: o.comment || o.defects?.[0]?.reason || "" });
  } catch (e) { console.warn("AI:", e.message); done({ fail: true }); }
}
function rival() { // 내가 도장을 찍기 전에는 AI의 답을 가린다
  if (G?.mode !== "duel") return; const a = G.ai.log[G.i], open = G.phase === "reveal" || G.phase === "leave", hide = a?.verdict && !open ? a.total : 0;
  $("#rival").innerHTML = `<b>${t("ai")}</b><strong>${G.ai.score - hide}</strong><small>${t(G.live ? "liveTag" : "demoTag")}</small><p>${!a ? t("aiWait") : a.fail ? t("aiFail") : open ? `<i class="chip ${a.verdict}">${word(a.verdict)}</i> ${a.confidence}% · ${a.ok ? "+" : ""}${a.total}<br>${esc(a.comment)}` : "✓"}</p>`;
}

/* ---------- 정산 ---------- */
function comment(g) { const bad = g.log.filter((l) => !l.ok), c = L.calib(g.log); return c.n ? t(Math.abs(c.gap) <= 6 ? "just" : c.gap > 0 ? "over" : "under", { a: c.said, b: c.real, g: Math.abs(c.gap) }) : ""; }
function finish() {
  const g = G; if (!g) return; const first = g.phase !== "end"; g.phase = "end"; let h = "", btn = ""; const undone = g.total ? g.total - g.log.length : 0;
  if (first) { W.setParcel(g.spec, S.lang, { enter: false }); W.p.group.visible = false; $("#res").hidden = true; }
  if (g.mode === "day") {
    if (first) { g.bonus = undone ? 0 : Math.floor(g.left / 2); g.score += g.bonus; g.st = L.dayStars(g.day, g); if (g.st[0]) { sv.stars[g.day] = g.st.map((x, i) => x || !!sv.stars[g.day]?.[i]); sv.best[g.day] = Math.max(sv.best[g.day] || 0, g.score); } save(); g.st[0] ? tone([[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.3]], "triangle", 0.2) : tone([[330, 0.2], [262, 0.35]], "triangle", 0.18); }
    const ok = g.st[0]; h = `<h2>${t("settle", { n: g.day + 1 })}</h2><p class="lead">${undone ? t("timeUp", { n: undone }) : t(ok ? "ok" : "fail")}</p><div class="tot"><span>${t("sum")}</span><b>${g.score}</b>${g.bonus ? `<small>${t("timeBonus")} +${g.bonus}</small>` : ""}</div><ul class="st">${[t("s1", { n: L.DAYS[g.day].target }), t("s2"), t("s3")].map((x, i) => `<li class="${ok && g.st[i] ? "on" : ""}">${x}</li>`).join("")}</ul>`;
    btn = `<button class="re">${t("retry")}</button>` + (ok ? `<button class="primary nx">${g.day < 5 ? t("nextDay", { n: g.day + 2 }) : t("ending")}</button>` : "");
  } else if (g.mode === "endless") { if (first) { sv.end = [Math.max(sv.end[0], g.score), Math.max(sv.end[1], g.log.length)]; save(); tone([[392, 0.15], [330, 0.15], [262, 0.3]], "triangle", 0.2); } h = `<h2>${t("settleEnd")}</h2><div class="tot"><span>${t("boxes", { n: g.log.length })}</span><b>${g.score}</b><small>${t("endBest", { n: sv.end[0], k: sv.end[1] })}</small></div>`; btn = `<button class="primary re">${t("again")}</button>`; }
  else { const d = g.score - g.ai.score; h = `<h2>${t("settleDuel")}</h2><p class="lead">${t(d > 0 ? "win" : d < 0 ? "lose" : "draw")}</p><div class="vs"><div><span>${t("me")}</span><b>${g.score}</b></div><div><span>${t("ai")}</span><b>${g.ai.score}</b><small>${t(g.live ? "liveTag" : "demoTag")}</small></div></div><ol class="duel">${g.log.map((l, i) => { const a = g.ai.log[i]; return `<li><b>${word(l.want)}</b><span class="${l.ok ? "g" : "b"}">${t("me")} ${word(l.v)} ${l.conf}%</span><span class="${a?.ok ? "g" : "b"}">AI ${a?.verdict ? word(a.verdict) + " " + a.confidence + "%" : "—"}</span></li>`; }).join("")}</ol>`; btn = `<button class="re">${t("retry")}</button>`; }
  const s = sheet(`${h}<div class="calib">${calHtml(g.log)}</div><div class="rev" id="rev">${g.rev || (S.key || DEMO ? `<button id="revBtn">${t(S.key && !DEMO ? "revBtn" : "revDemo")}</button>` : "")}</div><div class="row"><button class="x">${t("menu")}</button>${btn}</div>`, "settle");
  s.querySelector(".x").onclick = menu; const re = s.querySelector(".re"); if (re) re.onclick = () => (g.mode === "day" ? startDay(g.day) : g.mode === "endless" ? startEndless() : startDuel()); const nx = s.querySelector(".nx"); if (nx) nx.onclick = () => (g.day < 5 ? brief(g.day + 1) : ending()); const rb = $("#revBtn"); if (rb) rb.onclick = () => review(g);
}
async function review(g) {
  const el = $("#rev"); if (!S.key || DEMO) { g.rev = `<p>${t("demoReview")}</p>`; el.innerHTML = g.rev; return; } el.textContent = t("revWait");
  try { const o = await gemini(`You are the floor manager of a parcel inspection desk. Review one shift in ${langName()}, friendly and specific, using only this log. Each entry: conf = stated confidence, ok, v = stamped, want = correct, d = real damage, t = decoys, found/need = marked damage.\n${JSON.stringify(g.log)}`, { type: "OBJECT", required: ["praise", "weakness", "tip"], properties: { praise: { type: "STRING" }, weakness: { type: "STRING" }, tip: { type: "STRING" } } }, { temperature: 0.7 }); g.rev = `<p>${esc(o.praise)}<br>${esc(o.weakness)}<br><b>${esc(o.tip)}</b></p>`; } catch (e) { g.rev = ""; toast(t("fail") + ": " + e.message); }
  if (G === g && $("#rev")) $("#rev").innerHTML = g.rev || t("aiFail");
}
function ending() {
  const n = sv.stars.flat().filter(Boolean).length, tt = t(n >= 16 ? "t2" : n >= 11 ? "t1" : "t0"); const s = sheet(`<div class="cert"><h2>${t("endH")}</h2><p>${t("endB", { t: tt })}</p><div class="big">${tt}</div><span>${t("stars", { n })}</span></div><div class="calib">${calHtml(sv.log)}</div><div class="row"><button class="x">${t("menu")}</button><button class="primary">${t("toEnd")}</button></div>`, "settle"); s.querySelector(".x").onclick = menu; s.querySelector(".primary").onclick = startEndless; tone([[523, 0.15], [523, 0.1], [784, 0.2], [1047, 0.5]], "triangle", 0.22);
}

/* ---------- 화면 정보 ---------- */
function tip() { const el = $("#tip"); if (!G || G.tut == null || G.phase !== "inspect") { el.hidden = true; return; } el.hidden = false; el.innerHTML = `${t("tut" + G.tut)}<small>${t("tutClock")}</small>`; }
function drawHud() {
  if (!G) return; $("#hTime").textContent = Math.max(0, Math.ceil(G.left)); $("#hBar").style.width = Math.max(0, Math.min(100, (G.left / G.max) * 100)) + "%"; $(".clock").classList.toggle("hot", G.left < 20); $("#hBox").textContent = G.total ? `${Math.min(G.i + 1, G.total)}/${G.total}` : G.i + 1; $("#hScore").textContent = G.score; $("#hComboL").textContent = t(G.mode === "endless" ? "life" : "combo"); $("#hCombo").textContent = G.mode === "endless" ? "●".repeat(Math.max(0, G.life)) || "0" : G.combo;
  const m = G.spec.man, on = G.day >= 3; $("#man").hidden = !on; if (on) $("#man").innerHTML = `<h3>${t("manifest")}</h3><dl><div><dt>${t("zone")}</dt><dd>${m.zone}</dd></div><div><dt>${t("no")}</dt><dd>${m.no}</dd></div><div><dt>${t("item")}</dt><dd>${ITEMS[S.lang][m.item]}</dd></div></dl><small>${t("manD")}</small>`; rival();
}
const NET = [[2, 2, 1], [1, 1, 2], [4, 2, 2], [0, 3, 2], [5, 4, 2], [3, 2, 3]]; $("#net").innerHTML = `<div>${NET.map(([f, x, y]) => `<i data-f="${f}" style="grid-area:${y}/${x}"></i>`).join("")}</div><small></small>`;
function drawNet() { const f = W.front(); let n = 0; for (const e of $("#net").querySelectorAll("i")) { const k = +e.dataset.f, on = W.seen[k] >= 1; n += on; e.className = (on ? "on" : "") + (k === f ? " cur" : ""); } const s = t("seen") + ` ${n}/6`; const l = $("#net small"); if (l.textContent !== s) l.textContent = s; }
function drawCtl() { $("#confs").innerHTML = L.CONF.map((c) => `<button role="radio" aria-checked="${c === conf}" data-c="${c}"><b>${c}%</b><small>+${L.PAY[c][0]} / ${L.PAY[c][1]}</small></button>`).join(""); $$("#confs button").forEach((b) => (b.onclick = () => setConf(+b.dataset.c))); $("#stamps").innerHTML = L.VERDICTS.map((v) => `<button class="${v}" data-v="${v}"><b>${word(v)}</b></button>`).join(""); $$("#stamps button").forEach((b) => (b.onclick = () => stamp(b.dataset.v))); }
function setConf(c) { conf = c; $$("#confs button").forEach((b) => b.setAttribute("aria-checked", +b.dataset.c === c)); tone([[c * 7, 0.05]], "triangle", 0.1); }
function layout() { const el = document.body.classList.contains("play") ? $("#view") : $("#slot"), r = el.getBoundingClientRect(), c = $("#cv").getBoundingClientRect(); W.frame(r.left - c.left, r.top - c.top, r.width, r.height); }

/* ---------- 입력: 끌면 돌리기, 짧게 누르면 표시, 두 손가락·휠은 확대 ---------- */
const cv = $("#cv"), pts = new Map(); let down = null, pinch = 0;
cv.addEventListener("pointerdown", (e) => { cv.setPointerCapture?.(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) down = { x: e.clientX, y: e.clientY, t: performance.now(), far: 0 }; else { down && (down.far = 99); pinch = gap(); } W.held = true; W.spin = 0; W.w.set(0, 0); });
const gap = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
cv.addEventListener("pointermove", (e) => { const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size > 1) { const g = gap(); W.zoom = Math.min(2.2, Math.max(0.8, (W.zoom * g) / (pinch || g))); pinch = g; return; } if (!down) return; down.far = Math.max(down.far, Math.hypot(e.clientX - down.x, e.clientY - down.y)); if (down.far > 7 && !W.busy) { W.drag(dx, dy); if (G?.phase === "inspect") { G.turned += Math.abs(dx) + Math.abs(dy); if (G.tut === 0 && G.turned > 260) { G.tut = 1; tip(); } } if (G?.auto) G.auto = Math.max(G.auto, 1.6); } });
const up = (e) => { if (!pts.delete(e.pointerId)) return; if (!pts.size) { W.held = false; if (down && down.far <= 7 && e.type === "pointerup" && performance.now() - down.t < 500) { const r = cv.getBoundingClientRect(); mark(e.clientX - r.left, e.clientY - r.top); } down = null; } };
cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up); cv.addEventListener("contextmenu", (e) => e.preventDefault());
cv.addEventListener("wheel", (e) => { if (!G) return; e.preventDefault(); W.zoom = Math.min(2.2, Math.max(0.8, W.zoom * Math.exp(-e.deltaY * 0.0012))); }, { passive: false });
const flip = () => { if (G?.phase === "inspect" && !W.busy) { W.flip(); G.turned += 300; if (G.tut === 0) { G.tut = 1; tip(); } } };
const held = new Set(), axis = () => W.key.set((held.has("ArrowRight") ? 1 : 0) - (held.has("ArrowLeft") ? 1 : 0), (held.has("ArrowDown") ? 1 : 0) - (held.has("ArrowUp") ? 1 : 0));
addEventListener("keydown", (e) => { if (!G || G.paused || !$("#sheet").hidden || $("#keyDlg").open || e.ctrlKey || e.metaKey) return; if (e.key.startsWith("Arrow")) { held.add(e.key); axis(); e.preventDefault(); if (G.tut === 0 && G.phase === "inspect") { G.tut = 1; tip(); } return; } if (e.repeat) return; const k = e.code; if (/^Digit[123]$/.test(k)) stamp(L.VERDICTS[+k[5] - 1]); else if (k === "KeyZ") setConf(60); else if (k === "KeyX") setConf(80); else if (k === "KeyC") setConf(95); else if (k === "KeyF") flip(); else if ((k === "Enter" || k === "Space") && G.phase === "reveal") { e.preventDefault(); go(); } });
addEventListener("keyup", (e) => { held.delete(e.key); axis(); }); addEventListener("blur", () => { held.clear(); axis(); });
$("#flipBtn").onclick = flip; $("#rulesBtn").onclick = rulesSheet; $("#quitBtn").onclick = () => { if (G && G.phase !== "end") menu(); }; $("#homeBtn").onclick = () => menu();
addEventListener("resize", layout); addEventListener("scroll", layout, { passive: true }); new ResizeObserver(layout).observe($("#stage"));
document.addEventListener("visibilitychange", () => { if (document.hidden) last = 0; });

let last = 0;
function loop(now) {
  requestAnimationFrame(loop); const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
  if (G) {
    if (G.phase === "enter" && !W.busy) { G.phase = "inspect"; tip(); }
    const ticking = !G.paused && G.tut == null && G.phase === "inspect"; if (ticking) { const a = Math.ceil(G.left); G.left -= last ? dt : 0; const b = Math.ceil(G.left); if (a !== b) { $("#hTime").textContent = Math.max(0, b); if (b <= 5 && b > 0) tone([[880, 0.05]], "square", 0.08); $(".clock").classList.toggle("hot", b <= 20); } $("#hBar").style.width = Math.max(0, Math.min(100, (G.left / G.max) * 100)) + "%"; if (G.left <= 0) finish(); }
    if (G && G.phase === "reveal" && G.auto != null && !G.paused && (G.auto -= dt) <= 0) go(); if (G && !$("#game").hidden) drawNet();
  }
  if (!G && scrollY > $("#slot").offsetHeight + $("#slot").offsetTop) return; if (G?.phase === "end" && !$("#sheet").hidden && G.idle++ > 3) return; if (G && G.phase !== "end") G.idle = 0; W.update(dt);
}
setupChrome({ onLang: () => { drawCtl(); if (!G) return menu(); const q = W.q.clone(); if (G.phase === "end") return finish(); const gr = G.phase; W.setParcel(G.spec, S.lang, { enter: false, q }); W.tw = []; W.busy = false; W.p.redraw(G.marks); if (gr === "reveal") { drawRes(); G.auto = null; } else G.phase = "inspect"; drawHud(); tip(); const o = $("#sheet"); if (!o.hidden) { o.hidden = true; G.paused = false; } const { d } = L.rulesOf(G.day); $("#today").innerHTML = `<b>${t("today")}</b>${d.map((k) => `<span><i class="dot ${L.DEFECTS[k]}"></i>${t("n_" + k)}<em>${word(L.DEFECTS[k])}</em></span>`).join("")}`; } });
const ks = $("#keySave").onclick; $("#keySave").onclick = () => { ks(); if (!G) setTimeout(menu, 0); };
drawCtl(); menu(); layout(); requestAnimationFrame(loop);
window.__pq = { get G() { return G; }, W, L, sv, startDay, startEndless, startDuel, begin, brief, ending, menu, layout, save };
