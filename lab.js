// ═════════════════════════ 지진파 실험실 — ① 지구 모형과 광선 추적 ═════════════════════════
// PREM(Dziewonski & Anderson, 1981)의 등방성 근사 다항식. x = r / 6371 km. 바다층(3 km)은 상부 지각으로 바꿨다.
const RE = 6371, R_CMB = 3480, R_ICB = 1221.5;
const REG = [   // [아래 r, 위 r, Vp 계수, Vs 계수, 밀도 계수]
  [0, 1221.5, [11.2622, 0, -6.364], [3.6678, 0, -4.4475], [13.0885, 0, -8.8381]],
  [1221.5, 3480, [11.0487, -4.0362, 4.8023, -13.5732], [0], [12.5815, -1.2638, -3.6426, -5.5281]],
  [3480, 3630, [15.3891, -5.3181, 5.5242, -2.5514], [6.9254, 1.4672, -2.0834, 0.9783], [7.9565, -6.4761, 5.5283, -3.0807]],
  [3630, 5600, [24.952, -40.4673, 51.4832, -26.6419], [11.1671, -13.7818, 17.4575, -9.2777], [7.9565, -6.4761, 5.5283, -3.0807]],
  [5600, 5701, [29.2766, -23.6027, 5.5242, -2.5514], [22.3459, -17.2473, -2.0834, 0.9783], [7.9565, -6.4761, 5.5283, -3.0807]],
  [5701, 5771, [19.0957, -9.8672], [9.9839, -4.9324], [5.3197, -1.4836]],
  [5771, 5971, [39.7027, -32.6166], [22.3512, -18.5856], [11.2494, -8.0298]],
  [5971, 6151, [20.3926, -12.2569], [8.9496, -4.4597], [7.1089, -3.8045]],
  [6151, 6346.6, [4.1875, 3.9382], [2.1519, 2.3481], [2.691, 0.6924]],
  [6346.6, 6356, [6.8], [3.9], [2.9]],
  [6356, 6371, [5.8], [3.2], [2.6]],
];
const poly = (c, r) => { const x = r / RE; let s = 0; for (let i = c.length - 1; i >= 0; i--) s = s * x + c[i]; return s; };
const regOf = (r, below) => { for (let i = 0; i < REG.length; i++) if (below ? r <= REG[i][1] : r < REG[i][1]) return i; return REG.length - 1; };
// 깊이에 따른 값(그래프용). side: 경계에서 아래쪽(true)·위쪽(false)
function vAt(type, r, below, noCore) {
  const k = regOf(r, below);
  if (noCore && k < 2) { const c = REG[2], v = poly(c[type === "P" ? 2 : 3], R_CMB); return v * (1 + 0.1 * (1 - r / R_CMB)); }   // 가상: 핵이 없고 맨틀이 중심까지 이어진다
  return type === "rho" ? poly(REG[k][4], r) : poly(REG[k][type === "P" ? 2 : 3], r);
}
// 얇은 껍질(두께 10 km 이하)로 나누고, 껍질 안에서는 v = a·r^b (불렌 법칙)로 두어 적분을 정확히 한다.
function mkShells(noCore) {
  const S = [];
  REG.forEach(([a, b], k) => {
    const n = Math.max(1, Math.ceil((b - a) / 10));
    for (let i = 0; i < n; i++) {
      const r0 = a + ((b - a) * i) / n, r1 = a + ((b - a) * (i + 1)) / n, sh = { r0, r1, reg: k, P: null, S: null };
      for (const ty of ["P", "S"]) {
        const v0 = vAt(ty, Math.max(r0, 1e-6), false, noCore), v1 = vAt(ty, r1, true, noCore);
        if (v1 <= 0) { sh[ty] = null; continue; }
        const bb = r0 <= 0 ? 0 : Math.log(v1 / v0) / Math.log(r1 / r0);
        sh[ty] = { a: v1 / Math.pow(r1, bb), b: bb, v0, v1 };
      }
      S.push(sh);
    }
  });
  return S;
}
// 구면 스넬 법칙: 광선 매개변수 p = r·sin i / v 가 광선을 따라 보존된다. η = r / v, 광선은 η = p 인 곳에서 되돌아 올라온다.
// 껍질 안에서 Δ = [acos(p/η)]/(1−b), T = [√(η²−p²)]/(1−b) 의 차로 각거리(rad)와 주행 시간(s)을 얻는다.
function trace(S, type, p, rs, down, noCore) {
  const eta = (L, r) => Math.pow(r, 1 - L.b) / L.a;
  const F = (L, r) => Math.acos(Math.min(1, p / eta(L, r))) / (1 - L.b), G = (L, r) => Math.sqrt(Math.max(0, eta(L, r) ** 2 - p * p)) / (1 - L.b);
  let k = S.length - 1; while (k > 0 && S[k].r0 >= rs) k--;
  let r = rs, d = 0, t = 0, deep = rs, minReg = 99, refl = -1, blocked = false, arrived = false, lastR = rs, guard = 0;
  const pr = [r], pd = [0], pt = [0], pl = [0];
  const legOf = (sh) => (noCore ? 0 : sh.reg === 0 ? 2 : sh.reg === 1 ? 1 : 0);
  const push = (force, sh) => { if (force || Math.abs(r - lastR) >= 40) { pr.push(r); pd.push(d); pt.push(t); pl.push(legOf(sh)); lastR = r; } };
  while (guard++ < 20000) {
    const sh = S[k], L = sh[type];
    if (!L) { blocked = true; break; }
    minReg = Math.min(minReg, sh.reg);
    if (down) {
      if (sh.r0 <= 0 || eta(L, sh.r0) < p) {   // 이 껍질 안에서 되돌아간다
        const rt = Math.pow(L.a * p, 1 / (1 - L.b));
        d += Math.abs(F(L, r)); t += Math.abs(G(L, r)); r = Math.min(r, Math.max(rt, 1e-3)); deep = r; push(true, sh); down = false; continue;
      }
      d += Math.abs(F(L, r) - F(L, sh.r0)); t += Math.abs(G(L, r) - G(L, sh.r0)); r = sh.r0; deep = r;
      const nx = S[k - 1], bd = nx.reg !== sh.reg; push(bd, sh);
      if (!nx[type]) { blocked = true; break; }                      // S파는 액체(외핵)로 들어가지 못한다
      if (nx.r1 / nx[type].v1 < p) { refl = nx.reg; down = false; push(true, sh); continue; }   // 전반사
      k--;
    } else {
      d += Math.abs(F(L, sh.r1) - F(L, r)); t += Math.abs(G(L, sh.r1) - G(L, r)); r = sh.r1;
      if (k === S.length - 1) { arrived = true; push(true, sh); break; }
      const nx = S[k + 1]; push(nx.reg !== sh.reg, sh);
      if (!nx[type] || nx.r0 / nx[type].v0 < p) break;
      k++;
    }
  }
  let phase = type;
  if (type === "P" && !noCore) phase = minReg === 0 ? "PKIKP" : refl === 0 ? "PKiKP" : minReg === 1 ? "PKP" : "P";
  return { type, p, r: pr, d: pd, t: pt, leg: pl, delta: (d * 180) / Math.PI, T: t, deep, phase, arrived, blocked, down0: true };
}
const DEG = Math.PI / 180;
// 진원에서 여러 방향으로 광선을 낸다. i 는 아래 수직선에서 잰 출발각(°). 핵으로 들어가는 좁은 각도 범위는 촘촘히 고른다.
function fan(S, type, rs, noCore) {
  const sh = S.find((s) => rs > s.r0 && rs <= s.r1) || S[S.length - 1], L = sh[type], vs = L.a * Math.pow(rs, L.b), out = [];
  const pc = R_CMB / vAt(type, R_CMB, false, false) * (rs / RE < 0.999 ? 1 : 1), ic = Math.asin(Math.min(1, (pc * vs) / rs)) / DEG;   // 핵에 닿는 한계 출발각
  const angs = [];
  if (noCore) { const pm = 6346.6 / vAt(type, 6346.6, true, false), im = rs > 6346.6 ? Math.asin(Math.min(1, (pm * vs) / rs)) / DEG - 0.05 : 89.9; for (let a = 0.3; a < im; a += im / 110) angs.push(a); }
  else { const n1 = type === "P" ? 64 : 0; for (let j = 0; j < n1; j++) angs.push(0.12 + ((ic - 0.14) * j) / (n1 - 1));
    if (type === "S") for (let j = 0; j < 14; j++) angs.push(0.5 + ((ic - 0.6) * j) / 13);
    const pm = 6346.6 / vAt(type, 6346.6, true, false), im = rs > 6346.6 ? Math.asin(Math.min(1, (pm * vs) / rs)) / DEG - 0.05 : 89.9;   // 지표 진원: 모호면에서 전반사하지 않는 한계
    for (let a = ic + 0.2; a < im; a += (im - ic) / 84) angs.push(a); }
  if (rs < RE - 1) for (let a = 91; a < 180; a += 3) angs.push(a);
  for (const a of angs) { const ray = trace(S, type, (rs * Math.sin(a * DEG)) / vs, rs, a < 90, noCore); ray.i = a; out.push(ray); }
  return out;
}
// 주시 곡선: 같은 종류의 이웃 광선 사이를 직선으로 이어 진앙 거리 Δ 에서 가장 먼저 도착하는 시간을 찾는다.
function firstArr(rays, dl, phases) {
  let best = null; dl = Math.min(dl, 178);   // 정확히 180° 로 가는 경로(p = 0)는 내지 않았으므로 바로 옆 값을 쓴다
  for (let i = 1; i < rays.length; i++) {
    const a = rays[i - 1], b = rays[i];
    if (!a.arrived || !b.arrived || a.phase !== b.phase || (phases && !phases.includes(a.phase))) continue;
    if ((a.delta - dl) * (b.delta - dl) > 0 || a.delta === b.delta || Math.abs(a.delta - b.delta) > 12) continue;
    const T = a.T + ((b.T - a.T) * (dl - a.delta)) / (b.delta - a.delta);
    if (!best || T < best.T) best = { T, phase: a.phase };
  }
  return best;
}
// 암영대의 경계를 계산한다: 맨틀에서만 되돌아온 P·S파가 닿는 가장 먼 각거리, 외핵을 지난 P파(PKP)가 닿는 가장 가까운 각거리.
function shadow(S, rs, noCore) {
  if (noCore) return null;
  const sh = S.find((s) => rs > s.r0 && rs <= s.r1) || S[S.length - 1], out = {};
  const pP = (R_CMB / vAt("P", R_CMB, false)) * 1.00002, pS = (R_CMB / vAt("S", R_CMB, false)) * 1.00002;
  out.p1 = trace(S, "P", pP, rs, true).delta; out.s1 = trace(S, "S", pS, rs, true).delta;
  const pIn = R_ICB / vAt("P", R_ICB, false), pOut = R_CMB / vAt("P", R_CMB, true);
  let mn = 999; for (let j = 0; j <= 600; j++) { const p = pIn * 1.0002 + ((pP * 0.9999 - pIn * 1.0002) * j) / 600, ry = trace(S, "P", p, rs, true); if (ry.arrived && ry.phase === "PKP" && ry.delta < mn) mn = ry.delta; }
  out.p2 = mn;
  let dn = 999; for (let j = 1; j <= 400; j++) { const ry = trace(S, "P", pIn * (j <= 200 ? (0.98 * j) / 200 : 0.98 + (0.01999 * (j - 200)) / 200), rs, true); if (ry.arrived && ry.phase === "PKIKP" && ry.delta < dn) dn = ry.delta; }
  out.df = dn; return out;
}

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

