
// ═════════════════════════ 탭 ② 지진파의 전파와 암영대 ═════════════════════════
const Q = { lat: 38.3, lon: 142.4, depth: 29, az: 0, core: true, showP: true, showS: true, full: false, whole: false, pre: 0 };
let Wv = null; const waveCache = {};
function calcWave(depth, core) {
  const key = depth + "|" + core; if (waveCache[key]) return waveCache[key];
  const S = mkShells(!core), rs = RE - depth, o = { S, rs, P: fan(S, "P", rs, !core), Sw: fan(S, "S", rs, !core), sh: shadow(S, rs, !core) };
  const tab = (rays, ph) => { const a = new Float32Array(361); for (let i = 0; i <= 360; i++) { const f = firstArr(rays, i / 2, ph); a[i] = f ? f.T : NaN; } return a; };
  o.tP = tab(o.P, ["P"]); o.tS = tab(o.Sw, ["S"]); o.tI = core ? tab(o.P, ["PKIKP"]) : null; o.tAny = tab(o.P, null);
  return (waveCache[key] = o);
}
function invTab(a, ts) { for (let i = 1; i <= 360; i++) { const x = a[i - 1], y = a[i]; if (isNaN(x) || isNaN(y)) continue; if ((x - ts) * (y - ts) <= 0 && x !== y) return (i - 1 + (ts - x) / (y - x)) / 2; } return null; }
function targetQuat() {
  const f = ll2v(Q.lat, Q.lon), q1 = new B.Quaternion(); B.Quaternion.FromUnitVectorsToRef(f, UPV, q1);
  return B.Quaternion.RotationAxis(UPV, Q.az * DEG).multiply(q1);
}
const hexC4 = (h, a) => { const c = C3.FromHexString(h); return new B.Color4(c.r, c.g, c.b, a); };
function rayLines(rays, type) {
  const lines = [], cols = [], T = [], hi = [];
  for (const ry of rays) for (const sd of [1, -1]) {
    const pts = [], cc = [], weak = ry.phase === "PKIKP" || ry.phase === "PKiKP";
    for (let i = 0; i < ry.r.length; i++) { const th = sd * ry.d[i], r = ry.r[i] * KM; pts.push(new V(r * Math.sin(th), r * Math.cos(th), -0.03));
      cc.push(hexC4(type === "S" ? CS : weak ? CI : ry.leg[i] > 0 || (i + 1 < ry.leg.length && ry.leg[i + 1] > 0) ? CK : CP, 0.1)); T.push(ry.t[i]); hi.push(weak ? 0.5 : 0.92); }
    lines.push(pts); cols.push(cc);
  }
  const m = B.MeshBuilder.CreateLineSystem("rays" + type, { lines, colors: cols, useVertexAlpha: true, updatable: true }, scene); m.isPickable = false;
  const col = new Float32Array(T.length * 4); cols.flat().forEach((c, i) => col.set([c.r, c.g, c.b, c.a], i * 4));
  return { m, T: Float32Array.from(T), hi: Float32Array.from(hi), col };
}
const STN = [[30, 1], [60, -1], [90, 1], [120, -1], [150, 1], [180, 1]];
const ST2 = [
  { n: "지진 발생", t0: 0, d: "진원에서 지진파가 사방으로 퍼져 나간다. 선 하나하나는 실제 속도 분포(PREM)로 계산한 <b>지진파의 경로</b>이고, 점은 지금 파가 와 있는 곳이다." },
  { n: "P파가 S파를 앞선다", t0: 0.4, d: "<b style='color:#5fe3ff'>P파</b>는 <b style='color:#ff6fb0'>S파</b>보다 약 1.8배 빠르다. 맨틀은 깊을수록 속도가 커서 경로가 <b>아래로 볼록하게 휘어</b> 지표로 되돌아온다." },
  { n: "P파가 외핵에서 꺾인다", t0: 4.3, d: "약 4분 뒤 P파가 깊이 2900 km의 <b>외핵</b>에 닿는다. 액체인 외핵에서는 P파 속도가 13.7 → 8.1 km/s로 급감하여 경로가 <b>안쪽(중심 쪽)으로 꺾인다</b>." },
  { n: "S파가 외핵에서 막힌다", t0: 7.8, d: "약 8분 뒤 S파도 외핵에 닿지만, 횡파인 S파는 <b>액체를 통과하지 못해</b> 여기서 사라진다." },
  { n: "P파 암영대", t0: 13.4, d: "맨틀만 지난 P파는 진앙 거리 약 <b>103°</b>까지만 닿는다. 외핵에서 꺾인 P파는 약 <b>142°</b> 이후에 나온다. 그 사이에는 P파가 직접 닿지 않는 <b>P파 암영대</b>가 생긴다." },
  { n: "핵을 지난 P파 도착", t0: 19, d: "약 20분 뒤 외핵과 내핵을 지난 P파가 지구 반대편에 도착한다. <b>내핵</b>(고체)을 지난 약한 P파(흰색)는 암영대 안에도 닿는다. 레만은 이것으로 내핵을 발견했다." },
  { n: "S파 암영대", t0: 24.5, d: "S파는 진앙 거리 약 <b>103°</b>까지만 도착한다. 그 너머 전체가 <b>S파 암영대</b>이며, 외핵이 액체라는 증거이다." }];
