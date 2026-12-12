
// ═════════════════════════ ② 공용: 지구본·단면·설명 ═════════════════════════
const RS = 8, KM = RS / RE;   // 화면에서 지구 반지름 8
const CP = "#5fe3ff", CS = "#ff6fb0", CK = "#8dffc0", CI = "#e8f6ff";
const v3 = (x, y, z = 0) => new V(x, y, z);
const mmss = (sec) => { const n = Math.round(sec); return `${Math.floor(n / 60)}분 ${String(n % 60).padStart(2, "0")}초`; };
const INFO = {
  surf: "<b>지표</b> — 우리가 직접 볼 수 있는 곳은 여기까지다. 가장 깊은 시추공도 약 12 km로 지구 반지름(약 6400 km)의 0.2 %에 그친다. 그래서 지구 내부는 <b>지진파</b>로 조사한다.",
  crust: "<b>지각</b> (고체) — 지표에서 모호면까지. 대륙 지각은 평균 약 35 km(화강암질 암석, 밀도 약 2.7 g/cm³), 해양 지각은 약 5~8 km(현무암질 암석, 밀도 약 3.0 g/cm³)이다. 지구 부피의 1 %가 안 된다. 이 그림은 전 지구 평균 모형(PREM)의 값 24 km로 그렸다.",
  uman: "<b>상부 맨틀</b> (고체) — 모호면에서 깊이 약 660 km까지. 감람암질 암석으로 되어 있다. 깊이 약 100~400 km에는 부분 용융되어 지진파 속도가 줄어드는 <b>연약권(저속도층)</b>이 있고, 그 위의 단단한 부분(지각 + 최상부 맨틀)이 <b>암석권(판)</b>이다. 깊이 410 km, 660 km에서는 광물의 결정 구조가 바뀌어 속도가 계단처럼 늘어난다.",
  lman: "<b>하부 맨틀</b> (고체) — 깊이 약 660 km에서 2900 km까지. 맨틀 전체는 지구 부피의 약 82 %로 가장 큰 층이다. 밀도 약 4.4~5.6 g/cm³, 온도 약 2000~3500 ℃. 고체이지만 아주 천천히 대류한다. 깊을수록 압력이 커져 지진파가 빨라진다.",
  ocore: "<b>외핵</b> (액체) — 깊이 약 2900 km(구텐베르크면)에서 5100 km(레만면)까지. 철과 니켈이 녹아 있는 액체이다. 밀도 약 9.9~12.2 g/cm³, 온도 약 4000~5000 ℃. <b>S파가 통과하지 못하고 P파 속도가 13.7 → 8.1 km/s로 급감</b>한다. 액체 철의 대류가 지구 자기장을 만든다.",
  icore: "<b>내핵</b> (고체) — 깊이 약 5100 km에서 중심(6371 km)까지. 철과 니켈이 주성분이다. 온도는 약 5000~6000 ℃로 외핵보다 높지만 압력(약 330만~360만 기압)이 매우 커서 고체이다. 밀도 약 12.8~13.1 g/cm³. 레만면에서 P파 속도가 다시 늘어난다(10.4 → 11.0 km/s).",
  moho: "<b>모호로비치치 불연속면(모호면)</b> — 지각과 맨틀의 경계. P파 속도가 약 6~7 km/s에서 8 km/s로 갑자기 늘어난다. 1909년 모호로비치치가 발견했다.",
  cmb: "<b>구텐베르크 불연속면</b> — 맨틀과 외핵의 경계(깊이 약 2900 km). P파 속도가 급감하고 S파가 사라진다. 1914년 구텐베르크가 암영대로부터 깊이를 구했다.",
  icb: "<b>레만 불연속면</b> — 외핵과 내핵의 경계(깊이 약 5100 km). 1936년 레만이 P파 암영대 안에서 약한 P파가 관측되는 것으로부터 내핵을 발견했다.",
  focus: "<b>진원</b> — 지진이 처음 발생한 땅속의 지점. 진원 바로 위 지표의 지점이 <b>진앙</b>이다. 진원 깊이 70 km 미만은 천발 지진, 70~300 km는 중발 지진, 300 km 이상은 심발 지진이다.",
  pshadow: "<b>P파 암영대</b> — P파가 직접 도달하지 않는 지역. 맨틀만 지난 P파는 진앙 거리 약 103°까지 닿고, 외핵으로 들어간 P파는 안쪽으로 꺾여 약 142° 이후에야 나온다. 그 사이가 암영대이다.",
  sshadow: "<b>S파 암영대</b> — 진앙 거리 약 103° 이후의 모든 지역. S파는 횡파라서 액체인 외핵을 통과하지 못한다. 이것이 외핵이 액체라는 증거이다.",
  station: "<b>관측소</b> — 지진계로 지진파가 도착한 시각을 기록한다. 단면 가장자리의 숫자는 진앙에서 잰 각거리(진앙 거리)이다.",
  ptl: "<b>매질 입자</b> — 지진파가 지나갈 때 입자는 제자리에서 진동만 하고, 파동(에너지)만 앞으로 나아간다.",
  src3: "<b>진원(파원)</b> — 왼쪽 판이 흔들려 파동을 만든다. 위는 진행 방향으로 밀고 당겨 P파를, 아래는 진행 방향에 수직으로 흔들어 S파를 만든다.",
  seis: "<b>지진계</b> — 땅의 흔들림을 기록한다. P파가 먼저, S파가 나중에 도착하며 그 시간 차가 <b>PS시</b>이다.",
};
const LAYERS = [   // [key, 아래 r, 위 r, 밝은 색(구조), 어두운 색(단면)]
  ["icore", 0, 1221.5, "#ffe07a", "#8f7a3c"], ["ocore", 1221.5, 3480, "#f0a020", "#7a4f16"], ["lman", 3480, 5701, "#bf4630", "#4f2620"],
  ["uman", 5701, 6346.6, "#d97e3e", "#6b3d27"], ["crust", 6346.6, 6371, "#c9b48e", "#9c8a6c"]];
