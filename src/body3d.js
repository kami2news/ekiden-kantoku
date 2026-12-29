/* 駅伝監督：3D の人体。距離関数（SDF）から なめらかな面を作り、骨に結び付ける。
   選手の向きは +z が前、+x が左。身長 1.72 m */
const Body3D = (() => {
  "use strict";
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), { sin, cos, abs, min, max, sqrt, exp, PI } = Math;
  const DEG = PI / 180, cl = (v, a, b) => v < a ? a : v > b ? b : v;
  /* ---- 骨 ---- */
  const AD = [.72, -.694], SH = [.172, 1.392, -.012];
  const EL = [SH[0] + AD[0] * .28, SH[1] + AD[1] * .28, -.012], WR = [EL[0] + AD[0] * .245, EL[1] + AD[1] * .245, -.004];
  const B = [["hips", -1, [0, .93, 0]], ["spine", 0, [0, 1.04, 0]], ["chest", 1, [0, 1.20, 0]], ["head", 2, [0, 1.46, 0]],
    ["uaL", 2, SH], ["faL", 4, EL], ["uaR", 2, [-SH[0], SH[1], SH[2]]], ["faR", 6, [-EL[0], EL[1], EL[2]]],
    ["thL", 0, [.088, .90, 0]], ["snL", 8, [.092, .49, .004]], ["ftL", 9, [.092, .085, -.02]], ["thR", 0, [-.088, .90, 0]], ["snR", 11, [-.092, .49, .004]], ["ftR", 12, [-.092, .085, -.02]]];
  const BI = Object.fromEntries(B.map((b, i) => [b[0], i]));
  /* ---- 部品：[骨, 種類, 値…]（右側は左の鏡像） ---- */
  const cone = (px, py, pz, a, b, r1, r2) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], ax = px - a[0], ay = py - a[1], az = pz - a[2]; const h = cl((ax * bx + ay * by + az * bz) / (bx * bx + by * by + bz * bz), 0, 1), dx = ax - bx * h, dy = ay - by * h, dz = az - bz * h; return sqrt(dx * dx + dy * dy + dz * dz) - (r1 + (r2 - r1) * h); };
  const ell = (px, py, pz, c, r) => { const x = (px - c[0]) / r[0], y = (py - c[1]) / r[1], z = (pz - c[2]) / r[2], k0 = sqrt(x * x + y * y + z * z), a = x / r[0], b = y / r[1], c2 = z / r[2], k1 = sqrt(a * a + b * b + c2 * c2); return k1 < 1e-9 ? -min(r[0], r[1], r[2]) : k0 * (k0 - 1) / k1; };
  const sbox = (px, py, pz, c, h, r) => { const x = abs(px - c[0]) - h[0] + r, y = abs(py - c[1]) - h[1] + r, z = abs(pz - c[2]) - h[2] + r; return sqrt(max(x, 0) ** 2 + max(y, 0) ** 2 + max(z, 0) ** 2) + min(max(x, y, z), 0) - r; };
  const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
  /* 距離と、骨ごとの距離（重み用） */
  const W = new Float32Array(B.length);
  const field = (o, x, y, z, wts) => {
    const ax = abs(x), L = x >= 0, hit = (i, d) => { if (wts && d < W[i]) W[i] = d; }; let d = 9, e; if (wts) W.fill(9);
    const add = (dd, k, bn) => { d = smin(d, dd, k); hit(BI[bn], dd); };
    /* 胴 */
    add(ell(x, y, z, [0, .94, -.004], [.142, .115, .1]), .04, "hips"); add(ell(ax, y, z, [.066, .905, -.05], [.082, .085, .08]), .05, "hips");
    add(ell(x, y, z, [0, 1.075, .002], [.122, .17, .086]), .06, "spine"); add(ell(x, y, z, [0, 1.255, -.004], [.156, .175, .108]), .06, "chest"); add(ell(ax, y, z, [.062, 1.29, .05], [.072, .07, .055]), .05, "chest");
    add(cone(ax, y, z, [.04, 1.425, -.016], [.168, 1.394, -.014], .046, .05), .05, "chest"); add(cone(x, y, z, [0, 1.38, -.014], [0, 1.52, .006], .05, .046), .035, "head");
    /* 頭 */
    let hd = ell(x, y, z, [0, 1.63, -.008], [.082, .104, .101]); hd = smin(hd, ell(x, y, z, [0, 1.572, .026], [.057, .062, .066]), .045); hd = smin(hd, cone(x, y, z, [0, 1.622, .088], [0, 1.594, .1], .008, .013), .016); hd = smin(hd, ell(ax, y, z, [.079, 1.606, -.006], [.01, .03, .019]), .01); hd = max(hd, -ell(ax, y, z, [.032, 1.62, .104], [.018, .01, .014]) - .004);
    d = smin(d, hd, .022); hit(BI.head, hd);
    /* 髪：前と下を斜めに切った殻 */
    const cut = (y - 1.66) * -.55 + (z - .042) * .835, hr = o.hair, n = sin(x * 95 + z * 30) * sin(y * 70 + z * 60) * .0035 * (hr > .012 ? 1.5 : .7); const h1 = max(ell(x, y, z, [0, 1.634, -.014], [.084 + hr, .104 + hr * 1.25, .102 + hr]) + n, cut - (hr > .012 ? .012 : 0), 1.56 - y - (z < -.03 ? .02 : -.03)); d = min(d, h1); hit(BI.head, h1);
    if (o.band) { const b = max(ell(x, y, z, [0, 1.632, -.01], [.085 + hr * .6, .1 + hr, .104 + hr * .6]), abs(y - 1.668 + (z) * .12) - .015); d = min(d, b); hit(BI.head, b); }
    /* 腕 */
    const u = L ? "uaL" : "uaR", f = L ? "faL" : "faR"; add(ell(ax, y, z, [SH[0] + .002, SH[1] - .014, SH[2]], [.043, .054, .046]), .035, u); add(cone(ax, y, z, SH, EL, .035, .028), .03, u); add(ell(ax, y, z, [SH[0] + AD[0] * .13, SH[1] + AD[1] * .13, .004], [.038, .05, .035]), .03, u); add(cone(ax, y, z, EL, WR, .03, .019), .02, f); add(ell(ax, y, z, [EL[0] + .05, EL[1] - .048, -.006], [.043, .043, .03]), .03, f);
    { const hx = WR[0] + AD[0] * .055, hy = WR[1] + AD[1] * .055; add(ell(ax, y, z, [hx - .006, hy + .006, .006], [.031, .036, .031]), .02, f); add(cone(ax, y, z, [hx - .022, hy + .022, .024], [hx + .004, hy - .004, .038], .0105, .009), .012, f); }
    /* 脚 */
    const t = L ? "thL" : "thR", s = L ? "snL" : "snR", g = L ? "ftL" : "ftR"; add(cone(ax, y, z, [.086, .87, -.004], [.092, .5, .006], .078, .046), .04, t); add(ell(ax, y, z, [.092, .70, .018], [.057, .15, .056]), .05, t); add(ell(ax, y, z, [.092, .495, .014], [.047, .055, .05]), .03, s); add(cone(ax, y, z, [.092, .47, .0], [.092, .1, -.018], .043, .027), .03, s); add(ell(ax, y, z, [.094, .36, -.03], [.047, .115, .046]), .04, s);
    /* 靴 */
    e = cone(ax, y, z, [.092, .1, -.026], [.093, .055, .1], .04, .03); e = smin(e, ell(ax, y, z, [.093, .045, .05], [.038, .038, .115]), .03); e = smin(e, sbox(ax, y, z, [.093, .021, .042], [.04 - max(0, -z) * .12, .021, .126], .018), .01); d = min(d, e); hit(BI[g], e); if (y < .16) d = smin(d, e, .02);
    /* 服：シャツと短パン（肌より少し外） */
    if (o.kit) { let j = ell(x, y, z, [0, 1.17, .0], [.163, .33, .117]); j = smin(j, ell(ax, y, z, [.07, 1.3, .02], [.095, .1, .098]), .06); j = max(j, .905 - y, y - 1.4 + ax * .1, ax - .158 - max(0, 1.25 - y) * .4); d = min(d, j); hit(BI[y < 1.0 ? "hips" : y < 1.13 ? "spine" : "chest"], j);
      let q = cone(ax, y, z, [.082, .95, -.004], [.108, .685, .004], .092, .112); q = max(q, .70 - y, y - 1.0, .003 - ax + (y < .84 ? .006 : 0)); const wq = max(ell(x, y, z, [0, .945, -.004], [.156, .16, .116]), y - 1.0, .815 - y); hit(BI[t], q); hit(BI.hips, wq); d = min(d, smin(q, wq, .05)); }
    /* 冬の上着と長いズボン（沿道・監督） */
    if (o.coat) { let j = ell(x, y, z, [0, 1.13, 0], [.215, .38, .165]); j = smin(j, cone(ax, y, z, SH, EL, .075, .066), .05); j = smin(j, cone(ax, y, z, EL, WR, .066, .056), .03); j = max(j, .76 - y); j = smin(j, cone(x, y, z, [0, 1.42, 0], [0, 1.47, 0], .085, .08), .04); d = min(d, j); hit(BI.chest, j); d = min(d, cone(ax, y, z, [.085, .9, 0], [.095, .09, 0], .1, .07)); }
    return d;
  };
  /* ---- 面を作る（naive surface nets） ---- */
  const mesh = (o, h) => {
    const f = o.pose ? (x, y, z) => o.pose(x, y, z) : (x, y, z, w) => field(o, x, y, z, w);
    const lo = o.lo || [-.66, -.02, -.2], hi = o.hi || [.66, 1.79, .24], nx = Math.ceil((hi[0] - lo[0]) / h) + 1, ny = Math.ceil((hi[1] - lo[1]) / h) + 1, nz = Math.ceil((hi[2] - lo[2]) / h) + 1, N = nx * ny * nz, D = new Float32Array(N).fill(1), S = 5;
    for (let k = 0; k < nz; k += S) for (let j = 0; j < ny; j += S) for (let i = 0; i < nx; i += S) { const c = f(lo[0] + (i + S / 2) * h, lo[1] + (j + S / 2) * h, lo[2] + (k + S / 2) * h); if (abs(c) > h * S * 1.0 + .012) { if (c < 0) for (let c2 = k; c2 < min(k + S, nz); c2++) for (let b = j; b < min(j + S, ny); b++) for (let a = i; a < min(i + S, nx); a++) D[a + nx * (b + ny * c2)] = -1; continue; } for (let c2 = k; c2 < min(k + S, nz); c2++) for (let b = j; b < min(j + S, ny); b++) for (let a = i; a < min(i + S, nx); a++) D[a + nx * (b + ny * c2)] = f(lo[0] + a * h, lo[1] + b * h, lo[2] + c2 * h); }
    const id = new Int32Array(N).fill(-1), P = [], I = [], E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]], g = new Float32Array(8);
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const q = i + nx * (j + ny * k); let m = 0; for (let c = 0; c < 8; c++) { g[c] = D[q + (c & 1) + nx * ((c >> 1 & 1) + ny * (c >> 2))]; if (g[c] < 0) m |= 1 << c; } if (m === 0 || m === 255) continue; let sx = 0, sy = 0, sz = 0, n = 0; for (const [a, b] of E) if ((m >> a & 1) !== (m >> b & 1)) { const t = g[a] / (g[a] - g[b]); sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; } id[q] = P.length / 3; P.push(lo[0] + (i + sx / n) * h, lo[1] + (j + sy / n) * h, lo[2] + (k + sz / n) * h); }
    const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; fl ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const q = i + nx * (j + ny * k), a = D[q] < 0; if (a !== D[q + 1] < 0) quad(id[q], id[q - nx], id[q - nx - nx * ny], id[q - nx * ny], !a ? 0 : 1); if (a !== D[q + nx] < 0) quad(id[q], id[q - nx * ny], id[q - 1 - nx * ny], id[q - 1], !a ? 0 : 1); if (a !== D[q + nx * ny] < 0) quad(id[q], id[q - 1], id[q - 1 - nx], id[q - nx], !a ? 0 : 1); }
    const n = P.length / 3, pos = new Float32Array(P), nor = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), ao = new Float32Array(n), e = .004;
    for (let v = 0; v < n; v++) { let x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2]; let gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e); const l = sqrt(gx * gx + gy * gy + gz * gz) || 1; gx /= l; gy /= l; gz /= l; nor.set([gx, gy, gz], v * 3);
      ao[v] = cl(.35 + .65 * (f(x + gx * .035, y + gy * .035, z + gz * .035) / .035 * .5 + f(x + gx * .09, y + gy * .09, z + gz * .09) / .09 * .5), .3, 1);
      if (!o.pose) { f(x, y, z, true); if (abs(x) > .012) { W[x > 0 ? BI.thR : BI.thL] = 9; } let dm = 9; for (const q of W) if (q < dm) dm = q; const w = []; for (let b = 0; b < W.length; b++) { const s = exp(-(W[b] - dm) / .014); if (s > .02) w.push([s, b]); } w.sort((a, b) => b[0] - a[0]); w.length = min(4, w.length); const t = w.reduce((a, b) => a + b[0], 0); w.forEach((q, i) => { si[v * 4 + i] = q[1]; sw[v * 4 + i] = q[0] / t; }); } }
    const G = new T.BufferGeometry(); G.setAttribute("position", new T.BufferAttribute(pos, 3)); G.setAttribute("normal", new T.BufferAttribute(nor, 3)); G.setAttribute("ao", new T.BufferAttribute(ao, 1)); if (!o.pose) { G.setAttribute("skinIndex", new T.BufferAttribute(si, 4)); G.setAttribute("skinWeight", new T.BufferAttribute(sw, 4)); } G.setIndex(n > 65535 ? I : new T.Uint16BufferAttribute(I, 1)); return G;
  };

  /* ---- 走る動き：長距離走者の関節の角度（度）。0 = 着地、1 周 = 左右 2 歩 ---- */
  const KF = [[0, 30, 16, 4], [.06, 26, 32, 10], [.14, 12, 40, 20], [.22, -4, 34, 20], [.30, -20, 18, -6], [.355, -25, 14, -26], [.44, -18, 48, -22], [.54, 4, 98, -10], [.64, 32, 116, 0], [.74, 52, 100, 4], [.83, 56, 62, 6], [.92, 44, 24, 8]];
  const curve = (p, k) => { p = ((p % 1) + 1) % 1; const n = KF.length; let i = n - 1; while (i > 0 && KF[i][0] > p) i--; const g = q => KF[(q + n) % n][k], t0 = KF[i][0], t1 = i === n - 1 ? 1 : KF[i + 1][0], t = (p - t0) / (t1 - t0), a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), m1 = (c - a) / 2, m2 = (d - b) / 2, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * b + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * c + (t3 - t2) * m2; };
  /* 足の裏のいちばん低い点（腰からの高さ）と、接地中に足が後ろへ動く速さ */
  const TH = .41, SN = .405, sole = p => { const h = curve(p, 1) * DEG, k = curve(p, 2) * DEG, a = curve(p, 3) * DEG, s = h - k, ay = -TH * cos(h) - SN * cos(s), az = TH * sin(h) + SN * sin(s), f = s + a; const pt = (fy, fz) => [ay + fy * cos(f) + fz * sin(f), az - fy * sin(f) + fz * cos(f)]; const hl = pt(-.085, -.075), to = pt(-.085, .15), mt = pt(-.085, .09); return hl[0] < to[0] ? hl : to[0] < mt[0] ? to : mt; };
  const GY = [], NP = 96; for (let i = 0; i < NP; i++) { const p = i / NP; GY.push(min(sole(p)[0], sole(p + .5)[0])); }
  const contact = .33; const rootY = p => { const q = ((p * 2) % 1 + 1) % 1 / 2, at = x => { const i = x * NP, a = Math.floor(i), f = i - a; return -(GY[a % NP] * (1 - f) + GY[(a + 1) % NP] * f); }; if (q <= contact) return at(q); const a = at(contact), b = at(.4999), t = (q - contact) / (.5 - contact); return a + (b - a) * t + .042 * 4 * t * (1 - t); };
  let gs = 0; { let s = 0, n = 0; for (let p = .03; p < .3; p += .02) { s += (sole(p)[1] - sole(p + .01)[1]) / .01; n++; } gs = s / n; } // 1 周あたりの前進（m）
  const STRIDE = gs;

  const geoCache = {}; const geo = (q, hs, kit) => { const k = q + "/" + hs; return geoCache[k] || (geoCache[k] = mesh({ kit: true, hair: [.004, .011, .017][hs % 3], band: hs === 3 }, q)); };
  const FRAG = `
    vec3 q = vBind; float ax = abs(q.x); float armD = dot(vec2(ax - .172, q.y - 1.392), vec2(.72, -.694));
    float isHead = step(1.5, q.y) * step(ax, .14);
    float hairCut = (q.y - 1.66) * -.55 + (q.z - .042) * .835;
    vec3 col = uSkin; float rough = .56, sheen = 0.;
    if (isHead > .5) {
      float hr = smoothstep(.004, -.002, hairCut + .004 * sin(q.x * 190.) * step(.02, q.z) - uHairLen) * step(1.555, q.y + q.x * 0. + (q.z < -.03 ? .03 : -.02));
      if (ax > .0825 + uHairLen * .4 && q.y < 1.645 && q.z > -.03 && q.z < .02) hr = 0.;
      float strand = .82 + .18 * sin(q.x * 420. + sin(q.y * 90.) * 3.) * sin(q.z * 310.);
      vec3 sk = uSkin * mix(1., .93, smoothstep(1.56, 1.52, q.y));
      sk = mix(sk, uSkin * vec3(1.06, .84, .8), .35 * exp(-(pow(ax - .042, 2.) + pow(q.y - 1.588, 2.)) * 1800.) * step(.03, q.z));
      if (q.z > .04) {
        vec2 e = vec2((ax - .0325) / .0135, (q.y - 1.6215) / (.0062 * uEye)); float el = length(e);
        sk = mix(sk, vec3(.96), smoothstep(1.08, .92, el)); vec2 ir = vec2((q.x - (q.x > 0. ? .0315 : -.0315)) / .0062, (q.y - 1.6215) / .0062); sk = mix(sk, vec3(.05, .035, .03), smoothstep(1.1, .85, length(ir)) * step(el, 1.02));
        sk = mix(sk, vec3(.1, .07, .06), smoothstep(.35, .1, abs(el - 1.08)) * step(1.6215, q.y) * .85);
        float br = abs(q.y - 1.6395 + pow((ax - .034) * 5.5, 2.) ) ; sk = mix(sk, uHair * .9, smoothstep(.0042, .0018, br) * smoothstep(.055, .049, ax) * smoothstep(.012, .017, ax));
        vec2 m = vec2(q.x / .021, (q.y - 1.5595) / (.0035 + uTired * .0065)); sk = mix(sk, mix(vec3(.62, .33, .28), vec3(.2, .06, .06), uTired), smoothstep(1.1, .8, length(m)) * .9);
      }
      col = mix(sk, uHair * strand, hr); rough = mix(.52, .5, hr);
      if (uBand > .5 && abs(q.y - 1.668 + q.z * .12) < .0155 && length(vec2(q.x / .088, (q.z + .01) / .107)) > .97) { col = uBandC; rough = .85; }
    } else if (armD > .06 && ax > .19 && (q.y > 1.05 || ax > .27)) {
      if (armD > .5) { if (uGlove.r >= 0.) { col = uGlove; rough = .85; } } else if (uSleeve.r >= 0. && armD > .15) { col = uSleeve; rough = .8; }
      if (abs(armD - .475) < .012 && q.x > 0. && uGlove.r < 0.) { col = vec3(.06); rough = .35; }
    } else {
      float neck = length(vec2(q.x / .07, (q.y - 1.43 - (q.z < 0. ? .012 : -.012)) / .058));
      float hole = length(vec2((ax - .205) / .062, (q.y - 1.36) / .115));
      bool jersey = q.y > .915 && q.y < 1.45 && neck > 1. && hole > 1. && ax < .2;
      bool shorts = q.y > .697 && q.y <= .99 && !(q.y > .915);
      if (jersey) { col = uC1; rough = .78; float side = smoothstep(.0, .006, ax - .146 - max(0., q.y - 1.2) * .2); col = mix(col, uC2, side);
        if (abs(neck - 1.05) < .05 || abs(hole - 1.05) < .06) col = uC2;
        vec2 uv = vec2(q.x * (q.z > 0. ? 1. : -1.) / .25 + .5, (q.y - 1.0) / .34); if (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1. && abs(vNz) > .25) { vec4 dc = texture2D(uDecal, vec2(uv.x * .5 + (q.z > 0. ? 0. : .5), uv.y)); col = mix(col, dc.rgb, dc.a); }
        col *= .97 + .03 * sin(q.y * 900.) * sin(q.x * 900.); }
      else if (shorts) { col = uC3; rough = .8; if (ax > .162 + (.95 - q.y) * .17) col = uC2; }
      else if (q.y < .088) { col = uShoe; rough = .5; if (q.y < .036) { col = mix(vec3(.96), uShoe, .12); } else if (abs(q.z - .035) < .05 && abs(sin(q.z * 95. + q.y * 60.)) > .8) col = vec3(.98); if (q.y < .008) col = vec3(.12); }
      else if (q.y < .155) { col = vec3(.95); rough = .85; if (abs(q.y - .142) < .005) col = uC1; }
      if (uSashOn > .5 && q.y > .93 && q.y < 1.46) { float sd = abs((q.x + .115) * .862 + (q.y - 1.42) * .507); if (sd < .0245) { col = uSash; rough = .62; col *= sd > .0205 ? .8 : 1.; } else if (sd < .032) col *= .72; }
    }
    diffuseColor.rgb = col * mix(.55, 1., vAo); runnerRough = rough;`;
  const mat = u => {
    const m = new T.MeshStandardMaterial({ roughness: .7, metalness: 0 });
    m.onBeforeCompile = s => { Object.assign(s.uniforms, u, World3D ? World3D.uni : {});
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float ao; varying float vAo; varying float vNz; varying vec3 vBind; uniform float uSashOn;" + (World3D ? World3D.bendDecl : "")).replace("#include <begin_vertex>", "#include <begin_vertex>\n vBind = position; vNz = normal.z; vAo = ao; if (uSashOn > .5 && position.y > .93 && position.y < 1.46 && abs(position.x) < .19) { float sd = abs((position.x + .115) * .862 + (position.y - 1.42) * .507); transformed += normal * .007 * smoothstep(.034, .02, sd); }"); if (World3D) s.vertexShader = s.vertexShader.replace("#include <project_vertex>", World3D.bendProj);
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vAo; varying float vNz; varying vec3 vBind; uniform vec3 uSkin, uHair, uC1, uC2, uC3, uSash, uShoe, uBandC, uGlove, uSleeve; uniform float uHairLen, uBand, uTired, uEye, uSashOn; uniform sampler2D uDecal; float runnerRough = .7;").replace("#include <color_fragment>", FRAG).replace("#include <roughnessmap_fragment>", "float roughnessFactor = runnerRough;"); };
    m.customProgramCacheKey = () => "runner"; return m;
  };
  const SKIN = ["#e2ab85", "#d49a72", "#eab995", "#c98f68"], HAIR = ["#17120f", "#1e1714", "#2a1d15"], SHOE = ["#ff4f77", "#f2ff3a", "#ff7a2e", "#38d6c0", "#ffffff"];
  const decal = o => { const c = document.createElement("canvas"); c.width = 512; c.height = 360; const x = c.getContext("2d"); x.textAlign = "center"; x.textBaseline = "middle"; for (const ox of [0, 256]) { const nm = o.team || ""; if (nm && !ox) { x.fillStyle = o.c2; let fs = Math.min(58, 224 / nm.length); x.font = `900 ${fs}px 'Zen Kaku Gothic New','Noto Sans JP','Hiragino Sans',sans-serif`; x.fillText(nm, ox + 128, 92); } if (!o.no) continue; x.fillStyle = "#fdfdfb"; x.fillRect(ox + 34, 150, 188, 138); x.fillStyle = o.c1; x.fillRect(ox + 34, 150, 188, 22); x.fillStyle = "#14201c"; x.font = "700 104px 'Barlow Semi Condensed',sans-serif"; x.fillText(o.no || "", ox + 128, 234); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };

  /* ---- 1 人ぶん ---- */
  class Runner {
    constructor(q) { this.q = q; this.u = {}; for (const k of ["uSkin", "uHair", "uC1", "uC2", "uC3", "uSash", "uShoe", "uBandC", "uGlove", "uSleeve"]) this.u[k] = { value: new T.Color() }; for (const k of ["uHairLen", "uBand", "uTired", "uEye", "uSashOn"]) this.u[k] = { value: 0 }; this.u.uDecal = { value: null }; this.u.uEye.value = 1;
      this.bones = B.map(b => { const n = new T.Bone(); n.name = b[0]; return n; }); B.forEach((b, i) => { const p = b[1] >= 0 ? B[b[1]][2] : [0, 0, 0]; this.bones[i].position.set(b[2][0] - p[0], b[2][1] - p[1], b[2][2] - p[2]); if (b[1] >= 0) this.bones[b[1]].add(this.bones[i]); });
      this.g = new T.Group(); this.key = ""; this.ph = 0; this.mat = mat(this.u); }
    set(o) {
      const k = [o.c1, o.c2, o.sash, o.team, o.no, o.look, o.c3, o.noSash, o.cold].join("|"); if (k === this.key) return; this.key = k; const lk = o.look || 0, hs = [0, 1, 2, 3, 1, 0, 2][lk % 7];
      if (!this.mesh || this.hs !== hs) { if (this.mesh) this.g.remove(this.mesh); const ge = geo(this.q, hs); this.mesh = new T.SkinnedMesh(ge, this.mat); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true; this.mesh.add(this.bones[0]); this.g.add(this.mesh); this.g.updateMatrixWorld(true); const wm = this.bones.map((b, i) => new T.Matrix4().makeTranslation(-B[i][2][0], -B[i][2][1], -B[i][2][2])); this.mesh.bind(new T.Skeleton(this.bones, wm), new T.Matrix4()); this.hs = hs; }
      const c = (n, v) => { if (v == null) this.u[n].value.setRGB(-1, -1, -1); else this.u[n].value.set(v); }; c("uSkin", SKIN[lk % 4]); c("uHair", HAIR[lk % 3]); c("uC1", o.c1); c("uC2", o.c2); c("uC3", o.c3 || o.c1); c("uSash", o.sash || "#fff"); c("uShoe", SHOE[lk % 5]); c("uBandC", o.c2); c("uGlove", lk % 3 === 1 || o.cold ? "#f2f2ee" : null); c("uSleeve", o.cold && lk % 2 ? o.c2 : null);
      this.u.uHairLen.value = hs === 2 ? .012 : 0; this.u.uBand.value = hs === 3 ? 1 : 0; this.u.uSashOn.value = o.sash && !o.noSash ? 1 : 0; if (this.u.uDecal.value) this.u.uDecal.value.dispose(); this.u.uDecal.value = decal(o);
      if (!this.tail) { const n = 9, p = new Float32Array(n * 6), ix = []; for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); const tg = new T.BufferGeometry(); tg.setAttribute("position", new T.BufferAttribute(p, 3)); tg.setAttribute("normal", new T.BufferAttribute(new Float32Array(n * 6).fill(.577), 3)); tg.setIndex(ix); this.tm = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .62 }); if (World3D) World3D.bend(this.tm); this.tail = new T.Mesh(tg, this.tm); this.tail.frustumCulled = false; this.tail.castShadow = true; this.g.add(this.tail); }
      this.tm.color.set(o.sash || "#fff"); this.size = .97 + (lk * 13 % 7) * .011; this.g.scale.setScalar(this.size);
    }
    arm(side, a, ab, e, inn) { const s = side > 0 ? 1 : -1, b = this.bones, u = b[side > 0 ? BI.uaL : BI.uaR], f = b[side > 0 ? BI.faL : BI.faR]; const bd = V(AD[0] * s, AD[1], 0).normalize(), d1 = V(sin(ab) * s, -cos(ab) * cos(a), cos(ab) * sin(a)), d2 = V((sin(ab) * .4 - inn) * s, -cos(a + e), sin(a + e)).normalize(); u.quaternion.setFromUnitVectors(bd, d1); const q2 = new T.Quaternion().setFromUnitVectors(bd, d2); f.quaternion.copy(u.quaternion).invert().multiply(q2); }
    /* p: 位相（0〜1）、o: tired, reach(1=渡す, -1=受ける), amp */
    pose(p, t, o) {
      const b = this.bones, am = o.amp == null ? 1 : o.amp, ti = o.tired || 0, S2 = 2 * PI, sw = cos(S2 * (p - .02)); this.u.uTired.value = .25 + ti * .75; this.u.uEye.value = 1 - ti * .35;
      const lr = [["thL", "snL", "ftL", p], ["thR", "snR", "ftR", p + .5]]; for (const [a, c, d, q] of lr) { b[BI[a]].rotation.set(-curve(q, 1) * DEG * am - .03, 0, 0); b[BI[c]].rotation.x = curve(q, 2) * DEG * (.25 + .75 * am); b[BI[d]].rotation.x = -curve(q, 3) * DEG * am; }
      const y = rootY(p); b[0].position.set(sin(S2 * p) * -.012, am > .95 ? y + .03 : y * am + (.93 - .02) * (1 - am), 0); b[0].rotation.set(.07 + ti * .05, sw * .13 * am, sin(S2 * (p + .02)) * -.05 * am, "YXZ"); b[BI.thL].rotation.z = -b[0].rotation.z * .8; b[BI.thR].rotation.z = -b[0].rotation.z * .8;
      b[1].rotation.set(.03 + ti * .05, -sw * .12 * am, -b[0].rotation.z * .6); b[2].rotation.set(.03, -sw * .17 * am, -b[0].rotation.z * .5); b[3].rotation.set(-.1 + ti * .18, sw * .15 * am, sin(S2 * p) * .02 + ti * .06 * sin(t * 1.3));
      const A = s => { const q = cos(S2 * (p + (s > 0 ? .5 : 0) - .03)); return [(-.12 + .62 * q) * am, .2 + .06 * ti, 1.72 + .22 * q - .1 * ti, .3]; }; let L = A(1), Rr = A(-1); if (o.reach > 0) Rr = [1.18, .12, .22, .06]; if (o.reach < 0) L = [-1.05, .22, .1, -.05]; this.arm(1, ...L); this.arm(-1, ...Rr);
      /* 襷の結び目の先 */
      this.tail.visible = this.u.uSashOn.value > .5 || !!o.hold; if (this.tail.visible) { this.g.updateMatrixWorld(true); const bn = o.hold ? b[BI.faR] : b[0], org = o.hold ? V(-WR[0] - .06, WR[1] - .06, 0).sub(V(-EL[0], EL[1], EL[2])) : V(.125, .07, -.07), inv = this.g.matrixWorld.clone().invert(), c = bn.localToWorld(org).applyMatrix4(inv), pa = this.tail.geometry.attributes.position, w = o.hold ? .024 : .021, len = o.hold ? .5 : .3; for (let i = 0; i < 9; i++) { const u = i / 8, wv = sin(t * 13 - u * 5 + p * 6) * .035 * u, x = c.x + (o.hold ? 0 : .03 * u) + wv * .8, y2 = c.y - (o.hold ? .1 * sin(u * PI) - .02 * u : .15 * u * u + .03 * u) + wv * .5, z = c.z + (o.hold ? (u - .35) * len : -u * len * .8); pa.setXYZ(i * 2, x, y2 + w, z); pa.setXYZ(i * 2 + 1, x + .004, y2 - w, z); } pa.needsUpdate = true; this.tail.geometry.computeVertexNormals(); }
    }
    dispose() { this.u.uDecal.value && this.u.uDecal.value.dispose(); this.mat.dispose(); this.tm && this.tm.dispose(); this.tail && this.tail.geometry.dispose(); }
  }
  /* ---- 沿道の人（骨なし。姿勢ごとに形を作る） ---- */
  const person = (pose, h) => { const o = { coat: true, hair: .012 }; const arms = pose === 0 ? [[.17, 1.36, 0], [.24, 1.1, .1], [.1, 1.12, .3]] : pose === 1 ? [[.17, 1.36, 0], [.3, 1.5, .16], [.24, 1.76, .2]] : [[.17, 1.36, 0], [.23, 1.1, 0], [.2, .86, .1]]; const f = (x, y, z) => { const ax = abs(x); let d = ell(x, y, z, [0, 1.63, 0], [.088, .108, .1]); d = min(d, max(ell(x, y, z, [0, 1.645, -.012], [.1, .112, .114]), (y - 1.66) * -.5 + (z - .04) * .86)); let j = ell(x, y, z, [0, 1.12, 0], [.21, .4, .16]); j = max(j, .74 - y); const S = pose === 1 && x < 0 ? 2 : pose, am = pose === 1 && x < 0 ? [[.17, 1.36, 0], [.23, 1.1, 0], [.2, .86, .1]] : arms; j = smin(j, cone(ax, y, z, am[0], am[1], .075, .062), .06); j = smin(j, cone(ax, y, z, am[1], am[2], .062, .052), .03); d = min(d, j); d = min(d, ell(ax, y, z, [am[2][0], am[2][1] + (S === 1 ? .06 : -.02), am[2][2] + .03], [.042, .045, .045])); d = min(d, cone(ax, y, z, [.085, .85, 0], [.1, .06, 0], .1, .068)); d = min(d, ell(ax, y, z, [.1, .04, .04], [.06, .05, .12])); return d; }; return mesh({ pose: f, lo: [-.46, -.04, -.26], hi: [.46, 1.95, .5] }, h); };
  return { Runner, person, mesh, field, STRIDE, geo, BI, prebuild: (q, i) => geo(q, i) };
})();
