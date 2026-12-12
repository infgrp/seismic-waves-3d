
// ═════════════════════════ 탭 ③ P파와 S파 ═════════════════════════
const PS = { D: 84, liquid: false };
let S3 = null;
const VP3 = () => (PS.liquid ? 1.5 : 6.0), VS3 = () => (PS.liquid ? 0 : 3.5);
const TP3 = 2.4, NC3 = 3;
function wav(tau) { return tau <= 0 || tau >= NC3 * TP3 ? 0 : Math.sin((2 * Math.PI * tau) / TP3) * Math.sin((Math.PI * tau) / (NC3 * TP3)) ** 2; }
const ST3 = [{ n: "", t0: 0, d: "" }, { n: "", t0: 1.5, d: "" }, { n: "", t0: 14, d: "" }, { n: "", t0: 24, d: "" }];
function setStages3() {
  const tP = PS.D / VP3(), tS = PS.liquid ? tP + 4 : PS.D / VS3(), med = PS.liquid ? "액체(물)" : "고체(지각 암석)";
  ST3[0] = { n: "지진 발생", t0: 0, d: `왼쪽 진원에서 <b>P파</b>(위)와 <b>S파</b>(아래)가 동시에 출발한다. 매질은 <b>${med}</b>, 지진계까지의 거리는 ${PS.D} km이다.` };
  ST3[1] = { n: "P파(종파)가 앞서 간다", t0: 1.5, d: PS.liquid ? "P파는 매질이 <b>빽빽한 곳(빨강)과 성긴 곳(파랑)</b>이 번갈아 전달되는 종파로, 액체에서도 전달된다(물에서 약 1.5 km/s). S파는 옆으로 흔드는 힘을 액체가 전하지 못해 <b>진원 바로 옆에서 사라진다</b>." : "P파는 매질 입자가 <b>진행 방향과 나란하게</b> 진동하는 종파이다. S파는 <b>진행 방향에 수직으로</b> 진동하는 횡파이다. P파(6.0 km/s)가 S파(3.5 km/s)보다 빠르다." };
  ST3[2] = { n: "P파 도착", t0: tP, d: `${tP.toFixed(1)}초에 P파가 지진계에 먼저 도착한다. P는 Primary(첫 번째)의 머리글자이다. 진폭이 작다.` };
  ST3[3] = PS.liquid ? { n: "S파는 오지 않는다", t0: tS, d: "액체에서는 S파가 전달되지 않으므로 지진계에 <b>S파가 기록되지 않는다</b>. 외핵 너머에서 S파가 관측되지 않는 것과 같은 까닭이다." }
    : { n: "S파 도착", t0: tS, d: `${tS.toFixed(1)}초에 S파(Secondary)가 도착한다. 진폭이 더 크다. 두 도착 시각의 차 <b>PS시 = ${(tS - tP).toFixed(1)}초</b>는 진원 거리에 비례한다.` };
  TABS.ps.dur = Math.ceil(tS + (PS.liquid ? 6 : 9));
}
const NX3 = 64, NY3 = 5, NZ3 = 5, X0 = -15, XL = 30;
function buildPS() {
  realReset(); setStages3(); S3 = {};
  const n = NX3 * NY3 * NZ3; S3.p = new Dyn(sphereM(6), n, "#9fb4cc", INFO.ptl); S3.s = new Dyn(sphereM(6), n, "#9fb4cc", INFO.ptl);
  for (const [k, y] of [["p", 2.7], ["s", -2.7]]) {
    const pl = B.MeshBuilder.CreateBox("pl" + k, { width: 0.3, height: 2.6, depth: 2.6 }, scene); pl.material = M("#ffd24a", { e: 0.35 }); pl.position.set(X0 - 0.5, y, 0); pl.metadata = { info: INFO.src3 }; S3["pl" + k] = pl;
    const sm = B.MeshBuilder.CreateBox("sm" + k, { width: 0.7, height: 1.1, depth: 1.1 }, scene); sm.material = own("sm" + k, "#e8eef6", 0.25); sm.position.set(X0 + XL + 0.8, y, 0); sm.metadata = { info: INFO.seis }; S3["sm" + k] = sm;
    const fr = B.MeshBuilder.CreateBox("fr" + k, { width: XL + 0.6, height: 2.7, depth: 2.7 }, scene); fr.position.set(0, y, 0); fr.material = isReal() && !PS.liquid ? rockMat("ph_rock_face.jpg", 6, 0.3) : M(PS.liquid ? "#3d7fd0" : "#8f7a5c", { a: PS.liquid ? (isReal() ? 0.26 : 0.16) : 0.1, e: 0.3, s: PS.liquid ? 0.9 : 0.3 }); fr.isPickable = false;
    if (isReal()) { const sl = B.MeshBuilder.CreateBox("slab" + k, { width: XL + 2.4, height: 0.5, depth: 3.6 }, scene); sl.position.set(0.2, y - 1.72, 0); sl.material = rockMat("ph_dark_rock.jpg", 8); sl.isPickable = false; }
  }
  const ar = (y, hex) => { const t = tube([v3(-6, y, 0), v3(5, y, 0)], () => 0.07, M(hex, { e: 0.7 })), c = B.MeshBuilder.CreateCylinder("ah", { height: 0.6, diameterTop: 0, diameterBottom: 0.36 }, scene); c.material = M(hex, { e: 0.7 }); c.rotation.z = -Math.PI / 2; c.position.set(5.3, y, 0); c.isPickable = false; };
  ar(4.75, CP); ar(-0.65, CS);
  tag("P파 (종파)", v3(-13, 4.8, 0), "hot"); tag("S파 (횡파)", v3(-13, -0.6, 0), "k"); tag("진행 방향 →", v3(0, 5.25, 0), "dim"); tag("진행 방향 →", v3(0, -0.15, 0), "dim");
  tag("진동 방향 ↔ <small>(진행 방향과 나란함)</small>", () => S3.trP || null, "na"); tag(PS.liquid ? "액체: S파가 전달되지 않는다" : "진동 방향 ↕ <small>(진행 방향에 수직)</small>", () => S3.trS || null, "na");
  tag("진원", v3(X0 - 0.5, 0.95, 0), "dim"); tag("지진계", v3(X0 + XL + 0.8, 0.95, 0), "dim"); tag(PS.D + " km", v3(0, -4.6, 0), "dim val");
}
function updPS(t) {
  const P = new V(), vp = VP3(), vs = VS3(), base = rgbOf("#9fb4cc"), red = [1, 0.36, 0.3], blue = [0.3, 0.55, 1], pink = rgbOf(CS), yel = [1, 0.85, 0.3], col = [0, 0, 0];
  const mix = (a, b, k) => { col[0] = lerp(a[0], b[0], k); col[1] = lerp(a[1], b[1], k); col[2] = lerp(a[2], b[2], k); return col; };
  // 지금 파가 지나고 있는 줄을 따라가며 노란색으로 표시한다
  const tr = (v) => (v > 0 ? clamp(Math.round(((t - NC3 * TP3 * 0.5) * v) / PS.D * (NX3 - 1)), 2, NX3 - 3) : 3), ixP = tr(vp), ixS = tr(vs);
  let i = 0;
  for (let ix = 0; ix < NX3; ix++) {
    const x = X0 + (XL * ix) / (NX3 - 1), km = (PS.D * ix) / (NX3 - 1), tau = t - km / vp, u = wav(tau), du = wav(tau + 0.06) - wav(tau - 0.06);
    const us = vs > 0 ? wav(t - km / vs) : wav(t) * Math.exp(-(x - X0) / 0.35);
    for (let iy = 0; iy < NY3; iy++) for (let iz = 0; iz < NZ3; iz++, i++) {
      const y = (iy - 2) * 0.48, z = (iz - 2) * 0.48;
      P.set(x + 0.3 * u, 2.7 + y, z); S3.p.set(i, P, null, 0.26); S3.p.setCol(i, ix === ixP ? yel : du > 0 ? mix(base, red, clamp(du * 6)) : mix(base, blue, clamp(-du * 6)));
      P.set(x, -2.7 + y + 0.55 * us, z); S3.s.set(i, P, null, 0.26); S3.s.setCol(i, ix === ixS ? yel : mix(base, pink, clamp(Math.abs(us) * 1.4)));
    }
    if (ix === ixP) S3.trP = v3(x, 2.7 - 1.75, 0); if (ix === ixS) S3.trS = v3(x, -2.7 - 1.95, 0);
  }
  S3.p.flush(true); S3.s.flush(true);
  S3.plp.position.x = X0 - 0.5 + 0.3 * wav(t); S3.pls.position.y = -2.7 + 0.55 * wav(t);
  const aP = wav(t - PS.D / vp), aS = vs > 0 ? wav(t - PS.D / vs) : 0;
  S3.smp.position.x = X0 + XL + 0.8 + 0.3 * aP; S3.sms.position.y = -2.7 + 0.55 * aS; flash(S3.smp.material, Math.abs(aP), CP); flash(S3.sms.material, Math.abs(aS), CS);
}
function graphPS(t) {
  const cv = $("graph"); if (!cv) return; const g = cv.getContext("2d"), W = cv.width, H = cv.height; g.clearRect(0, 0, W, H);
  const dur = TABS.ps.dur, tP = PS.D / VP3(), tS = VS3() > 0 ? PS.D / VS3() : null, L = 30, R = W - 16, T = 30, Bm = H - 60, xt = []; for (let s = 0; s <= dur; s += dur > 40 ? 10 : 5) xt.push(s);
  const A = axes(g, W, H, L, R, T, Bm, 0, dur, -2.6, 2.6, xt, [], "시간 (초)", null);
  const f = (x) => 0.04 * Math.sin(x * 9.1) + 0.03 * Math.sin(x * 15.7 + 1) + 0.8 * wav(x - tP) + (tS ? 2.2 * wav(x - tS) : 0);
  g.strokeStyle = "rgba(255,255,255,.25)"; g.lineWidth = 1; g.beginPath(); g.moveTo(L, A.Y(0)); g.lineTo(R, A.Y(0)); g.stroke();
  curve(g, f, 0, Math.min(t, dur), A.X, A.Y, "#f2f4f8", 2.5, 700);
  g.font = "24px 'Noto Sans KR'"; g.textAlign = "center";
  if (t >= tP) { g.strokeStyle = CP; g.setLineDash([6, 5]); g.beginPath(); g.moveTo(A.X(tP), T); g.lineTo(A.X(tP), Bm); g.stroke(); g.fillStyle = CP; g.fillText("P파 도착", A.X(tP), T - 8); }
  if (tS && t >= tS) { g.strokeStyle = CS; g.beginPath(); g.moveTo(A.X(tS), T); g.lineTo(A.X(tS), Bm); g.stroke(); g.fillStyle = CS; g.fillText("S파 도착", A.X(tS), T - 8);
    g.setLineDash([]); g.strokeStyle = "#ffd24a"; g.lineWidth = 3; const y = Bm - 26; g.beginPath(); g.moveTo(A.X(tP), y); g.lineTo(A.X(tS), y); g.moveTo(A.X(tP), y - 8); g.lineTo(A.X(tP), y + 8); g.moveTo(A.X(tS), y - 8); g.lineTo(A.X(tS), y + 8); g.stroke(); g.fillStyle = "#ffd24a"; g.fillText(`PS시 ${(tS - tP).toFixed(1)}초`, A.X((tP + tS) / 2), y - 12); }
  g.setLineDash([]); g.textAlign = "left";
  const el = $("psout"); if (!el) return;
  el.innerHTML = PS.liquid ? (t >= tP ? "P파만 기록되었다. S파가 오지 않으므로 PS시를 구할 수 없다." : "기록을 기다리는 중…")
    : t >= tS ? `PS시 = ${tS.toFixed(1)} − ${tP.toFixed(1)} = <b>${(tS - tP).toFixed(1)}초</b><br>진원 거리 = PS시 × V<sub>P</sub>V<sub>S</sub> / (V<sub>P</sub> − V<sub>S</sub>) = ${(tS - tP).toFixed(1)} × 8.4 = <b>${((tS - tP) * 8.4).toFixed(0)} km</b>` : "S파가 도착하면 PS시로 진원 거리를 구한다.";
}
function panelPS() {
  const on = (b) => (b ? ' class="on"' : "");
  return `<section class="card"><h2>P파와 S파</h2><p>같은 매질 두 덩어리에 P파와 S파를 동시에 보낸다. 알갱이는 매질 입자이고, 노란 줄은 지금 파가 지나는 곳이다. 시간은 실제 시간(초)이다.</p>
    ${lg([["#ff5c4d", "빽빽한 곳"], ["#4d8cff", "성긴 곳"], [CS, "S파의 변위"], ["#ffd24a", "지금 파가 지나는 입자"]])}</section>
  <section class="card"><h3>실험 조건</h3>
    <div class="opts"><span class="lab">매질</span><button type="button" id="md0"${on(!PS.liquid)}>고체 (암석)</button><button type="button" id="md1"${on(PS.liquid)}>액체 (물)</button></div>
    <label class="sld"><span>진원 거리</span><input id="sl-D" type="range" min="42" max="126" step="7" value="${PS.D}"><b id="v-D">${PS.D} km</b></label></section>
  <section class="card"><h3>지진 기록</h3><canvas id="graph" class="gr" width="760" height="360"></canvas><p id="psout" style="color:var(--ink)"></p></section>
  ${stagesCard()}
  <section class="card"><h3>P파와 S파 비교</h3><table class="cmp pt"><tr><th></th><th style="color:${CP}">P파</th><th style="color:${CS}">S파</th></tr>
    <tr><td>파동의 종류</td><td>종파</td><td>횡파</td></tr><tr><td>진동 방향</td><td>진행 방향과 나란함</td><td>진행 방향에 수직</td></tr>
    <tr><td>속도 (지각)</td><td>약 5~8 km/s</td><td>약 3~4 km/s</td></tr><tr><td>도착 순서</td><td>첫 번째</td><td>두 번째</td></tr>
    <tr><td>진폭 · 피해</td><td>작다</td><td>크다</td></tr><tr><td>통과 매질</td><td>고체 · 액체 · 기체</td><td><b>고체만</b></td></tr></table>
    <ul><li>진원 거리 d, P파 속도 V<sub>P</sub>, S파 속도 V<sub>S</sub>일 때 PS시 = d/V<sub>S</sub> − d/V<sub>P</sub> 이므로 <b>d = PS시 × V<sub>P</sub>V<sub>S</sub> / (V<sub>P</sub> − V<sub>S</sub>)</b> 이다.</li>
    <li>이 실험에서는 V<sub>P</sub> = 6.0 km/s, V<sub>S</sub> = 3.5 km/s 로 두어 d = PS시 × 8.4 km/s 이다. 파의 모양과 진폭은 알아보기 쉽게 과장했다.</li></ul></section>${selCard}`;
}
function bindPS() {
  $("md0").onclick = () => { if (PS.liquid) { PS.liquid = false; rebuild(); TL.t = 0; setPlay(true); buildPanel(); } }; $("md1").onclick = () => { if (!PS.liquid) { PS.liquid = true; rebuild(); TL.t = 0; setPlay(true); buildPanel(); } };
  $("sl-D").oninput = (e) => { $("v-D").textContent = e.target.value + " km"; }; $("sl-D").onchange = (e) => { PS.D = +e.target.value; rebuild(); TL.t = 0; setPlay(true); buildPanel(); };
}