const ll2v = (lat, lon, R = 1) => { const a = lat * DEG, o = lon * DEG; return new V(R * Math.cos(a) * Math.sin(o), R * Math.sin(a), -R * Math.cos(a) * Math.cos(o)); };
const v2ll = (p) => { const n = p.normalizeToNew(); return [Math.asin(clamp(n.y, -1, 1)) / DEG, Math.atan2(n.x, -n.z) / DEG]; };
let earthTex = null;
function earthMat() {
  if (!earthTex) earthTex = texOf("4k_earth_daymap.jpg");
  if (isReal()) return realEarthMat();
  const m = new B.StandardMaterial("earth", scene);
  m.diffuseTexture = earthTex; m.emissiveTexture = earthTex; m.emissiveColor = new C3(0.45, 0.45, 0.45); earthTex.level = 1;
  m.specularColor = new C3(0.08, 0.08, 0.08); m.backFaceCulling = false; return m;
}
// 위도·경도 격자로 만든 지구본(경도 lonA~lonB 만). 본초 자오선이 −z(처음 카메라 쪽), 동쪽이 +x.
function globeMesh(lonA = -180, lonB = 180, R = RS, nLon = 144, nLat = 72) {
  const pos = [], nor = [], uv = [], idx = [];
  for (let j = 0; j <= nLat; j++) for (let i = 0; i <= nLon; i++) {
    const lat = -90 + (180 * j) / nLat, lon = lonA + ((lonB - lonA) * i) / nLon, p = ll2v(lat, lon);
    pos.push(p.x * R, p.y * R, p.z * R); nor.push(p.x, p.y, p.z); uv.push((((lon + 180) / 360) % 1 + 1) % 1 || (i === nLon && lon >= 180 ? 1 : 0), (lat + 90) / 180);
  }
  // 경도가 360°를 넘어가면 u 가 되감기므로 줄마다 이어지게 고친다
  for (let j = 0; j <= nLat; j++) for (let i = 0; i <= nLon; i++) uv[2 * (j * (nLon + 1) + i)] = (lonA + ((lonB - lonA) * i) / nLon + 180) / 360;
  for (let j = 0; j < nLat; j++) for (let i = 0; i < nLon; i++) { const a = j * (nLon + 1) + i, b = a + 1, c = a + nLon + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const m = new B.Mesh("globe", scene), vd = new B.VertexData(); vd.positions = pos; vd.normals = nor; vd.uvs = uv; vd.indices = idx; vd.applyToMesh(m);
  m.material = earthMat(); earthTex.wrapU = B.Texture.WRAP_ADDRESSMODE; return m;
}
// 평면 위의 고리 조각: 점 = r(cos a·ex + sin a·ey)
function ringSector(name, r0, r1, a0, a1, ex, ey, hex, info, e = 0.62, alpha = 1, real = null) {
  const n = Math.max(6, Math.round((150 * (a1 - a0)) / (2 * Math.PI))), pos = [], nor = [], idx = [], uvs = [], nv = V.Cross(ex, ey);
  for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n, c = Math.cos(a), s = Math.sin(a);
    for (const r of [r0, r1]) { pos.push((ex.x * c + ey.x * s) * r, (ex.y * c + ey.y * s) * r, (ex.z * c + ey.z * s) * r); nor.push(nv.x, nv.y, nv.z); uvs.push((c * r) / RS, (s * r) / RS); } }
  for (let i = 0; i < n; i++) { const k = 2 * i; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  const m = new B.Mesh(name, scene), vd = new B.VertexData(); vd.positions = pos; vd.normals = nor; vd.uvs = uvs; vd.indices = idx; vd.applyToMesh(m);
  if (real && isReal()) { m.material = secMat(real.dim, real.noCore); if (info) m.metadata = { info }; else m.isPickable = false; return m; }
  const mat = own("rs_" + name, hex, 1); mat.disableLighting = true; mat.backFaceCulling = false; mat.specularColor = new C3(0, 0, 0); if (alpha < 1) mat.alpha = alpha;
  m.material = mat; if (info) m.metadata = { info }; else m.isPickable = false; return m;
}
// 축(+Y) 둘레의 구면 띠(극각 th0~th1, 도)
function zoneMesh(name, th0, th1, R, hex, alpha, info) {
  const nT = Math.max(2, Math.round(Math.abs(th1 - th0) / 3)), nP = 96, pos = [], nor = [], idx = [];
  for (let j = 0; j <= nT; j++) for (let i = 0; i <= nP; i++) { const th = (th0 + ((th1 - th0) * j) / nT) * DEG, ph = (2 * Math.PI * i) / nP, x = Math.sin(th) * Math.cos(ph), y = Math.cos(th), z = Math.sin(th) * Math.sin(ph); pos.push(x * R, y * R, z * R); nor.push(x, y, z); }
  for (let j = 0; j < nT; j++) for (let i = 0; i < nP; i++) { const a = j * (nP + 1) + i, b = a + 1, c = a + nP + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const m = new B.Mesh(name, scene), vd = new B.VertexData(); vd.positions = pos; vd.normals = nor; vd.indices = idx; vd.applyToMesh(m);
  const mat = own("zn_" + name, hex, 0.7); mat.alpha = alpha; mat.backFaceCulling = false; mat.specularColor = new C3(0, 0, 0); m.material = mat;
  if (info) m.metadata = { info }; else m.isPickable = false; return m;
}
const CLIPZ = new B.Plane(0, 0, -1, 0);   // z < 0(카메라 쪽 절반)을 잘라 낸다
function clipFront(m, on = () => true) { m.onBeforeRenderObservable.add(() => { if (on()) scene.clipPlane = CLIPZ; }); m.onAfterRenderObservable.add(() => (scene.clipPlane = null)); }
function circlePts(axis, dl, R, n = 96) {   // 단위 벡터 axis 에서 각거리 dl(°)인 소원
  const u = V.Cross(axis, Math.abs(axis.y) < 0.9 ? UPV : AX).normalize(), w = V.Cross(axis, u), c = Math.cos(dl * DEG), s = Math.sin(dl * DEG), out = [];
  for (let i = 0; i <= n; i++) { const ph = (2 * Math.PI * i) / n, cp = Math.cos(ph), sp = Math.sin(ph); out.push(new V(R * (c * axis.x + s * (cp * u.x + sp * w.x)), R * (c * axis.y + s * (cp * u.y + sp * w.y)), R * (c * axis.z + s * (cp * u.z + sp * w.z)))); }
  return out;
}
function lineOf(pts, hex, alpha = 1) { const m = B.MeshBuilder.CreateLines("ln", { points: pts, updatable: true }, scene); m.color = C3.FromHexString(hex); m.alpha = alpha; m.isPickable = false; return m; }
// 위도 lat·경도 lon 인 곳이 카메라(−z) 쪽 고도 el 에 오고 북쪽이 위를 향하게 하는 회전
const viewQuat = (lat, lon, el) => B.Quaternion.RotationAxis(AX, (el - lat) * DEG).multiply(B.Quaternion.RotationAxis(UPV, lon * DEG));
const lg = (items) => `<div class="legend">${items.map(([c, n]) => `<span><i style="background:${c}"></i>${n}</span>`).join("")}</div>`;
function hlRows(id, i) { const el = $(id); if (!el) return; el.querySelectorAll("tr[data-s]").forEach((r) => r.classList.toggle("hl", r.dataset.s.split(",").includes(String(i)))); }
const QUAKES = [
  { n: "2011 동일본", lat: 38.3, lon: 142.4, depth: 29, m: "규모 9.0~9.1" }, { n: "2004 수마트라", lat: 3.3, lon: 95.9, depth: 30, m: "규모 9.1" },
  { n: "1960 칠레", lat: -38.1, lon: -73.4, depth: 25, m: "규모 9.5" }, { n: "2016 경주", lat: 35.76, lon: 129.19, depth: 15, m: "규모 5.8" },
  { n: "2013 오호츠크해(심발)", lat: 54.9, lon: 153.2, depth: 609, m: "규모 8.3" }];
// 깊이에 따른 값의 꺾은선(불연속면에서 끊어진다)
function profile(type, noCore) { const segs = []; for (const [a, b] of REG.slice().reverse()) { const s = []; for (let i = 0; i <= 24; i++) { const r = b - ((b - a) * i) / 24; s.push([RE - r, vAt(type, Math.max(r, 1e-6), i === 0, noCore)]); } s[24][1] = vAt(type, Math.max(a, 1e-6), false, noCore); segs.push(s); } return segs; }
function drawProfile(g, A, type, col, noCore, lw = 3.5) { g.strokeStyle = col; g.lineWidth = lw; g.lineJoin = "round"; g.beginPath(); let first = true; for (const s of profile(type, noCore)) for (const [d, v] of s) { first ? g.moveTo(A.X(d), A.Y(v)) : g.lineTo(A.X(d), A.Y(v)); first = false; } g.stroke(); }

// ═════════════════════════ 탭 ① 지구 내부 구조 ═════════════════════════
const W0 = 150;   // 잘라 낸 쐐기: 동경 150°~서경 120°(태평양)
let S1 = null;
const ST1 = [
  { n: "지구의 겉과 속", t0: 0, d: "지구의 반지름은 약 <b>6400 km</b>이다. 태평양 쪽 4분의 1을 잘라 속을 보았다. 지구 내부는 지진파의 속도가 갑자기 변하는 <b>불연속면</b>을 경계로 <b>지각 · 맨틀 · 외핵 · 내핵</b>으로 나눈다." },
  { n: "지각", t0: 6, d: "<b>지각</b>은 가장 바깥의 얇은 고체 층이다. 대륙 지각은 평균 약 35 km, 해양 지각은 약 5~8 km로, 실제 비율로 그리면 선처럼 얇다." },
  { n: "맨틀", t0: 12, d: "<b>맨틀</b>은 모호면에서 깊이 약 2900 km까지의 고체 층으로 지구 부피의 약 82 %를 차지한다. 깊을수록 지진파가 빨라진다. 상부 맨틀에는 부분 용융된 <b>연약권</b>이 있다." },
  { n: "외핵", t0: 19, d: "<b>외핵</b>은 깊이 약 2900~5100 km의 <b>액체</b> 층(철·니켈)이다. S파가 통과하지 못하고 P파 속도가 급감한다." },
  { n: "내핵", t0: 26, d: "<b>내핵</b>은 깊이 약 5100 km부터 중심까지의 <b>고체</b> 층이다. 온도는 가장 높지만 압력이 매우 커서 고체이다." },
  { n: "세 불연속면", t0: 33, d: "<b>모호면</b>(지각–맨틀), <b>구텐베르크면</b>(맨틀–외핵, 약 2900 km), <b>레만면</b>(외핵–내핵, 약 5100 km). 오른쪽 그래프에서 속도가 뚝 끊어지는 곳이다." }];
const A1 = (W0 + 45) * DEG - Math.PI / 2, T1 = v3(0, 1.1, 0);   // 모든 단계에서 잘라 낸 지구 전체가 보이게 하고 조금만 돌린다
const CAM1 = [[T1, 31, A1, 1.18], [T1, 31, A1 - 0.2, 1.2], [T1, 31, A1, 1.15], [T1, 31, A1 + 0.14, 1.22], [T1, 31, A1, 1.3], [T1, 31, A1 + 0.25, 1.2]];
const HL1 = [[], ["crust"], ["uman", "lman"], ["ocore"], ["icore"], []];
function buildStruct() {
  realReset(); S1 = { mats: {}, lines: [] };
  const g = globeMesh(W0 + 90, W0 + 360); g.metadata = { info: INFO.surf }; dressGlobe(g, { lonA: W0 + 90, lonB: W0 + 360 });
  for (const lon of [W0, W0 + 90]) {
    const ex = ll2v(0, lon), ey = UPV.clone();
    for (const [k, r0, r1, hex] of LAYERS) { const m = ringSector(k + lon, r0 * KM, r1 * KM, -Math.PI / 2, Math.PI / 2, ex, ey, hex, INFO[k], 0.6, 1, { dim: 1 }); (S1.mats[k] = S1.mats[k] || []).push(m.material); }
    // 불연속면 선
    for (const [r, key] of [[6346.6, "moho"], [3480, "cmb"], [1221.5, "icb"]]) { const pts = []; for (let i = 0; i <= 64; i++) { const a = -Math.PI / 2 + (Math.PI * i) / 64; pts.push(ex.scale(Math.cos(a) * r * KM * 1.001).add(ey.scale(Math.sin(a) * r * KM * 1.001)).add(V.Cross(ey, ex).scale(lon === W0 ? -0.01 : 0.01))); } const l = lineOf(pts, "#ffffff", 0.0); S1.lines.push(l); }
  }
  const ic = B.MeshBuilder.CreateSphere("icb", { diameter: 2 * 1221.5 * KM, segments: 32 }, scene); ic.material = isReal() ? secMat(1) : own("icS", "#ffe07a", 0.6); ic.metadata = { info: INFO.icore }; S1.mats.icore.push(ic.material);
  const dir = (lon, el, r) => ll2v(el, lon, r * KM), mid = W0 + 45;
  tag("지각 <small>5~35 km · 실제 비율로는 선처럼 얇다</small>", () => (stageIdx(TL.t) === 1 || stageIdx(TL.t) === 0 ? dir(W0, 38, 6420) : null), "hot");
  tag("상부 맨틀 <small>~660 km</small>", dir(W0, 52, 6020), ""); tag("하부 맨틀 <small>~2900 km</small>", dir(W0, 24, 4600), "");
  tag("외핵 (액체)", dir(W0, -14, 2400), "na"); tag("내핵 (고체)", () => ll2v(32, mid, 1500 * KM), "na");
  tag("모호면", () => (stageIdx(TL.t) === 5 || stageIdx(TL.t) === 1 ? dir(W0 + 90, -16, 6346) : null), "hot");
  tag("구텐베르크면 · 2900 km", () => (stageIdx(TL.t) >= 3 ? dir(W0 + 90, -16, 3480) : null), "hot");
  tag("레만면 · 5100 km", () => (stageIdx(TL.t) >= 4 ? dir(W0 + 90, -16, 1221.5) : null), "hot");
  tag("반지름 약 6400 km", () => (stageIdx(TL.t) === 0 ? ll2v(-30, mid, 4200 * KM) : null), "dim");
}
function updStruct(t) {
  const i = stageIdx(t), pulse = 0.22 + 0.18 * Math.sin(t * 4);
  for (const [k] of LAYERS) for (const m of S1.mats[k]) hl(m, HL1[i].includes(k) ? pulse * (isReal() ? 0.7 : 1) : 0);
  S1.lines.forEach((l) => (l.alpha = i === 5 ? 0.6 + 0.4 * Math.sin(t * 5) : 0.25));
}
function graphStruct(t) {
  const cv = $("graph"); if (!cv) return; const g = cv.getContext("2d"), W = cv.width, H = cv.height; g.clearRect(0, 0, W, H);
  const i = stageIdx(t), L = 62, R = W - 16, T = 40, Bm = H - 70;
  const A = axes(g, W, H, L, R, T, Bm, 0, 6371, 0, 14, [[0, "0"], [2000, "2000"], [4000, "4000"], [6371, "6371 km"]], [0, 2, 4, 6, 8, 10, 12, 14], "깊이", null);
  const band = { 1: [0, 24.4], 2: [24.4, 2891], 3: [2891, 5149.5], 4: [5149.5, 6371] }[i];
  if (band) { g.fillStyle = "rgba(127,231,255,.13)"; g.fillRect(A.X(band[0]) - (i === 1 ? 3 : 0), T, Math.max(6, A.X(band[1]) - A.X(band[0])), Bm - T); }
  g.setLineDash([7, 6]); g.lineWidth = 1.5; g.font = "22px 'Noto Sans KR'"; g.textAlign = "center";
  for (const [d, n] of [[24.4, "모호면"], [2891, "구텐베르크면"], [5149.5, "레만면"]]) { g.strokeStyle = i === 5 ? "#fff" : "rgba(255,255,255,.4)"; g.beginPath(); g.moveTo(A.X(d), T); g.lineTo(A.X(d), Bm); g.stroke(); g.fillStyle = i === 5 ? "#fff" : "#a9b9cc"; g.fillText(n, Math.max(A.X(d), L + 34), T - 10); }
  g.setLineDash([]); g.textAlign = "left";
  drawProfile(g, A, "rho", "#c9b48e", false, 2.5); drawProfile(g, A, "P", CP); drawProfile(g, A, "S", CS);
  g.font = "25px 'Noto Sans KR'"; g.fillStyle = CP; g.fillText("P파 속도 (km/s)", A.X(520), A.Y(13.0)); g.fillStyle = CS; g.fillText("S파 속도 (km/s)", A.X(520), A.Y(4.6)); g.fillStyle = "#c9b48e"; g.fillText("밀도 (g/cm³)", A.X(3300), A.Y(13.1));
  g.fillStyle = CS; g.fillText("S파 없음 (액체)", A.X(3050), A.Y(0.6));
  g.fillStyle = "#7c8ea4"; g.font = "22px 'Noto Sans KR'"; for (const [d0, d1, n] of [[24, 2891, "맨틀"], [2891, 5150, "외핵"], [5150, 6371, "내핵"]]) { g.textAlign = "center"; g.fillText(n, A.X((d0 + d1) / 2), Bm + 56); } g.textAlign = "left";
}
