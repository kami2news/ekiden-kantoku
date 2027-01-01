/* 駅伝監督：走る場面の絵（canvas 2D）。色は明暗の設定で変えない */
const Scene2D = (() => {
  "use strict";
  let cv, cx, W = 0, H = 0, dpr = 1, scroll = 0, tm = 0, layers = {}, curLand = "", ang = 0, bdA = {};
  const TAU = Math.PI * 2, L = (a, b, t) => a + (b - a) * t;
  let seed = 7; const rr = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const hex = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  const mix = (a, b, t) => { const p = hex(a), q = hex(b); return `rgb(${p.map((v, i) => Math.round(L(v, q[i], t))).join(",")})`; };
  const shade = (c, t) => t < 0 ? mix(c, "#0b1418", -t) : mix(c, "#ffffff", t);
  const init = c => { cv = c; cx = c.getContext("2d"); resize(); };
  const resize = () => { const b = cv.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1); W = Math.max(200, b.width); H = Math.max(160, b.height); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); };
  const poly = (pts, f) => { cx.beginPath(); pts.forEach((p, i) => i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1])); cx.closePath(); if (f) { cx.fillStyle = f; cx.fill(); } };
  const rect = (x, y, w, h, f) => { cx.fillStyle = f; cx.fillRect(x, y, w, h); };
  const circ = (x, y, r, f) => { cx.fillStyle = f; cx.beginPath(); cx.arc(x, y, r, 0, TAU); cx.fill(); };

  /* ---- 空と光 ---- */
  const SKY = { "晴れ": ["#4f97cf", "#cfe6f2"], "くもり": ["#94a8b5", "#dde3e4"], "小雨": ["#6f838f", "#b9c5c9"], "雪": ["#9aabb8", "#e3e9ec"] };
  const drawSky = v => {
    const s = SKY[v.weather] || SKY["晴れ"], early = Math.max(0, 1 - (v.hour - 7.8) / 1.6), late = Math.max(0, (v.hour - 15) / 2);
    const g = cx.createLinearGradient(0, 0, 0, H * .72); const w = v.weather === "晴れ" ? Math.min(1, early + late) : 0;
    g.addColorStop(0, mix(s[0], "#5a83b4", w * .6)); g.addColorStop(1, mix(s[1], "#f7cfa2", w * .85)); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
    if (v.weather === "晴れ") { const sx = W * (.86 - (v.hour - 8) * .07), sy = H * (.3 - (v.hour - 8) * .035); circ(sx, sy, H * .09, "rgba(255,244,214,.28)"); circ(sx, sy, H * .045, "#fff6dc"); }
    cx.fillStyle = v.weather === "晴れ" ? "rgba(255,255,255,.65)" : "rgba(255,255,255,.35)";
    for (let i = 0; i < 6; i++) { const x = ((i * 317 + 90 - scroll * .012 * (1 + i % 3 * .3)) % (W + 420) + W + 420) % (W + 420) - 210, y = H * (.08 + (i * 37 % 23) / 100), w2 = 90 + i * 23 % 80; cx.beginPath(); cx.ellipse(x, y, w2, 9 + i % 3 * 3, 0, 0, TAU); cx.ellipse(x + w2 * .3, y - 9, w2 * .45, 11, 0, 0, TAU); cx.fill(); }
  };
  /* ---- 遠景 ---- */
  const BD = { city: ["skyline"], town: ["hills"], bridge: ["skyline"], sea: ["fuji", "sea"], seabridge: ["fuji", "sea"], pine: ["hills", "sea"], hill: ["hills"], onsen: ["mts"], mountain: ["mts"], summit: ["fuji", "mts"], lake: ["fuji", "lakeside"], campus: ["hills"], stadium: ["hills"], camp: ["mts"] };
  const hor = () => H * .58;
  const RH = () => Math.min(H * .34, W * .5);
  const range = (f, base, amp, k, spd, off) => { const o = scroll * spd + off; cx.beginPath(); cx.moveTo(0, H); for (let x = 0; x <= W + 12; x += 12) { const u = (x + o) / k; cx.lineTo(x, base - amp * (.55 + .28 * Math.sin(u) + .17 * Math.sin(u * 2.3 + 1.3) + .08 * Math.sin(u * 5.1))); } cx.lineTo(W, H); cx.closePath(); cx.fillStyle = f; cx.fill(); };
  const drawBack = (v, dt) => {
    const want = BD[v.land] || ["hills"], y = hor(), cold = v.season === "winter";
    for (const k of ["fuji", "skyline", "hills", "mts", "sea", "lakeside"]) { const t = want.includes(k) ? 1 : 0; if (bdA[k] == null || v.still) bdA[k] = t; bdA[k] += (t - bdA[k]) * Math.min(1, dt * .9); }
    const lay = (k, fn) => { if (bdA[k] > .02) { cx.save(); cx.globalAlpha = bdA[k]; fn(); cx.restore(); } };
    lay("fuji", () => {
      if (v.weather !== "晴れ") cx.globalAlpha *= .25;
      const x = W * .68 - (scroll * .003) % 60, b = y + 6, h = H * .3, w = h * 2.5;
      cx.beginPath(); cx.moveTo(x - w, b); cx.quadraticCurveTo(x - w * .32, b - h * .34, x - h * .16, b - h); cx.lineTo(x + h * .15, b - h * .985); cx.quadraticCurveTo(x + w * .33, b - h * .34, x + w, b); cx.closePath(); cx.fillStyle = "#6f8fb0"; cx.fill();
      cx.save(); cx.clip(); poly([[x - w, b - h * 1.1], [x + w, b - h * 1.1], [x + w * .4, b - h * .52], [x + h * .3, b - h * .5], [x + h * .2, b - h * .62], [x + h * .06, b - h * .43], [x - h * .1, b - h * .62], [x - h * .24, b - h * .46], [x - h * .36, b - h * .58], [x - w * .5, b - h * .5]], "#f5f9fc"); cx.restore();
    });
    lay("skyline", () => {
      for (const [spd, col, hmax, bw, o] of [[.02, "#a9bccb", .34, 46, 3], [.05, "#8299ab", .25, 60, 11]]) {
        const first = Math.floor(scroll * spd / bw) - 1;
        for (let i = first; i < first + W / bw + 3; i++) { const r = Math.abs(Math.sin(i * 12.9898 + o) * 43758.5453) % 1, r2 = Math.abs(Math.sin(i * 78.233 + o) * 12543.7) % 1, x = i * bw - scroll * spd, h = H * hmax * (.35 + .65 * r); rect(x, y - h + 8, bw * (.7 + .28 * r2), h, col); if (r2 > .55) rect(x + bw * .28, y - h - 6, bw * .22, 14, col);
          cx.fillStyle = "rgba(255,255,255,.2)"; for (let k = 1; k < h / 13; k++) if ((k + i) % 3) cx.fillRect(x + 6, y - h + 8 + k * 12, bw * .5, 4); }
      }
    });
    lay("hills", () => { range(cold ? "#9fb3b0" : "#94b7a0", y + 14, H * .13, 190, .03, 0); range(cold ? "#7f9789" : "#6f9f74", y + 16, H * .085, 120, .07, 400); });
    lay("mts", () => { range("#8ea6ad", y + 10, H * .42, 230, .025, 100); range(cold ? "#6e877c" : "#5c8f6c", y + 16, H * .3, 170, .06, 720); range(cold ? "#4d6a58" : "#3f7650", y + 22, H * .19, 95, .12, 260); });
    lay("sea", () => { rect(0, y - 2, W, H * .12, "#3f7ea3"); rect(0, y - 2, W, 3, "#8fc0d4"); cx.fillStyle = "rgba(255,255,255,.55)"; for (let i = 0; i < 26; i++) { const x = ((i * 97 - scroll * (.1 + i % 5 * .05)) % (W + 80) + W + 80) % (W + 80) - 40; cx.fillRect(x, y + 5 + (i * 7 % 9) * H * .009, 16 + i % 4 * 9, 1.6); } });
    lay("lakeside", () => { range("#7d9a94", y + 4, H * .16, 210, .02, 80); rect(0, y, W, H * .12, "#4c7f98"); cx.fillStyle = "rgba(255,255,255,.4)"; for (let i = 0; i < 18; i++) { const x = ((i * 131 - scroll * .12) % (W + 80) + W + 80) % (W + 80) - 40; cx.fillRect(x, y + 7 + i % 6 * 6, 40, 1.4); }
      const tx = W * .3 - (scroll * .04) % (W * .2); rect(tx, y - 14, 5, 34, "#c23a1a"); rect(tx + 27, y - 14, 5, 34, "#c23a1a"); rect(tx - 7, y - 20, 46, 6, "#c23a1a"); rect(tx - 1, y - 8, 34, 4, "#c23a1a"); });
  };

  /* ---- 沿道の物 ---- */
  const tree = (x, y, h, c, trunk) => { rect(x - h * .035, y - h * .45, h * .07, h * .45, trunk || "#6a5442"); circ(x, y - h * .66, h * .27, shade(c, -.14)); circ(x - h * .14, y - h * .58, h * .2, c); circ(x + h * .13, y - h * .72, h * .19, shade(c, .1)); };
  const bare = (x, y, h) => { cx.strokeStyle = "#7a6655"; cx.lineCap = "round"; const br = (x0, y0, a, l, w) => { if (l < h * .06) return; const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l; cx.lineWidth = w; cx.beginPath(); cx.moveTo(x0, y0); cx.lineTo(x1, y1); cx.stroke(); br(x1, y1, a - .42, l * .66, w * .62); br(x1, y1, a + .36, l * .62, w * .6); }; br(x, y, -1.57, h * .36, h * .05); };
  const pine = (x, y, h, s) => { cx.strokeStyle = "#5d4a3a"; cx.lineWidth = h * .06; cx.lineCap = "round"; cx.beginPath(); cx.moveTo(x, y); cx.quadraticCurveTo(x + h * .1 * s, y - h * .4, x - h * .04 * s, y - h * .85); cx.stroke(); for (const [dx, dy, w] of [[.2, .5, .24], [-.2, .62, .26], [.12, .76, .26], [-.05, .92, .24]]) { cx.fillStyle = "#2f5a41"; cx.beginPath(); cx.ellipse(x + dx * h * s, y - dy * h, w * h, h * .085, 0, 0, TAU); cx.fill(); cx.fillStyle = "#437456"; cx.beginPath(); cx.ellipse(x + dx * h * s, y - dy * h - h * .025, w * h * .8, h * .045, 0, 0, TAU); cx.fill(); } };
  const cedar = (x, y, h) => { rect(x - h * .025, y - h * .2, h * .05, h * .2, "#5b4838"); for (let i = 0; i < 4; i++) { const w = h * (.21 - i * .04), b = y - h * (.13 + i * .2); poly([[x - w, b], [x, b - h * .34], [x + w, b]], i % 2 ? "#33614a" : "#2b553f"); } };
  const win = (x, y, w, h, c, r, cc, col) => { cx.fillStyle = col || "rgba(214,232,240,.85)"; for (let i = 0; i < c; i++) for (let j = 0; j < r; j++) cx.fillRect(x + w * (i + .22) / c, y + h * (j + .24) / r, w / c * .56, h / r * .5); };
  const bldg = (o, x, y) => { const w = o.w, h = o.h; rect(x, y - h, w, h, o.c); rect(x + w * .86, y - h, w * .14, h, shade(o.c, -.14)); win(x + 4, y - h + 6, w * .82, h - 34, Math.max(2, Math.round(w / 26)), Math.max(2, Math.round(h / 28))); rect(x, y - 26, w * .86, 26, shade(o.c, -.3)); rect(x + 5, y - 22, w * .34, 17, "#f5e9bd"); rect(x + w * .46, y - 22, w * .34, 17, "#cfe2e8"); rect(x - 2, y - 31, w * .9, 6, o.a); };
  const house = (o, x, y) => { const w = o.w, h = o.h; rect(x, y - h, w, h, o.c); poly([[x - 8, y - h], [x + w * .16, y - h - h * .42], [x + w * .84, y - h - h * .42], [x + w + 8, y - h]], o.a); cx.strokeStyle = "rgba(0,0,0,.14)"; cx.lineWidth = 1; for (let i = 1; i < 4; i++) { cx.beginPath(); cx.moveTo(x - 8 + i * 5, y - h - h * .42 * i / 4); cx.lineTo(x + w + 8 - i * 5, y - h - h * .42 * i / 4); cx.stroke(); } rect(x + w * .12, y - h * .72, w * .28, h * .32, "#dbe9ee"); rect(x + w * .12 + w * .135, y - h * .72, 2, h * .32, "#7e8a8e"); rect(x + w * .58, y - h * .74, w * .2, h * .74, shade(o.c, -.35)); };
  const ryokan = (o, x, y) => { const w = o.w * 1.35, h = o.h * 1.2; for (let f = 0; f < 3; f++) { const b = y - f * h * .4, ww = w * (1 - f * .1), xx = x + (w - ww) / 2; rect(xx, b - h * .32, ww, h * .32, "#efe3cb"); cx.fillStyle = "#7b5137"; for (let i = 0; i <= 6; i++) cx.fillRect(xx + ww * i / 6 - 1.5, b - h * .32, 3, h * .32); cx.fillRect(xx, b - h * .13, ww, 3); poly([[xx - 11, b - h * .32], [xx + 8, b - h * .43], [xx + ww - 8, b - h * .43], [xx + ww + 11, b - h * .32]], "#455a63"); } rect(x + w * .4, y - h * .26, w * .2, h * .26, "#8e2f25"); };
  const crowdCols = ["#d9534a", "#2f6fab", "#f0c04a", "#3e8a63", "#8b5aa8", "#e88b3a", "#47525e", "#e9e4da", "#5fb0c4"];
  const person = (x, y, h, c, i, wave) => { rect(x - h * .085, y - h * .4, h * .17, h * .4, "#39434e"); cx.fillStyle = c; cx.beginPath(); cx.ellipse(x, y - h * .56, h * .15, h * .24, 0, 0, TAU); cx.fill(); circ(x, y - h * .87, h * .105, "#e8bd98"); cx.fillStyle = i % 3 ? "#2c2623" : "#6d5b4c"; cx.beginPath(); cx.arc(x, y - h * .9, h * .108, Math.PI, TAU); cx.fill();
    if (i % 2 === 0) { const a = -1.2 + Math.sin(tm * 9 + i * 1.7) * .35 * wave, hx = x + Math.cos(a) * h * .3, hy = y - h * .66 + Math.sin(a) * h * .3; cx.strokeStyle = c; cx.lineWidth = h * .07; cx.lineCap = "round"; cx.beginPath(); cx.moveTo(x + h * .08, y - h * .66); cx.lineTo(hx, hy); cx.stroke(); cx.strokeStyle = "#8a7a62"; cx.lineWidth = 1.4; cx.beginPath(); cx.moveTo(hx, hy); cx.lineTo(hx, hy - h * .36); cx.stroke(); rect(hx, hy - h * .36, h * .25, h * .17, i % 4 ? "#fbfbf8" : "#d9382c"); if (i % 4) rect(hx, hy - h * .3, h * .25, h * .055, i % 4 === 2 ? "#2f6fab" : "#3e8a63"); } };
  const spawn = (land, x, v) => {
    const o = { x, land, r: rr(), r2: rr() }; const big = Math.min(1.25, H / 520);
    const S = { city: [["bldg", 1]], town: [["house", .62], ["tree", .2], ["bldg", .18]], bridge: [["none", 1]], sea: [["pine", .55], ["none", .45]], seabridge: [["none", 1]], pine: [["pine", .85], ["house", .15]], hill: [["house", .35], ["tree", .65]], onsen: [["ryokan", .6], ["cedar", .4]], mountain: [["cedar", 1]], summit: [["cedar", .35], ["bush", .65]], lake: [["pine", .5], ["cedar", .3], ["none", .2]], campus: [["season", .8], ["none", .2]], camp: [["cedar", .7], ["bush", .3]] }[land] || [["tree", 1]];
    let q = rr(); o.k = S[S.length - 1][0]; for (const [k, p] of S) { if (q < p) { o.k = k; break; } q -= p; }
    o.w = (o.k === "bldg" ? 84 + rr() * 80 : 74 + rr() * 40) * big; o.h = (o.k === "bldg" ? (land === "city" ? 130 + rr() * 130 : 90 + rr() * 50) : o.k === "house" ? 56 + rr() * 18 : 90 + rr() * 60) * big;
    o.c = pickc(o.k === "bldg" ? ["#c9c2b6", "#aebac2", "#d6cdbb", "#97a7b2", "#bda99a", "#e0ddd4"] : ["#efe6d6", "#e2d5c1", "#d9dfe0", "#eadfd0", "#cfc5b4"]); o.a = pickc(["#5a6a74", "#7b4a3c", "#3f5566", "#7f6f58", "#b04a35"]);
    o.gap = o.k === "none" ? 90 : o.w * (o.k === "bldg" ? 1.04 : o.k === "cedar" ? .5 + rr() * .4 : o.k === "bush" ? .6 : 1.15 + rr() * .5); return o;
  };
  const pickc = a => a[Math.floor(rr() * a.length)];
  const drawObj = (o, x, y, v) => { const s = v.season; switch (o.k) { case "bldg": bldg(o, x, y); break; case "house": house(o, x, y); break; case "ryokan": ryokan(o, x, y); break; case "pine": pine(x + o.w / 2, y, o.h, o.r > .5 ? 1 : -1); break; case "cedar": cedar(x + o.w / 2, y, o.h * 1.25); break; case "bush": cx.fillStyle = s === "winter" ? "#a08f64" : "#6f9a55"; cx.beginPath(); cx.ellipse(x + o.w / 2, y, o.w * .6, o.h * .2, 0, Math.PI, TAU); cx.fill(); break; case "tree": s === "winter" && o.r > .45 ? bare(x + o.w / 2, y, o.h * 1.1) : tree(x + o.w / 2, y, o.h, "#5b8a55"); break; case "season": if (s === "winter") bare(x + o.w / 2, y, o.h * 1.25); else tree(x + o.w / 2, y, o.h * 1.2, s === "spring" ? "#f0b7c8" : s === "autumn" ? (o.r > .5 ? "#d98a35" : "#b8482f") : "#4f8f4d"); break; } };
  const strip = (name, spd, y, make, draw) => {
    const l = layers[name] || (layers[name] = { list: [], end: null }); const off = scroll * spd; if (l.end == null || l.end < off - 200) { l.list = []; l.end = off - 160; }
    while (l.end < off + W + 260) { const o = make(l.end); l.list.push(o); l.end += o.gap; }
    while (l.list.length && l.list[0].x + 340 < off) l.list.shift();
    for (const o of l.list) draw(o, o.x - off, y);
  };

  /* ---- 選手 ---- */
  const limb = (x0, y0, x1, y1, w0, w1, c) => { const a = Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a); poly([[x0 + ca * w0, y0 + sa * w0], [x1 + ca * w1, y1 + sa * w1], [x1 - ca * w1, y1 - sa * w1], [x0 - ca * w0, y0 - sa * w0]], c); circ(x0, y0, w0, c); circ(x1, y1, w1, c); };
  const SKIN = ["#e3b18a", "#d8a27a", "#e9bd98", "#cf9870"], HAIR = ["#1f1b1a", "#2b2320", "#3a2c25", "#17151a"], SHOE = ["#ff5a7a", "#ff5a7a", "#d8f03a", "#ff8a3a", "#35c9bd", "#f3f3ef", "#3b62d8"];
  const runner = (x, y, h, ph, o) => {
    const sk = SKIN[(o.look || 0) % 4], skd = shade(sk, -.2), hair = HAIR[(o.look || 0) % 4], hs = (o.look || 0) * 5 % 7, shoe = o.shoe || SHOE[(o.look || 0) * 3 % 7], c1 = o.c1, c1d = shade(c1, -.22), tired = o.tired || 0, stand = o.stand;
    const sw = stand ? 0 : 1, lean = stand ? .02 : .13 + tired * .08;
    const reachY = p => { if (stand) return h * .5; const th = .2 + .74 * Math.sin(p), kn = .22 + 1.45 * Math.pow(Math.max(0, Math.cos(p + .25)), 1.25); return (Math.cos(th) + Math.cos(th - kn)) * h * .245; };
    const low = Math.max(reachY(ph), reachY(ph + Math.PI)), hipH = stand ? h * .5 : low + h * .03 + Math.pow(Math.abs(Math.sin(ph + .35)), 3) * h * .035;
    cx.fillStyle = "rgba(20,28,32,.24)"; cx.beginPath(); cx.ellipse(x + h * .02, y + h * .01, h * (.2 + .05 * Math.cos(ph * 2) * sw), h * .026, 0, 0, TAU); cx.fill();
    const hx = x, hy = y - hipH, nx = hx + Math.sin(lean) * h * .33, ny = hy - Math.cos(lean) * h * .33;
    const leg = p => { const th = stand ? .05 : .2 + .74 * Math.sin(p), kn = stand ? .06 : .22 + 1.45 * Math.pow(Math.max(0, Math.cos(p + .25)), 1.25); const kx = hx + Math.sin(th) * h * .245, ky = hy + Math.cos(th) * h * .245, sa = th - kn, fx = kx + Math.sin(sa) * h * .245, fy = ky + Math.cos(sa) * h * .245; return { kx, ky, fx, fy, sa, th }; };
    const drawLeg = (l, far) => { const s = far ? skd : sk; limb(hx, hy, l.kx, l.ky, h * .058, h * .037, s); limb(l.kx, l.ky, l.fx, l.fy, h * .037, h * .02, s); limb(hx, hy, L(hx, l.kx, .52), L(hy, l.ky, .52), h * .066, h * .06, far ? shade(o.c3 || c1, -.32) : shade(o.c3 || c1, -.1));
      limb(L(l.kx, l.fx, .82), L(l.ky, l.fy, .82), l.fx, l.fy, h * .024, h * .022, "#f4f4f0"); const fa = l.sa + 1.32, ex = l.fx + Math.sin(fa) * h * .085, ey = l.fy + Math.cos(fa) * h * .085, bx = l.fx - Math.sin(fa) * h * .03, by = l.fy - Math.cos(fa) * h * .03 + h * .012; limb(bx, by, ex, ey + h * .004, h * .026, h * .017, far ? shade(shoe, -.25) : shoe); };
    const shx = L(hx, nx, .9), shy = L(hy, ny, .9);
    const drawArm = (p, far) => { let a = stand ? .25 : -.15 - .72 * Math.sin(p), e = stand ? .3 : 1.62 - .25 * Math.sin(p); if (o.reach && !far) { a = o.reach > 0 ? 1.45 : -1.25; e = .15; } const ex = shx + Math.sin(a) * h * .155, ey = shy + Math.cos(a) * h * .155, f = a + e, wx = ex + Math.sin(f) * h * .15, wy = ey + Math.cos(f) * h * .15; const s = far ? skd : sk; limb(shx, shy, ex, ey, h * .036, h * .026, s); if (o.sleeve) limb(ex, ey, wx, wy, h * .029, h * .023, far ? shade(o.sleeve, -.2) : o.sleeve); else limb(ex, ey, wx, wy, h * .026, h * .017, s); circ(wx + Math.sin(f) * h * .015, wy + Math.cos(f) * h * .015, h * .024, o.glove || s); return [wx, wy]; };
    const l1 = leg(ph), l2 = leg(ph + Math.PI); const fw = Math.sin(ph + .6) * h * .02;
    drawArm(ph, true); drawLeg(l2, true);
    /* 胴 */
    const px = -Math.cos(lean), dir = [Math.sin(lean), -Math.cos(lean)], nor = [Math.cos(lean), Math.sin(lean)]; const pt = (u, w) => [hx + dir[0] * u * h + nor[0] * w * h, hy + dir[1] * u * h + nor[1] * w * h];
    const body = [pt(-.05, -.072), pt(.12, -.066), pt(.24, -.082), pt(.315, -.05), pt(.335, .0), pt(.31, .045), pt(.24, .082), pt(.12, .068), pt(-.05, .07)];
    cx.beginPath(); cx.moveTo(...body[0]); cx.lineTo(...body[1]); cx.quadraticCurveTo(...body[2], ...body[3]); cx.lineTo(...body[4]); cx.lineTo(...body[5]); cx.quadraticCurveTo(...body[6], ...body[7]); cx.lineTo(...body[8]); cx.closePath(); cx.fillStyle = c1; cx.fill();
    cx.save(); cx.clip(); poly([pt(-.06, -.09), pt(.34, -.1), pt(.34, -.045), pt(-.06, -.03)], c1d); poly([pt(.03, -.1), pt(.065, -.1), pt(.065, .1), pt(.03, .1)], o.c2); cx.restore();
    if (o.bib !== false) { const b = [pt(.215, -.01), pt(.215, .068), pt(.115, .062), pt(.115, -.014)]; poly(b, "#fdfdfb"); cx.save(); cx.translate(...pt(.165, .027)); cx.rotate(lean); cx.fillStyle = "#1a2226"; cx.font = `700 ${h * .062}px 'BIZ UDPGothic',sans-serif`; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText(o.no || "", 0, 0); cx.restore(); }
    if (o.sash && !o.noSash) { const a = pt(.318, -.02), b = pt(.02, .064), sw2 = h * .021; cx.strokeStyle = "rgba(10,20,25,.35)"; cx.lineWidth = sw2 * 2 + h * .008; cx.lineCap = "butt"; cx.beginPath(); cx.moveTo(...a); cx.quadraticCurveTo(...pt(.17, .1), ...b); cx.stroke(); cx.strokeStyle = o.sash; cx.lineWidth = sw2 * 2; cx.stroke(); const c = pt(.03, -.07); cx.lineWidth = sw2 * 1.7; cx.beginPath(); cx.moveTo(...pt(.05, -.055)); cx.quadraticCurveTo(c[0] - h * .06, c[1] + h * .01 + fw, c[0] - h * .12, c[1] + h * .05 + fw * 2); cx.stroke(); }
    drawLeg(l1, false);
    /* 頭 */
    const hd = pt(.43, .022 + tired * .02), rd = h * .062; limb(...pt(.32, .0), ...pt(.39, .012), h * .03, h * .028, skd); cx.fillStyle = sk; cx.beginPath(); cx.ellipse(hd[0], hd[1], rd * .92, rd * 1.12, lean, 0, TAU); cx.fill(); poly([[hd[0] + rd * .8, hd[1] - rd * .1], [hd[0] + rd * 1.12, hd[1] + rd * .22], [hd[0] + rd * .78, hd[1] + rd * .34]], sk);
    cx.fillStyle = hs === 0 ? shade(hair, .22) : hair; cx.beginPath(); cx.arc(hd[0] - rd * .06, hd[1] - rd * (hs === 0 ? .12 : hs > 4 ? .26 : .2), rd * (hs === 0 ? .97 : hs > 4 ? 1.1 : 1.03), Math.PI * (hs === 3 ? .66 : .78), Math.PI * 1.93); cx.quadraticCurveTo(hd[0] + rd * .3, hd[1] - rd * .45, hd[0] - rd * .02, hd[1] - rd * .3); cx.lineTo(hd[0] - rd * .28, hd[1] + rd * .15); cx.closePath(); cx.fill(); if (hs > 4) poly([[hd[0] + rd * .2, hd[1] - rd * 1.28], [hd[0] + rd * 1.08, hd[1] - rd * .72], [hd[0] + rd * .86, hd[1] - rd * .36], [hd[0] + rd * .1, hd[1] - rd * .6]], hair); if (hs === 3) poly([[hd[0] - rd * 1.02, hd[1] - rd * .1], [hd[0] - rd * .5, hd[1]], [hd[0] - rd * .55, hd[1] + rd * .8], [hd[0] - rd * 1.0, hd[1] + rd * .62]], hair); if (o.look % 11 === 4) { cx.fillStyle = "#22262a"; cx.fillRect(hd[0] + rd * .1, hd[1] - rd * .28, rd * .88, rd * .36); }
    if (o.look % 5 === 2) { cx.strokeStyle = o.c2; cx.lineWidth = rd * .3; cx.beginPath(); cx.moveTo(hd[0] - rd * .95, hd[1] - rd * .25); cx.lineTo(hd[0] + rd * .85, hd[1] - rd * .5); cx.stroke(); } circ(hd[0] - rd * .12, hd[1] + rd * .12, rd * .2, skd);
    cx.fillStyle = "#20191a"; cx.fillRect(hd[0] + rd * .48, hd[1] - rd * .16, rd * .2, rd * (tired > .5 ? .1 : .26)); cx.fillStyle = "#8a4a3d"; cx.beginPath(); cx.ellipse(hd[0] + rd * .62, hd[1] + rd * .55, rd * .2, rd * (.08 + tired * .14), 0, 0, TAU); cx.fill();
    const hand = drawArm(ph + Math.PI, false); if (o.hold) { cx.strokeStyle = o.sash; cx.lineWidth = h * .04; cx.beginPath(); cx.moveTo(hand[0] - h * .05, hand[1] + fw); cx.quadraticCurveTo(hand[0], hand[1] - h * .02, hand[0] + h * .16, hand[1] + h * .03 - fw); cx.stroke(); }
    if (tired > .35 && !stand) { cx.fillStyle = "rgba(190,226,240,.9)"; for (let i = 0; i < 3; i++) { const q = (tm * 1.7 + i * .33) % 1; circ(hd[0] - rd * (1.1 + q * 1.8), hd[1] - rd * .3 + q * rd * 1.7, rd * .13 * (1 - q * .5), "rgba(190,226,240,.9)"); } }
    return { hx: hd[0], hy: hd[1] - rd * 1.4 };
  };
  const car = (x, y, s, c, coach) => { rect(x, y - s * .62, s * 1.75, s * .5, "#eef1f2"); poly([[x + s * .02, y - s * .6], [x + s * .1, y - s * 1.06], [x + s * 1.22, y - s * 1.06], [x + s * 1.55, y - s * .6]], "#eef1f2"); poly([[x + s * .72, y - s * .64], [x + s * .72, y - s * .99], [x + s * 1.18, y - s * .99], [x + s * 1.44, y - s * .64]], "#4a5f6b"); rect(x + s * .16, y - s * .99, s * .46, s * .35, "#4a5f6b"); rect(x, y - s * .42, s * 1.75, s * .1, c); rect(x + s * 1.68, y - s * .5, s * .08, s * .1, "#ffe9a8"); if (coach) { circ(x + s * .98, y - s * .82, s * .105, "#e0ae88"); cx.fillStyle = "#2b3a45"; cx.beginPath(); cx.arc(x + s * .98, y - s * .86, s * .11, Math.PI, TAU); cx.fill(); poly([[x + s * 1.1, y - s * .78], [x + s * 1.34, y - s * .88], [x + s * 1.34, y - s * .68]], "#f0c04a"); } for (const w of [.36, 1.38]) { circ(x + s * w, y - s * .12, s * .16, "#20272b"); circ(x + s * w, y - s * .12, s * .075, "#aeb8bd"); } };
  const bike = (x, y, s) => { circ(x + s * .2, y - s * .2, s * .2, "#22292d"); circ(x + s * 1.1, y - s * .2, s * .2, "#22292d"); circ(x + s * .2, y - s * .2, s * .09, "#c3cbd0"); circ(x + s * 1.1, y - s * .2, s * .09, "#c3cbd0"); poly([[x + s * .1, y - s * .5], [x + s * .7, y - s * .62], [x + s * 1.1, y - s * .5], [x + s * .95, y - s * .26], [x + s * .35, y - s * .24]], "#fbfcfc"); poly([[x + s * .84, y - s * .55], [x + s * 1.06, y - s * .84], [x + s * 1.02, y - s * .5]], "#cfe0e8"); limb(x + s * .52, y - s * .58, x + s * .62, y - s * .96, s * .12, s * .13, "#2b5f94"); limb(x + s * .62, y - s * .9, x + s * .92, y - s * .68, s * .06, s * .045, "#2b5f94"); circ(x + s * .66, y - s * 1.14, s * .13, "#fbfcfc"); rect(x + s * .68, y - s * 1.18, s * .12, s * .09, "#33424c"); rect(x, y - s * .6, s * .1, s * .1, "#d23a2e"); };

  /* ---- 1 コマ ----
     v: {land, hour, weather, season, grade, speed, crowd, me, others[], relay, water, title} */
  const draw = (v, dt) => {
    if (!cx) return; dt = Math.min(.05, dt); tm += v.reduced ? 0 : dt; const vel = v.stop ? 0 : (v.speed || 1); if (!v.reduced) scroll += dt * vel * H * .62;
    if (v.land !== curLand) { if (v.jump || !curLand) { layers = {}; bdA = {}; } curLand = v.land; }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); drawSky(v); drawBack(v, v.jump ? 9 : dt);
    const tgt = -Math.atan((v.grade || 0) * 2.1); ang += (tgt - ang) * (v.jump ? 1 : Math.min(1, dt * 1.6));
    const rh = RH(), roadY = H * (W < 600 ? .75 : .765) - (v.lift || 0), mx = W * (v.mx || (W < 600 ? .34 : .36));
    cx.save(); cx.translate(mx, roadY); cx.rotate(ang); cx.translate(-mx, -roadY);
    const X0 = -W * .3, WW = W * 1.6, br = v.land === "bridge" || v.land === "seabridge";
    const ground = { city: "#c7c6bf", town: "#bfc2ab", bridge: "#b9bfc0", seabridge: "#b9bfc0", sea: "#d8cba4", pine: "#b7b98a", hill: "#a9b58c", onsen: "#a8ab90", mountain: "#8fa17c", summit: "#b9ad7c", lake: "#a9b28d", campus: "#9dbb77", stadium: "#8fb86a", camp: "#8fb06c" }[v.land] || "#b8bda6";
    const gy = roadY - rh * .56;
    if (!br) rect(X0, gy, WW, H * 1.4, v.snow ? "#eef3f5" : ground); else { rect(X0, gy, WW, rh * .3, "#c3cacb"); cx.fillStyle = "#93a3a8"; for (let i = 0; i < 30; i++) { const x = ((i * 90 - scroll * .8) % (WW) + WW) % WW + X0; cx.fillRect(x, gy - rh * .28, 5, rh * .28); } rect(X0, gy - rh * .3, WW, 5, "#93a3a8"); rect(X0, gy - rh * .16, WW, 3, "#93a3a8"); }
    /* 建物と木 */
    cx.save(); cx.translate(-W * .15, 0); strip("mid", .55, gy + 3, x => spawn(v.land, x, v), (o, x, y) => drawObj(o, x, y, v)); cx.restore();
    /* 歩道と観客 */
    if (!br) rect(X0, gy, WW, rh * .1, v.snow ? "#e3e9ec" : v.land === "mountain" || v.land === "campus" || v.land === "camp" ? shade(ground.length === 7 ? ground : "#99aa88", -.08) : "#cfcdc4");
    if (v.crowd > 0) { cx.save(); cx.translate(-W * .15, 0); strip("crowd", .8, gy + rh * .12, x => ({ x, gap: 13 + rr() * 16 + (rr() > v.crowd ? 90 + rr() * 240 : 0), c: pickc(crowdCols), i: Math.floor(rr() * 12), s: .5 + rr() * .1 }), (o, x, y) => person(x, y, rh * o.s, o.c, o.i, v.reduced ? 0 : 1)); cx.restore(); }
    if (!br && v.land !== "campus" && v.land !== "camp" && v.land !== "stadium") { cx.fillStyle = "#e9edee"; cx.fillRect(X0, gy + rh * .13, WW, rh * .035); for (let i = 0; i < 40; i++) { const x = ((i * 70 - scroll * .9) % WW + WW) % WW + X0; cx.fillStyle = "#aeb8bb"; cx.fillRect(x, gy + rh * .13, 4, rh * .11); } }
    /* 路面 */
    const ry = gy + rh * .24, dirt = v.land === "campus" || v.land === "camp" || v.land === "stadium"; rect(X0, ry, WW, H, dirt ? "#c79a72" : v.weather === "小雨" ? "#5c666b" : "#70787c"); rect(X0, ry, WW, 3, dirt ? "#e6cdb2" : "#e8ecec");
    if (v.weather === "小雨") { cx.fillStyle = "rgba(210,226,232,.2)"; for (let i = 0; i < 12; i++) { const x = ((i * 190 - scroll) % WW + WW) % WW + X0; cx.beginPath(); cx.ellipse(x, ry + rh * (.3 + i % 4 * .22), 60, 5, 0, 0, TAU); cx.fill(); } }
    cx.fillStyle = dirt ? "rgba(255,255,255,.75)" : "#eef1f0"; const ly = roadY + rh * .36; if (dirt) { cx.fillRect(X0, ly, WW, 4); cx.fillRect(X0, ly - rh * .5, WW, 3); } else for (let i = 0; i < 16; i++) { const x = ((i * 170 - scroll) % (WW) + WW) % WW + X0; poly([[x, ly], [x + 86, ly], [x + 82, ly + 7], [x - 5, ly + 7]], "#eef1f0"); }
    /* 中継所・ゴール */
    if (v.relay) { const lx = v.relay.x != null ? mx + v.relay.x : W * .62; poly([[lx, ry + 3], [lx + 12, ry + 3], [lx - 4, H * 1.3], [lx - 22, H * 1.3]], "#fff"); const bx = v.stop ? Math.min(lx + 10, W - rh * 1.4) : lx + 10; rect(bx + 8, gy - rh * .62, 5, rh * .85, "#8b959a"); rect(bx + 8 + rh * 1.25, gy - rh * .62, 5, rh * .85, "#8b959a"); rect(bx, gy - rh * .74, rh * 1.33, rh * .24, "#12302a"); cx.fillStyle = "#fff"; cx.font = `700 ${rh * .135}px 'Hiragino Sans',sans-serif`; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText(v.relay.name, bx + rh * .665, gy - rh * .615); }
    if (v.water != null) { const x = mx + v.water; for (let i = 0; i < 3; i++) person(x + i * 26, gy + rh * .22, rh * .62, "#3a86c8", i * 2, 1); }
    if (v.mark) { const x = mx + v.mark.x; rect(x, gy - rh * .5, 4, rh * .7, "#8b959a"); rect(x - rh * .34, gy - rh * .62, rh * .72, rh * .2, "#1f5c8c"); cx.fillStyle = "#fff"; cx.font = `700 ${rh * .105}px 'Hiragino Sans',sans-serif`; cx.textAlign = "center"; cx.textBaseline = "middle"; cx.fillText(v.mark.name, x + rh * .02, gy - rh * .515); }
    /* 選手（奥の車線から手前へ） */
    const all = (v.others || []).map(o => ({ ...o, x: mx + o.dx, lane: o.lane })), labels = []; if (v.me) all.push({ ...v.me, x: mx, lane: 0, isMe: true }); all.sort((a, b) => a.lane - b.lane);
    if (v.car) car(Math.max(-rh * .9, mx - rh * 2.3 + Math.sin(tm * .7) * 6), roadY - rh * .08, rh * .74, v.me ? v.me.sash : "#c23a1a", true);
    if (v.lead) bike(mx + rh * 1.75 + Math.sin(tm * .5) * 8, roadY - rh * .12, rh * .62);
    for (const o of all) { const hh = rh * (1 + o.lane * .05) * (.94 + (o.look || 0) * 37 % 12 * .01), yy = roadY + o.lane * rh * .1; if (o.x < -rh || o.x > W * 1.15 + rh) continue; const cad = (o.stand ? 0 : tm * (8.9 + (o.look % 7) * .13) + (o.ph || 0)); const p = runner(o.x, yy, hh, cad, o); if (o.label) labels.push({ x: p.hx, y: p.hy, t: o.label, me: o.isMe }); }
    /* 名札（重なるときは上へ） */
    cx.font = `700 ${Math.max(11, Math.min(13, rh * .075))}px 'Hiragino Sans','Hiragino Sans',sans-serif`; cx.textAlign = "center"; cx.textBaseline = "middle"; labels.sort((a, b) => (b.me ? 1 : 0) - (a.me ? 1 : 0)); const put = [];
    for (const l of labels) { const w = cx.measureText(l.t).width + 14; let y = l.y - 14; for (let g = 0; g < 7; g++) { if (put.some(q => Math.abs(q.x - l.x) < (q.w + w) / 2 + 3 && Math.abs(q.y - y) < 20)) y -= 21; } put.push({ x: l.x, y, w }); cx.fillStyle = l.me ? "#c23a1a" : "rgba(12,26,34,.88)"; cx.fillRect(l.x - w / 2, y - 10, w, 20); cx.fillStyle = "#fff"; cx.fillText(l.t, l.x, y + .5); }
    cx.restore();
    /* 雨・雪・花びら */
    const pn = v.reduced ? 0 : v.weather === "雪" ? 90 : v.weather === "小雨" ? 110 : v.season === "spring" ? 26 : 0;
    for (let i = 0; i < pn; i++) { const sx = i * 137.5, sp = v.weather === "小雨" ? 620 : 60 + i % 5 * 18; const x = ((sx - tm * (v.weather === "小雨" ? 140 : 70 + vel * 90)) % (W + 40) + W + 40) % (W + 40) - 20, y = (i * 71 + tm * sp) % (H + 20) - 10; if (v.weather === "小雨") { cx.strokeStyle = "rgba(225,236,242,.5)"; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x - 3, y + 13); cx.stroke(); } else circ(x + Math.sin(tm + i) * 6, y, v.weather === "雪" ? 1.6 + i % 3 : 2.4, v.weather === "雪" ? "rgba(255,255,255,.92)" : "#f6cdd9"); }
  };
  return { init, resize, draw, size: () => ({ W, H, rh: RH() }) };
})();
