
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