// ═════════════════════════ 탭 ④ 주시 곡선과 진앙 찾기 ═════════════════════════
const LC = { q: 0 };
let S4 = null;
const CITIES = [["서울", 37.57, 126.98], ["시드니", -33.87, 151.21], ["호놀룰루", 21.31, -157.86], ["뉴델리", 28.61, 77.21], ["앵커리지", 61.22, -149.9], ["로스앤젤레스", 34.05, -118.24], ["런던", 51.51, -0.13], ["케이프타운", -33.92, 18.42], ["멕시코시티", 19.43, -99.13], ["산티아고", -33.45, -70.67], ["리우데자네이루", -22.91, -43.17], ["모스크바", 55.76, 37.62], ["리마", -12.05, -77.04], ["부에노스아이레스", -34.6, -58.38], ["자카르타", -6.21, 106.85], ["카이로", 30.04, 31.24]];
const SCOL = ["#ffd24a", "#66e09a", "#c58cff"];
const ST4 = [
  { n: "지진 발생", t0: 0, d: "어딘가에서 지진이 일어났다. 세 관측소의 <b>지진 기록만으로</b> 진앙을 찾아보자." },
  { n: "P파·S파가 도착한다", t0: 0.4, d: "지표에서 <b style='color:#5fe3ff'>P파</b>와 <b style='color:#ff6fb0'>S파</b>가 도착하는 곳이 고리처럼 퍼져 나간다. 진앙에서 먼 관측소일수록 늦게 도착하고, P파와 S파의 간격이 벌어진다." },
  { n: "PS시를 읽는다", t0: 20, d: "각 지진 기록에서 P파와 S파가 도착한 시각의 차 <b>PS시</b>를 읽는다. PS시가 길수록 진앙에서 멀다." },
  { n: "주시 곡선으로 거리를 구한다", t0: 24, d: "주시 곡선에서 P파와 S파 곡선의 <b>세로 간격이 PS시와 같아지는 곳</b>을 찾으면 그 가로축 값이 진앙 거리이다." },
  { n: "세 원을 그린다", t0: 28, d: "각 관측소를 중심으로 진앙 거리를 반지름으로 하는 원을 그린다. 원 하나로는 방향을 알 수 없다." },
  { n: "진앙 결정", t0: 33, d: "<b>세 원이 만나는 한 점</b>이 진앙이다. 관측소가 세 곳 이상 있어야 진앙을 정할 수 있다." }];
