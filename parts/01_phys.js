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