const ST2N = [
  { n: "지진 발생", t0: 0, d: "<b>가상의 지구</b>: 외핵 없이 고체 맨틀이 중심까지 이어진다고 가정했다. 지진파가 사방으로 퍼져 나간다." },
  { n: "P파가 S파를 앞선다", t0: 0.4, d: "깊을수록 속도가 커서 경로가 아래로 볼록하게 휜다. 여기까지는 실제 지구와 같다." },
  { n: "꺾이지 않고 지나간다", t0: 4.3, d: "속도가 급변하는 경계가 없으므로 P파는 크게 꺾이지 않고 깊은 곳을 그대로 지난다." },
  { n: "S파도 통과한다", t0: 7.8, d: "전체가 고체이므로 S파도 중심부를 통과한다." },
  { n: "암영대가 없다", t0: 13.4, d: "P파가 지표의 모든 곳에 도착한다. <b>암영대가 생기지 않는다</b>." },
  { n: "지구 반대편 도착", t0: 17, d: "P파가 지구 반대편(진앙 거리 180°)까지 도착했다." },
  { n: "S파도 모든 곳에", t0: 24.5, d: "S파도 모든 곳에 도착한다. 실제 지구에서 암영대가 관측된다는 사실이 <b>액체 외핵이 있다</b>는 증거이다." }];