function gcDist(a, b) { return Math.acos(clamp(V.Dot(a, b), -1, 1)) / DEG; }
function buildLocate() {
  const q = QUAKES[LC.q], w = calcWave(q.depth, true), e = ll2v(q.lat, q.lon);
  const cand = CITIES.map(([n, la, lo]) => ({ n, v: ll2v(la, lo) })).map((c) => ({ ...c, dl: gcDist(c.v, e) })).filter((c) => c.dl > 10 && c.dl < 64).sort((a, b) => a.dl - b.dl);
  // 방향이 서로 다른 세 곳을 고른다
  const pick = []; for (const c of cand) { const d = c.v.subtract(e.scale(V.Dot(c.v, e))).normalize(); if (pick.every((p) => V.Dot(p.d, d) < 0.45 && Math.abs(p.dl - c.dl) > 5)) pick.push({ ...c, d }); if (pick.length === 3) break; }
  for (const c of cand) { if (pick.length >= 3) break; if (!pick.find((p) => p.n === c.n)) pick.push(c); }
  const qr = viewQuat(q.lat, q.lon, 22);
  realReset(); const g = globeMesh(); g.rotationQuaternion = qr; g.metadata = { info: INFO.surf }; dressGlobe(g, { spin: true });
  const wv = (v) => { const o = new V(); v.rotateByQuaternionToRef(qr, o); return o; };
  S4 = { w, q, e: wv(e), st: pick.map((p, i) => { const f = Math.round(p.dl * 2), tP = w.tP[f], tS = w.tS[f]; return { ...p, w: wv(p.v), tP: lerp(w.tP[Math.floor(p.dl * 2)], w.tP[Math.ceil(p.dl * 2)], p.dl * 2 - Math.floor(p.dl * 2)), tS: lerp(w.tS[Math.floor(p.dl * 2)], w.tS[Math.ceil(p.dl * 2)], p.dl * 2 - Math.floor(p.dl * 2)), col: SCOL[i] }; }) };
  const tA = Math.max(...S4.st.map((s) => s.tS)) / 60; S4.tA = tA;
  [0, 0.4, tA + 0.8, tA + 4.5, tA + 8.5, tA + 13.5].forEach((x, i) => (ST4[i].t0 = x)); TABS.locate.dur = Math.ceil(tA + 17);
  S4.st.forEach((s, i) => { const m = B.MeshBuilder.CreateCylinder("stn", { height: 0.5, diameterTop: 0, diameterBottom: 0.3 }, scene); m.material = own("s4" + i, s.col, 0.5); m.position = s.w.scale(RS + 0.25); m.rotationQuaternion = upTo(s.w, new B.Quaternion()); m.metadata = { info: INFO.station };
    s.m = m; s.tag = tag("", () => s.w.scale(RS + 0.95), "val"); s.circ = lineOf(circlePts(s.w, 1, RS * 1.006), s.col, 1); });
  S4.rP = lineOf(circlePts(S4.e, 1, RS * 1.004), CP, 1); S4.rS = lineOf(circlePts(S4.e, 1, RS * 1.004), CS, 1);
  S4.ep = B.MeshBuilder.CreateSphere("ep", { diameter: 0.34 }, scene); S4.ep.material = M("#ffe04a", { e: 0.9 }); S4.ep.position = S4.e.scale(RS + 0.05); S4.ep.metadata = { info: INFO.focus };
  tag(`★ 진앙 — ${q.n} 지진`, () => (stageIdx(TL.t) === 5 ? S4.e.scale(RS + 0.8) : null), "na");
}
function setCircle(l, axis, dl, R) { B.MeshBuilder.CreateLines("ln", { points: circlePts(axis, Math.max(dl, 0.01), R), instance: l }); }
function updLocate(t) {
  const ts = t * 60, i = stageIdx(t), w = S4.w;
  for (const [l, tb] of [[S4.rP, w.tP], [S4.rS, w.tS]]) { const dl = i <= 1 ? invTab(tb, ts) : null; l.setEnabled(dl !== null && dl < 97); if (dl !== null) setCircle(l, S4.e, dl, RS * 1.004); }
  S4.ep.setEnabled(t < 1.2 || i === 5); if (t < 1.2) S4.ep.scaling.setAll(1 + 2 * bump(t, 0.3, 0.3)); else S4.ep.scaling.setAll(1 + 0.3 * Math.sin(t * 6));
  S4.st.forEach((s) => {
    const gp = ts >= s.tP, gs = ts >= s.tS; flash(s.m.material, gs && ts - s.tS < 50 ? 1 : gp && ts - s.tP < 50 ? 0.8 : 0, gs && ts - s.tS < 50 ? CS : CP);
    const k = i < 4 ? 0 : i === 4 ? smooth(ST4[4].t0, ST4[5].t0 - 0.8, t) : 1; s.circ.setEnabled(k > 0); if (k > 0 && k !== s.k) { setCircle(s.circ, s.w, s.dl * k, RS * 1.006); s.k = k; }
    let h = `<b style="color:${s.col}">${s.n}</b>`; if (i >= 2) h += ` PS시 ${mmss(s.tS - s.tP)}`; else if (gs) h += " P·S 도착"; else if (gp) h += " P 도착"; if (i >= 3) h += ` → <b>${s.dl.toFixed(0)}°</b>`;
    if (h !== s.html) { s.tag.el.innerHTML = h; s.html = h; }
  });
}
function seis4(s, x) { const tp = s.tP / 60, tsn = s.tS / 60, f = (tau, p, d) => (tau <= 0 ? 0 : Math.sin((2 * Math.PI * tau) / p) * Math.exp(-tau / d) * Math.min(1, tau / (p * 0.4))); return 0.05 * Math.sin(x * 23.1 + s.dl) + 0.04 * Math.sin(x * 37.7) + 0.45 * f(x - tp, 0.22, 0.9) + 1.0 * f(x - tsn, 0.34, 1.5); }
function graphLocate(t) {
  const cv = $("graph"); if (!cv) return; const g = cv.getContext("2d"), W = cv.width, H = cv.height, w = S4.w, i = stageIdx(t); g.clearRect(0, 0, W, H);
  const L = 62, R = W - 16, tm = Math.ceil(S4.tA + 2), X = (x) => L + ((R - L) * x) / tm;
  g.font = "25px 'Noto Sans KR'";
  S4.st.forEach((s, k) => {
    const y0 = 52 + k * 92; g.strokeStyle = "rgba(255,255,255,.15)"; g.lineWidth = 1; g.beginPath(); g.moveTo(L, y0); g.lineTo(R, y0); g.stroke();
    g.strokeStyle = s.col; g.lineWidth = 2; g.beginPath(); const xe = Math.min(t, tm); for (let j = 0; j <= 600; j++) { const x = (xe * j) / 600, y = y0 - 34 * seis4(s, x); j ? g.lineTo(X(x), y) : g.moveTo(X(x), y); } g.stroke();
    g.fillStyle = s.col; g.textAlign = "left"; g.fillText(s.n, L + 4, y0 - 26);
    if (i >= 2) { const a = X(s.tP / 60), b = X(s.tS / 60); g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.moveTo(a, y0 + 30); g.lineTo(b, y0 + 30); g.moveTo(a, y0 - 30); g.lineTo(a, y0 + 36); g.moveTo(b, y0 - 30); g.lineTo(b, y0 + 36); g.stroke(); g.fillStyle = "#fff"; g.textAlign = "center"; g.fillText("PS시 " + mmss(s.tS - s.tP), Math.max((a + b) / 2, L + 90), y0 + 54 > y0 + 44 ? y0 + 22 : y0); }
  });
  g.textAlign = "center"; g.fillStyle = "#7c8ea4"; for (let x = 0; x <= tm; x += 5) g.fillText(x + (x === 0 ? "" : "분"), X(x), 318);
  const T = 356, Bm = H - 64, A = axes(g, W, H, L, R, T, Bm, 0, 100, 0, 26, [0, 20, 40, 60, 80, [100, "100°"]], [0, 5, 10, 15, 20, 25], "진앙 거리", null);
  const cv2 = (tb, col) => { g.strokeStyle = col; g.lineWidth = 3.5; g.beginPath(); let f = true; for (let j = 0; j <= 196; j++) { if (isNaN(tb[j])) continue; f ? g.moveTo(A.X(j / 2), A.Y(tb[j] / 60)) : g.lineTo(A.X(j / 2), A.Y(tb[j] / 60)); f = false; } g.stroke(); };
  cv2(w.tP, CP); cv2(w.tS, CS); g.textAlign = "left"; g.fillStyle = CP; g.fillText("P파", A.X(80), A.Y(10.6)); g.fillStyle = CS; g.fillText("S파", A.X(70), A.Y(21.6)); g.fillStyle = "#7c8ea4"; g.fillText("주행 시간 (분)", L + 8, T + 18);
  if (i >= 3) S4.st.forEach((s) => { const k = clamp((t - ST4[3].t0) / 2.5), x = A.X(lerp(5, s.dl, smooth(0, 1, k))); g.strokeStyle = s.col; g.lineWidth = 5; g.beginPath(); const d = lerp(5, s.dl, smooth(0, 1, k)), f = Math.min(195, Math.round(d * 2)); g.moveTo(x, A.Y(w.tP[f] / 60)); g.lineTo(x, A.Y(w.tS[f] / 60)); g.stroke(); if (k >= 1) { g.fillStyle = s.col; g.textAlign = "center"; g.fillText(s.dl.toFixed(0) + "°", x, A.Y(w.tP[f] / 60) + 24); g.setLineDash([5, 5]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, A.Y(w.tP[f] / 60)); g.lineTo(x, Bm); g.stroke(); g.setLineDash([]); } });
  g.textAlign = "left";
  const tb = $("ltab"); if (tb) tb.innerHTML = `<tr><th>관측소</th><th>PS시</th><th>진앙 거리</th></tr>` + S4.st.map((s) => `<tr><td style="color:${s.col}"><b>${s.n}</b></td><td>${i >= 2 ? mmss(s.tS - s.tP) : "?"}</td><td>${i >= 3 ? `${s.dl.toFixed(1)}° (약 ${Math.round((s.dl * 111.19) / 10) * 10} km)` : "?"}</td></tr>`).join("");
}
function panelLocate() {
  return `<section class="card"><h2>주시 곡선과 진앙 찾기</h2><p>세 관측소의 지진 기록에서 <b>PS시</b>를 읽고, <b>주시 곡선</b>으로 진앙 거리를 구한 다음, 세 원의 교점으로 진앙을 찾는다. 도착 시각은 탭 ②와 같은 계산으로 구했다.</p>
    <div class="opts" id="lq"><span class="lab">지진 고르기</span>${QUAKES.slice(0, 4).map((q, i) => `<button type="button" data-i="${i}"${LC.q === i ? ' class="on"' : ""}>${q.n}</button>`).join("")}</div></section>
  <section class="card"><h3>지진 기록과 주시 곡선</h3><canvas id="graph" class="gr" width="760" height="760"></canvas>
    <table class="cmp pt" id="ltab"></table><p style="font-size:12.5px">위: 세 관측소의 지진 기록(모양은 예시, 도착 시각은 계산값). 아래: 주시 곡선. 색 막대의 길이가 그 관측소의 PS시이다.</p></section>
  ${stagesCard()}
  <section class="card"><h3>알아 두기</h3><ul><li>가까운 지진은 P파·S파 속도를 일정하다고 보고 <b>진원 거리 = PS시 × V<sub>P</sub>V<sub>S</sub>/(V<sub>P</sub> − V<sub>S</sub>)</b> 로 구한다(탭 ③). 먼 지진은 깊이에 따라 속도가 달라지므로 주시 곡선을 쓴다.</li>
    <li>지구는 둥글기 때문에 여기서는 지구본 위에 원(진앙 거리가 같은 점들)을 그렸다. 평면 지도에서는 세 원의 <b>공통 현의 교점</b>이 진앙이다.</li>
    <li>진앙 거리 1° 는 지표에서 약 111 km이다.</li></ul></section>${selCard}`;
}
function bindLocate() { $("lq").querySelectorAll("button").forEach((b) => (b.onclick = () => { LC.q = +b.dataset.i; rebuild(); TL.t = 0; setPlay(true); buildPanel(); })); }