// ═════════════════════════ 사실적으로 보기 (기본) ↔ 구분 색으로 보기 (?look=flat) ═════════════════════════
let LOOK = new URLSearchParams(location.search).get("look") === "flat" ? "flat" : "real";
const REAL = { mats: [], spin: [], cond: [] }, TEX = {};
const isReal = () => LOOK === "real";
function texOf(file) { if (!TEX[file]) TEX[file] = new B.Texture("textures/" + file, scene); return TEX[file]; }
function realReset() { REAL.mats.forEach((m) => m.dispose()); REAL.mats = []; REAL.spin = []; REAL.cond = []; }
function hl(m, k) { if (m.setFloat) m.setFloat("uHl", k); else flash(m, k, "#ffffff"); }   // 층 강조(사실적 재질은 셰이더 값으로)
// 잘린 단면의 재질: 위치에서 깊이를 구해 지각(암석) → 맨틀(달궈진 감람암) → 외핵(흐르는 쇳물) → 내핵(하얗게 달궈진 고체 금속)을 칠한다.
B.Effect.ShadersStore.secVertexShader = `precision highp float; attribute vec3 position; attribute vec2 uv; uniform mat4 worldViewProjection; varying vec3 vP; varying vec2 vUV;
void main(){ vP = position; vUV = uv; gl_Position = worldViewProjection * vec4(position, 1.0); }`;
B.Effect.ShadersStore.secFragmentShader = `precision highp float; varying vec3 vP; varying vec2 vUV;
uniform sampler2D rockTex; uniform sampler2D crustTex; uniform float uT; uniform float uDim; uniform float uHl; uniform float uNoCore;
float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * n3(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
void main(){
  float km = length(vP) / 8.0 * 6371.0;
  vec2 uv = vUV + vP.xz * 0.11;
  float lum = dot(texture2D(rockTex, uv * 2.6).rgb, vec3(0.333));
  vec3 col;
  if (km > 6346.6) { col = texture2D(crustTex, uv * 9.0).rgb * 1.3 + 0.08; }
  else if (km > 3480.0 || uNoCore > 0.5) {                       // 맨틀: 깊을수록 뜨겁고 밝다
    float d = clamp((6346.6 - km) / 2866.6, 0.0, 2.2), d1 = min(d, 1.0);
    vec3 base = mix(vec3(0.46, 0.14, 0.06), vec3(1.0, 0.4, 0.08), pow(d1, 1.1));
    base = mix(base, vec3(1.0, 0.62, 0.2), clamp(d - 1.0, 0.0, 1.0));
    base *= mix(1.0, 0.8, smoothstep(5696.0, 5706.0, km));          // 깊이 660 km 위(상부 맨틀)는 조금 어둡다
    float vein = smoothstep(0.5, 0.72, fbm(vP * 2.3));
    col = base * (0.62 + 1.15 * lum) + vec3(1.0, 0.5, 0.12) * vein * (0.06 + 0.32 * d1);
    col += vec3(1.0, 0.55, 0.15) * 0.4 * exp(-max(km - 3480.0, 0.0) / 200.0) * (1.0 - uNoCore);   // 외핵의 빛이 번진다
  } else if (km > 1221.5) {                                        // 외핵: 흐르는 쇳물
    vec3 q = vP * 1.15; float w = fbm(q + vec3(uT * 0.11, -uT * 0.07, uT * 0.05)), v = fbm(q * 1.7 + 2.6 * w + vec3(0.0, uT * 0.09, 0.0));
    col = mix(vec3(1.0, 0.4, 0.03), vec3(1.0, 0.86, 0.3), smoothstep(0.25, 0.75, v)) * (0.92 + 0.4 * w);
    col += vec3(1.0, 0.95, 0.6) * 0.3 * smoothstep(0.6, 0.8, v);
  } else {                                                         // 내핵: 하얗게 달궈진 고체 금속(결정)
    float f = floor(fbm(vP * 3.2) * 7.0) / 7.0;
    col = vec3(1.0, 0.97, 0.86) * (0.9 + 0.22 * lum + 0.16 * f);
  }
  gl_FragColor = vec4(col * uDim + vec3(uHl), 1.0);
}`;
// 대기: 가장자리에서만 푸르게 빛나는 얇은 껍질
B.Effect.ShadersStore.atmoVertexShader = `precision highp float; attribute vec3 position; attribute vec3 normal; uniform mat4 worldView; uniform mat4 worldViewProjection; varying vec3 vN; varying vec3 vV;
void main(){ vN = mat3(worldView) * normal; vV = (worldView * vec4(position, 1.0)).xyz; gl_Position = worldViewProjection * vec4(position, 1.0); }`;
B.Effect.ShadersStore.atmoFragmentShader = `precision highp float; varying vec3 vN; varying vec3 vV;
void main(){ float f = 1.0 - abs(dot(normalize(vN), normalize(-vV))); float a = pow(f, 2.6) * (1.0 - smoothstep(0.86, 1.0, f)); gl_FragColor = vec4(vec3(0.35, 0.62, 1.0) * a * 1.5, a); }`;
function secMat(dim = 1, noCore = false) {
  const m = new B.ShaderMaterial("sec", scene, { vertex: "sec", fragment: "sec" }, { attributes: ["position", "uv"], uniforms: ["worldViewProjection", "uT", "uDim", "uHl", "uNoCore"], samplers: ["rockTex", "crustTex"] });
  m.setTexture("rockTex", texOf("ph_dark_rock.jpg")); m.setTexture("crustTex", texOf("ph_rock_face.jpg"));
  m.setFloat("uT", 0); m.setFloat("uDim", dim); m.setFloat("uHl", 0); m.setFloat("uNoCore", noCore ? 1 : 0); m.backFaceCulling = false; REAL.mats.push(m); return m;
}
function realEarthMat() {
  if (mats.realEarth) return mats.realEarth;
  const m = new B.StandardMaterial("realEarth", scene), day = texOf("4k_earth_daymap.jpg");
  m.diffuseTexture = day; m.emissiveTexture = day; m.emissiveColor = new C3(0.2, 0.2, 0.22); m.bumpTexture = texOf("2k_earth_normal.jpg"); m.bumpTexture.level = 1.3;
  m.specularTexture = texOf("2k_earth_specular.png"); m.specularColor = new C3(0.22, 0.22, 0.2); m.specularPower = 70; m.backFaceCulling = false;
  return (mats.realEarth = m);
}
// 지구본에 구름층·대기 테두리·별 배경을 더한다
function dressGlobe(g, o = {}) {
  if (!isReal()) return;
  const cl = globeMesh(o.lonA ?? -180, o.lonB ?? 180, RS * 1.012, 96, 48), cm = mats.clouds || (mats.clouds = new B.StandardMaterial("clouds", scene));
  cm.diffuseColor = C3.White(); cm.emissiveColor = new C3(0.3, 0.3, 0.32); cm.specularColor = C3.Black(); cm.opacityTexture = texOf("2k_earth_clouds.jpg"); cm.opacityTexture.getAlphaFromRGB = true; cm.backFaceCulling = false;
  cl.material = cm; cl.parent = g; cl.isPickable = false; if (o.spin) REAL.spin.push(cl);
  const at = B.MeshBuilder.CreateSphere("atmo", { diameter: 2 * RS * 1.05, segments: 48 }, scene);
  if (!mats.atmo) { const m = new B.ShaderMaterial("atmo", scene, { vertex: "atmo", fragment: "atmo" }, { attributes: ["position", "normal"], uniforms: ["worldView", "worldViewProjection"], needAlphaBlending: true });
    m.alphaMode = B.Engine.ALPHA_ADD; m.backFaceCulling = true; m.disableDepthWrite = true; mats.atmo = m; }
  at.material = mats.atmo; at.isPickable = false; if (o.show) REAL.cond.push([at, o.show]);
  if (o.clip) clipFront(cl, o.clip);
  starDome();
}
function starDome() {
  if (!isReal()) return;
  const s = B.MeshBuilder.CreateSphere("stars", { diameter: 900, segments: 24, sideOrientation: B.Mesh.BACKSIDE }, scene), m = mats.stars || (mats.stars = new B.StandardMaterial("stars", scene));
  m.disableLighting = true; m.diffuseColor = C3.Black(); m.specularColor = C3.Black(); m.emissiveTexture = texOf("2k_stars_milky_way.jpg"); m.emissiveTexture.level = 1.25; m.backFaceCulling = true;
  s.material = m; s.isPickable = false; s.infiniteDistance = true; s.rotation.x = 1.0;
}
function rockMat(file, scale, alpha = 1) {
  const k = "rock" + file + scale + alpha; if (mats[k]) return mats[k];
  const m = new B.StandardMaterial(k, scene), t = new B.Texture("textures/" + file, scene); t.uScale = scale; t.vScale = scale / 4;
  m.diffuseTexture = t; m.emissiveColor = new C3(0.12, 0.11, 0.1); m.specularColor = new C3(0.12, 0.12, 0.12); if (alpha < 1) { m.alpha = alpha; m.backFaceCulling = false; }
  return (mats[k] = m);
}
scene.onBeforeRenderObservable.add(() => {
  const t = performance.now() / 1000; for (const m of REAL.mats) m.setFloat("uT", t);
  const dt = Math.min(engine.getDeltaTime() / 1000, 0.05); for (const c of REAL.spin) c.rotation.y += dt * 0.012;
  for (const [m, f] of REAL.cond) m.setEnabled(!!f());
});
(function lookButton() {
  const b = document.createElement("button"); b.id = "lookBtn"; b.type = "button"; b.title = "겉모습 바꾸기";
  const lab = () => (b.textContent = isReal() ? "🎨 구분 색으로 보기" : "🌍 사실적으로 보기"); lab();
  b.onclick = () => { LOOK = isReal() ? "flat" : "real"; lab(); const u = new URL(location.href); if (isReal()) u.searchParams.delete("look"); else u.searchParams.set("look", "flat");
    try { history.replaceState(null, "", u); } catch (e) { /* 무시 */ } rebuild(); lastT = -1; };
  document.querySelector(".top").appendChild(b);
})();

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