function buildWave() {
  realReset(); const w = calcWave(Q.depth, Q.core); Wv = { w, q: targetQuat(), cut: new B.TransformNode("cut", scene), all: new B.TransformNode("all", scene), stn: [] };
  TABS.wave.stages = Q.core ? ST2 : ST2N; TABS.wave.dur = Q.core ? 27 : 32;
  const g = globeMesh(); g.rotationQuaternion = Wv.q.clone(); clipFront(g, () => !Q.whole); Wv.globe = g; dressGlobe(g, { clip: () => !Q.whole, spin: true, show: () => Q.whole });
  // 단면
  for (const [k, r0, r1, , hex] of LAYERS) {
    const core = k === "icore" || k === "ocore", m = ringSector("f" + k, r0 * KM, r1 * KM, 0, 2 * Math.PI, AX, UPV, !Q.core && core ? LAYERS[2][4] : hex, !Q.core && core ? "<b>가상의 맨틀</b> — 외핵이 없다고 가정한 지구. 고체 맨틀이 중심까지 이어지고 속도가 깊이에 따라 조금씩 늘어난다고 두었다." : INFO[k], 0.75, 1, { dim: 0.5, noCore: !Q.core });
    m.parent = Wv.cut;
  }
  if (Q.core) for (const r of [3480, 1221.5]) { const l = lineOf(circlePts(v3(0, 0, -1), 90, r * KM), "#ffffff", 0.35); l.position.z = -0.012; l.parent = Wv.cut; }
  const rim = lineOf(circlePts(v3(0, 0, -1), 90, RS), "#dfeaf5", 0.5); rim.position.z = -0.012; rim.parent = Wv.cut;
  // 광선
  Wv.LP = rayLines(w.P, "P"); Wv.LS = rayLines(w.Sw, "S"); Wv.LP.m.parent = Wv.cut; Wv.LS.m.parent = Wv.cut;
  Wv.hP = new Dyn(sphereM(6), w.P.length * 2, CP, null, UNLIT); Wv.hS = new Dyn(sphereM(6), w.Sw.length * 2, CS, null, UNLIT); Wv.hP.m.parent = Wv.cut; Wv.hS.m.parent = Wv.cut;
  Wv.aP = new Dyn(sphereM(6), w.P.length * 2, CP, null, UNLIT); Wv.aS = new Dyn(sphereM(6), w.Sw.length * 2, CS, null, UNLIT); Wv.aP.m.parent = Wv.cut; Wv.aS.m.parent = Wv.cut;
  w.P.forEach((ry, i) => { const c = rgbOf(ry.phase === "P" ? CP : ry.phase === "PKP" ? CK : CI); for (const k of [0, 1]) { Wv.hP.setCol(i * 2 + k, c); Wv.aP.setCol(i * 2 + k, c); } });
  Wv.hP.flush(true); Wv.aP.flush(true);
  // 암영대(단면 가장자리의 띠와 지표의 띠)
  Wv.sh = [];
  if (w.sh) {
    const { p1, p2, s1 } = w.sh, H = Math.PI / 2;
    for (const [a0, a1] of [[H - p2 * DEG, H - p1 * DEG], [H + p1 * DEG, H + p2 * DEG]]) { const m = ringSector("ps" + a0, RS + 0.42, RS + 0.7, a0, a1, AX, UPV, "#2f9fd0", INFO.pshadow, 0.9, 0.9); m.position.z = -0.01; m.parent = Wv.cut; Wv.sh.push([m, "P"]); }
    const ms = ringSector("ss", RS + 0.82, RS + 1.1, H + s1 * DEG, H + (360 - s1) * DEG, AX, UPV, "#d0508c", INFO.sshadow, 0.9, 0.9); ms.position.z = -0.01; ms.parent = Wv.cut; Wv.sh.push([ms, "S"]);
    const zp = zoneMesh("zp", p1, p2, RS * 1.006, "#2f9fd0", 0.5, INFO.pshadow), zs = zoneMesh("zs", s1, 180, RS * 1.012, "#d0508c", 0.33, INFO.sshadow);
    clipFront(zp, () => !Q.whole); clipFront(zs, () => !Q.whole); Wv.sh.push([zp, "P"], [zs, "S"]);
    tag(`P파 암영대 ${p1.toFixed(0)}°~${p2.toFixed(0)}°`, () => (!Q.whole && shK("P") > 0.5 ? v3((RS + 1.9) * Math.sin(((p1 + p2) / 2) * DEG), (RS + 1.3) * Math.cos(((p1 + p2) / 2) * DEG), 0) : null), "hot");
    tag(`S파 암영대 ${s1.toFixed(0)}°~180°`, () => (!Q.whole && shK("S") > 0.5 ? v3(0, -(RS + 1.6), 0) : null), "k");
  }
  // 진원·관측소
  const fo = B.MeshBuilder.CreateSphere("fo", { diameter: 0.3, segments: 12 }, scene); fo.material = M("#ffe04a", { e: 0.9 }); fo.position.set(0, w.rs * KM, -0.06); fo.metadata = { info: INFO.focus };
  tag(`★ 진앙 <small>(진원 깊이 ${Q.depth} km)</small>`, v3(0, RS + 0.75, 0), "na");
  STN.forEach(([dl, sd]) => {
    const p = v3(sd * RS * Math.sin(dl * DEG), RS * Math.cos(dl * DEG), -0.05), m = B.MeshBuilder.CreateSphere("st", { diameter: 0.26, segments: 10 }, scene); m.position.copyFrom(p); m.material = own("stm" + dl, "#f2f6fb", 0.5); m.metadata = { info: INFO.station };
    const fa = firstArr(w.P, dl, null), fs = firstArr(w.Sw, dl, null), o = { dl, m, tP: fa ? fa.T : null, ph: fa ? fa.phase : "", tS: fs ? fs.T : null };
    o.tag = tag("", () => (Q.whole ? null : p.scale(1 + (dl === 180 ? 0.07 : 0.05)).add(v3(sd * 0.9, dl === 180 ? -0.45 : 0, 0))), "val"); Wv.stn.push(o);
  });
  if (Q.core) { tag("맨틀", () => (Q.whole ? null : v3(-3.6, -3.4, 0)), "dim"); tag("외핵 (액체)", () => (Q.whole ? null : v3(-1.5, -1.7, 0)), "dim"); tag("내핵 (고체)", () => (Q.whole ? null : v3(0, 0, 0)), "dim");
    tag("S파는 액체를 통과하지 못한다", () => (!Q.whole && Q.showS && TL.t > 7.8 ? v3(0, 3480 * KM - 0.45, 0) : null), "k"); }
  else tag("가상의 지구: 핵이 없다", () => (Q.whole ? null : v3(0, 0, 0)), "dim");
  // 지구 전체 보기: 진앙 거리 눈금과 지표의 파면
  for (const dl of [30, 60, 90, 120, 150]) { const l = lineOf(circlePts(UPV, dl, RS * 1.003), "#ffffff", 0.28); l.parent = Wv.all; tag(dl + "°", () => (Q.whole && Math.cos(dl * DEG) * camera.position.y + Math.sin(dl * DEG) * Math.hypot(camera.position.x, camera.position.z) > RS ? v3(RS * 1.02 * Math.sin(dl * DEG) * Math.cos(camera.alpha), RS * 1.02 * Math.cos(dl * DEG), RS * 1.02 * Math.sin(dl * DEG) * Math.sin(camera.alpha)) : null), "dim val"); }
  Wv.ring = {}; for (const [k, hex] of [["P", CP], ["S", CS], ["I", CI]]) { const l = lineOf(circlePts(UPV, 90, 1), hex, 1); l.parent = Wv.all; Wv.ring[k] = l; }
  const ep = B.MeshBuilder.CreateSphere("ep", { diameter: 0.3 }, scene); ep.material = M("#ffe04a", { e: 0.9 }); ep.position.y = RS; ep.parent = Wv.all;
  setWhole(false, true);
}
function shK(kind) { if (!Wv.w.sh) return 0; const t = TL.t; return kind === "P" ? smooth(12.3, 14.2, t) : smooth(22.5, 25.5, t); }
function setWhole(anim, init) {
  Wv.cut.setEnabled(!Q.whole); Wv.all.setEnabled(Q.whole);
  if (!init && anim) camTo(v3(0, Q.whole ? 0 : 0.9, 0), Q.whole ? 27 : 33, Q.whole ? -Math.PI / 2 : -Math.PI / 2 - 0.45, Q.whole ? 0.85 : 1.42, 900);
}
function updWave(t, dt) {
  const ts = t * 60, w = Wv.w;
  B.Quaternion.SlerpToRef(Wv.globe.rotationQuaternion, targetQuat(), Math.min(1, dt * 5), Wv.globe.rotationQuaternion);
  Wv.LP.m.setEnabled(Q.showP); Wv.LS.m.setEnabled(Q.showS); Wv.hP.m.setEnabled(Q.showP); Wv.hS.m.setEnabled(Q.showS); Wv.aP.m.setEnabled(Q.showP); Wv.aS.m.setEnabled(Q.showS);
  if (!Q.whole && (ts !== Wv.lastTs || Q.full !== Wv.lastFull)) {
    Wv.lastTs = ts; Wv.lastFull = Q.full; const lo = Q.full ? 0.3 : 0.07;
    for (const L of [Wv.LP, Wv.LS]) { const c = L.col, T = L.T, hi = L.hi; for (let i = 0; i < T.length; i++) c[i * 4 + 3] = T[i] <= ts ? hi[i] : lo; L.m.updateVerticesData(B.VertexBuffer.ColorKind, c); }
    const P = new V();
    for (const [rays, hd, ar, off] of [[w.P, Wv.hP, Wv.aP, 0.14], [w.Sw, Wv.hS, Wv.aS, 0.28]]) {
      rays.forEach((ry, i) => {
        const n = ry.t.length, weak = ry.phase === "PKIKP" || ry.phase === "PKiKP";
        if (ts >= ry.T || ts <= 0) { hd.hide(i * 2); hd.hide(i * 2 + 1); }
        else { let k = ry._k || 0; if (ry.t[k] > ts) k = 0; while (k < n - 2 && ry.t[k + 1] < ts) k++; ry._k = k;
          const u = (ts - ry.t[k]) / Math.max(1e-6, ry.t[k + 1] - ry.t[k]), r = lerp(ry.r[k], ry.r[k + 1], u) * KM, th = lerp(ry.d[k], ry.d[k + 1], u), sz = weak ? 0.06 : 0.1;
          P.set(r * Math.sin(th), r * Math.cos(th), -0.05); hd.set(i * 2, P, null, sz); P.x = -P.x; hd.set(i * 2 + 1, P, null, sz); }
        if (ry.arrived && ts >= ry.T) { const th = ry.delta * DEG, R = RS + off, sz = weak ? 0.07 : 0.11; P.set(R * Math.sin(th), R * Math.cos(th), -0.04); ar.set(i * 2, P, null, sz); P.x = -P.x; ar.set(i * 2 + 1, P, null, sz); }
        else { ar.hide(i * 2); ar.hide(i * 2 + 1); }
      });
      hd.flush(); ar.flush();
    }
  }
  for (const [m, k] of Wv.sh) { const a = shK(k); m.setEnabled(a > 0.01); m.material.alpha = a * (m.name[0] === "z" ? (k === "P" ? 0.5 : 0.33) : 0.9); }
  // 관측소
  for (const s of Wv.stn) {
    const gotP = s.tP !== null && ts >= s.tP, gotS = s.tS !== null && ts >= s.tS; flash(s.m.material, gotP && ts - s.tP < 40 ? 1 : gotS && ts - s.tS < 40 ? 1 : 0, gotS && ts - s.tS < 40 ? CS : CP);
    let h = `<b>${s.dl}°</b>`;
    if (gotP) h += ` <span style="color:${CP}">P ${mmss(s.tP)}${s.ph !== "P" && Q.core ? " (핵 통과)" : ""}</span>`; else if (s.tP === null && t > 21) h += ` <span style="color:${CP}">P ✕</span>`;
    if (gotS) h += ` <span style="color:${CS}">S ${mmss(s.tS)}</span>`; else if (s.tS === null && Q.core && t > 25) h += ` <span style="color:${CS}">S ✕</span>`;
    if (s.html !== h) { s.tag.el.innerHTML = h; s.html = h; }
  }
  // 지표의 파면(지구 전체 보기)
  if (Q.whole) for (const [k, tb, on] of [["P", w.tP, Q.showP], ["S", w.tS, Q.showS], ["I", w.tI, Q.showP]]) {
    const l = Wv.ring[k], dl = tb && on ? invTab(tb, ts) : null; l.setEnabled(dl !== null);
    if (dl !== null) { const s = RS * 1.008 * Math.sin(dl * DEG); l.scaling.set(s, 1, s); l.position.y = RS * 1.008 * Math.cos(dl * DEG); l.alpha = k === "I" ? 0.5 : 1; }
  }
}
function graphWave(t) {
  const cv = $("graph"); if (!cv) return; const g = cv.getContext("2d"), W = cv.width, H = cv.height, w = Wv.w; g.clearRect(0, 0, W, H);
  const L = 62, R = W - 16, T = 20, Bm = H - 66;
  const ym = TABS.wave.dur, A = axes(g, W, H, L, R, T, Bm, 0, 180, 0, ym, [0, 30, 60, 90, 120, 150, [180, "180°"]], ym > 30 ? [0, 5, 10, 15, 20, 25, 30] : [0, 5, 10, 15, 20, 25], "진앙 거리", null);
  if (w.sh) { g.fillStyle = "rgba(47,159,208,.2)"; g.fillRect(A.X(w.sh.p1), T, A.X(w.sh.p2) - A.X(w.sh.p1), Bm - T); g.fillStyle = "rgba(208,80,140,.13)"; g.fillRect(A.X(w.sh.s1), T, A.X(180) - A.X(w.sh.s1), (Bm - T) * 0.12);
    g.font = "22px 'Noto Sans KR'"; g.textAlign = "center"; g.fillStyle = "#8fd3f0"; g.fillText("P파 암영대", A.X((w.sh.p1 + w.sh.p2) / 2), Bm - 12); g.fillStyle = "#f09ac0"; g.fillText("S파 암영대", A.X((w.sh.s1 + 180) / 2), T + 22); g.textAlign = "left"; }
  const ts = t * 60;
  const draw = (rays, colOf) => { for (let i = 1; i < rays.length; i++) { const a = rays[i - 1], b = rays[i]; if (!a.arrived || !b.arrived || a.phase !== b.phase || Math.abs(a.delta - b.delta) > 12) continue;
    const done = Math.max(a.T, b.T) <= ts; g.strokeStyle = colOf(a); g.globalAlpha = done ? 1 : 0.3; g.lineWidth = a.phase === "PKIKP" ? 2 : 3.5; g.beginPath(); g.moveTo(A.X(a.delta), A.Y(a.T / 60)); g.lineTo(A.X(b.delta), A.Y(b.T / 60)); g.stroke(); } g.globalAlpha = 1; };
  if (Q.showS) draw(w.Sw, () => CS); if (Q.showP) draw(w.P, (r) => (r.phase === "P" ? CP : r.phase === "PKP" ? CK : CI));
  g.font = "24px 'Noto Sans KR'"; g.fillStyle = CS; g.fillText("S파", A.X(50), A.Y(19.0)); g.fillStyle = CP; g.fillText("P파", A.X(64), A.Y(8.4));
  if (Q.core) { g.fillStyle = CK; g.fillText("외핵을 지난 P파", A.X(112), A.Y(22.9)); g.fillStyle = CI; g.fillText("내핵을 지난 P파(약함)", A.X(84), A.Y(16.6)); }
  g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 2; g.beginPath(); g.moveTo(L, A.Y(Math.min(t, ym))); g.lineTo(R, A.Y(Math.min(t, ym))); g.stroke();
  g.save(); g.translate(20, (T + Bm) / 2); g.rotate(-Math.PI / 2); g.textAlign = "center"; g.fillStyle = "#7c8ea4"; g.font = "22px 'Noto Sans KR'"; g.fillText("주행 시간 (분)", 0, 0); g.restore();
}
function redoWave() { rebuild(); buildPanel(); lastT = -1; }
function panelWave() {
  const w = calcWave(Q.depth, Q.core), sh = w.sh, on = (b) => (b ? ' class="on"' : "");
  return `<section class="card"><h2>지진파의 전파와 암영대</h2>
    <p>진원과 지구 중심을 지나는 평면으로 지구를 잘랐다. 경로는 깊이별 지진파 속도(PREM)와 <b>굴절 법칙</b>으로 계산한 것이다. 시간 막대의 1초가 실제 1분이다.</p>
    ${lg([[CP, "P파 (맨틀)"], [CK, "P파 (외핵 통과)"], [CI, "P파 (내핵 통과, 약함)"], [CS, "S파"]])}</section>
  <section class="card"><h3>실험 조건</h3>
    <div class="opts" id="q-pre"><span class="lab">지진 고르기</span>${QUAKES.map((q, i) => `<button type="button" data-i="${i}"${on(Q.pre === i)} title="${q.m}">${q.n}</button>`).join("")}</div>
    <label class="sld"><span>진앙 위도</span><input id="sl-lat" type="range" min="-80" max="80" step="0.5" value="${Q.lat}"><b id="v-lat"></b></label>
    <label class="sld"><span>진앙 경도</span><input id="sl-lon" type="range" min="-180" max="180" step="0.5" value="${Q.lon}"><b id="v-lon"></b></label>
    <label class="sld"><span>진원 깊이</span><input id="sl-dep" type="range" min="0" max="700" step="5" value="${Q.depth}"><b id="v-dep"></b></label>
    <label class="sld"><span>단면 방향</span><input id="sl-az" type="range" min="0" max="180" step="1" value="${Q.az}"><b id="v-az"></b></label>
    <div class="opts"><span class="lab">지구 모형</span><button type="button" id="tg-core1"${on(Q.core)}>실제 지구</button><button type="button" id="tg-core0"${on(!Q.core)}>외핵이 없다면</button></div>
    <div class="opts"><span class="lab">보기</span><button type="button" id="tg-P"${on(Q.showP)}>P파</button><button type="button" id="tg-S"${on(Q.showS)}>S파</button><button type="button" id="tg-full"${on(Q.full)}>전체 경로</button><button type="button" id="tg-whole"${on(Q.whole)}>지구 전체</button></div>
    <p style="font-size:12.5px">'지구 전체'에서는 지표의 파면과 암영대 띠를 본다. 이때 지구본을 누르면 그곳이 진앙이 된다.</p></section>
  <section class="card"><h3>암영대 — 계산값과 교과서 값</h3>
    ${sh ? `<table class="cmp pt"><tr><th></th><th>이 모형의 계산</th><th>교과서</th></tr>
      <tr><td>P파 암영대</td><td class="a">${sh.p1.toFixed(1)}° ~ ${sh.p2.toFixed(1)}°</td><td>약 103° ~ 142°</td></tr>
      <tr><td>S파 암영대</td><td class="b">${sh.s1.toFixed(1)}° ~ 180°</td><td>약 103° ~ 180°</td></tr>
      <tr><td>내핵을 지난 P파</td><td>약 ${Math.round(sh.df)}°부터</td><td>암영대 안(약 110°~)</td></tr></table>
      <p style="font-size:12.5px">계산값은 경로가 외핵을 스치는 한계를 구한 것이다. 실제 P파는 외핵 표면을 따라 조금 돌아 들어가므로(회절) 100° 너머까지 약하게 관측된다. 진원이 깊으면 경계가 조금 당겨진다.</p>`
      : `<p><b>암영대가 없다.</b> 속도가 급변하는 액체 층이 없으면 P파와 S파가 지표의 모든 곳에 도착한다.</p>`}</section>
  <section class="card"><h3>주시 곡선 (진앙 거리–주행 시간)</h3><canvas id="graph" class="gr" width="760" height="560"></canvas><p style="font-size:12.5px">위 경로들이 지표에 도착한 거리와 시간으로 그린 그래프이다. 가로 흰 선이 지금 시각이다.</p></section>
  ${stagesCard()}
  <section class="card"><h3>알아 두기</h3><ul>
    <li>지진파는 속도가 다른 층의 경계에서 <b>굴절</b>한다. 구형 지구에서는 r·sin i / v 가 경로를 따라 일정하다(i 는 경로와 반지름 방향이 이루는 각).</li>
    <li><b>S파 암영대</b> → 외핵은 액체이다. <b>P파 암영대</b> → 외핵에서 P파 속도가 급감한다. <b>암영대 안의 약한 P파</b> → 고체 내핵이 있다.</li>
    <li>단순화: 경계면에서의 반사파와 변환파(P↔S), 표면파, 회절은 그리지 않았다. 경로의 개수는 보기 좋게 고른 것이며 에너지의 분포가 아니다.</li></ul></section>
  ${selCard}`;
}
function bindWave() {
  const lab = () => { $("v-lat").textContent = (Q.lat >= 0 ? "북위 " : "남위 ") + Math.abs(Q.lat).toFixed(1) + "°"; $("v-lon").textContent = (Q.lon >= 0 ? "동경 " : "서경 ") + Math.abs(Q.lon).toFixed(1) + "°"; $("v-dep").textContent = Q.depth + " km"; $("v-az").textContent = Q.az + "°"; };
  lab();
  const unpre = () => { Q.pre = -1; $("q-pre").querySelectorAll("button").forEach((b) => b.classList.remove("on")); };
  $("sl-lat").oninput = (e) => { Q.lat = +e.target.value; unpre(); lab(); }; $("sl-lon").oninput = (e) => { Q.lon = +e.target.value; unpre(); lab(); };
  $("sl-az").oninput = (e) => { Q.az = +e.target.value; lab(); };
  $("sl-dep").oninput = (e) => { Q.depth = +e.target.value; lab(); }; $("sl-dep").onchange = () => { Q.pre = -1; redoWave(); };
  $("q-pre").querySelectorAll("button").forEach((b) => (b.onclick = () => { const q = QUAKES[+b.dataset.i], re = q.depth !== Q.depth; Q.pre = +b.dataset.i; Q.lat = q.lat; Q.lon = q.lon; Q.depth = q.depth; if (re) redoWave(); else { buildPanel(); } }));
  $("tg-core1").onclick = () => { if (!Q.core) { Q.core = true; redoWave(); } }; $("tg-core0").onclick = () => { if (Q.core) { Q.core = false; redoWave(); } };
  const tg = (id, key, f) => ($(id).onclick = (e) => { Q[key] = !Q[key]; e.currentTarget.classList.toggle("on", Q[key]); lastT = -1; if (f) f(); });
  tg("tg-P", "showP"); tg("tg-S", "showS"); tg("tg-full", "full"); tg("tg-whole", "whole", () => setWhole(true));
}
scene.onPointerObservable.add((pi) => {   // 지구 전체 보기에서 지구본을 누르면 그곳이 진앙
  if (pi.type !== B.PointerEventTypes.POINTERTAP || typeof tabK === "undefined" || tabK !== "wave" || !Wv || !Q.whole) return;
  const h = scene.pick(scene.pointerX, scene.pointerY, (m) => m === Wv.globe); if (!h || !h.hit) return;
  const inv = B.Matrix.Invert(Wv.globe.getWorldMatrix()), [lat, lon] = v2ll(V.TransformCoordinates(h.pickedPoint, inv));
  Q.lat = Math.round(clamp(lat, -80, 80) * 2) / 2; Q.lon = Math.round(lon * 2) / 2; Q.pre = -1; buildPanel();
});