// ═════════════════════════ 탭 목록 ═════════════════════════
const TABS = {
  struct: { name: "① 지구 내부 구조", unit: "s", build: buildStruct, update: updStruct, dur: 40, stages: ST1, noGlow: true, cam: CAM1[0], onStage: (i) => camTo(...CAM1[i]), graph: graphStruct,
    ui: (t, i) => hlRows("stab", i),
    panel: () => `<section class="card"><h2>지구 내부의 층상 구조</h2><p>실제 위성 사진을 입힌 지구에서 태평양 쪽 4분의 1을 잘라 냈다. 층의 두께는 <b>실제 비율</b>이다. 층을 누르면 설명이 나온다.</p>
      ${lg([["#c9b48e", "지각"], ["#d97e3e", "상부 맨틀"], ["#bf4630", "하부 맨틀"], ["#f0a020", "외핵"], ["#ffe07a", "내핵"]])}</section>
      <section class="card"><h3>깊이에 따른 지진파 속도와 밀도</h3><canvas id="graph" class="gr" width="760" height="520"></canvas><p style="font-size:12.5px">전 지구 평균 모형 PREM의 값으로 그린 그래프이다. 속도가 갑자기 변하는 깊이가 불연속면이다.</p></section>
      ${stagesCard()}
      <section class="card"><h3>층별 비교</h3><table class="cmp pt" id="stab"><tr><th>층</th><th>깊이 (km)</th><th>상태</th><th>밀도 (g/cm³)</th></tr>
        <tr data-s="1"><td>지각</td><td>0 ~ 5–35</td><td>고체</td><td>2.7 ~ 3.0</td></tr><tr data-s="2"><td>맨틀</td><td>~ 2900</td><td>고체</td><td>3.3 ~ 5.6</td></tr>
        <tr data-s="3"><td>외핵</td><td>2900 ~ 5100</td><td><b>액체</b></td><td>9.9 ~ 12.2</td></tr><tr data-s="4"><td>내핵</td><td>5100 ~ 6371</td><td>고체</td><td>12.8 ~ 13.1</td></tr></table>
        <ul><li>부피는 맨틀이 가장 크고(약 82 %), 밀도는 중심으로 갈수록 커진다.</li><li>지구 내부는 직접 볼 수 없으므로 <b>지진파가 휘고 사라지는 모습</b>으로 알아낸다. 탭 ②에서 확인한다.</li></ul></section>${selCard}` },
  wave: { name: "② 지진파의 전파와 암영대", unit: "분", build: buildWave, update: updWave, dur: 27, stages: ST2, noGlow: true, cam: [v3(0, 0.9, 0), 33, -Math.PI / 2 - 0.45, 1.42], graph: graphWave,
    meter: (t) => ["지진 발생 후", mmss(t * 60)], panel: panelWave, bind: bindWave },
  ps: { name: "③ P파와 S파", unit: "초", build: buildPS, update: updPS, dur: 33, stages: ST3, noGlow: true, cam: [v3(0.5, 0.6, 0), 35, -Math.PI / 2 - 0.25, 1.32], graph: graphPS, panel: panelPS, bind: bindPS },
  locate: { name: "④ 주시 곡선과 진앙 찾기", unit: "분", build: buildLocate, update: updLocate, dur: 40, stages: ST4, noGlow: true, cam: [v3(0, 0.6, 0), 26, -Math.PI / 2, 1.35], graph: graphLocate,
    meter: (t) => ["지진 발생 후", mmss(Math.min(t, S4 ? S4.tA + 0.8 : 99) * 60)], panel: panelLocate, bind: bindLocate },
};
