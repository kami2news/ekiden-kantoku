/* 駅伝監督：計算部分（画面なしでも動く） */
const Engine = (() => {
  "use strict";
  /* ---------- 乱数（種つき） ---------- */
  const R = { s: 1 };
  const rnd = () => { R.s = (R.s + 0x6D2B79F5) | 0; let t = Math.imul(R.s ^ (R.s >>> 15), 1 | R.s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const gauss = () => { let u = 0; for (let i = 0; i < 6; i++) u += rnd(); return (u - 3) / 0.7071; };
  const pick = a => a[Math.floor(rnd() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- コース ----------
     距離と区間記録は公表値（2026 年 9 月時点）。標高は地形のおおよその形（m）。
     5 区は小田原側 約 36 m → 国道 1 号最高点 874 m。 */
  const LEGS = [
    { n: 1, d: 21.3, from: "大手町", to: "鶴見", rec: 3628, kind: "集団の駆け引き", tag: 1,
      prof: [[0, 4], [3, 5], [6, 4], [8.5, 9], [10, 5], [17.2, 4], [17.8, 11], [18.6, 4], [21.3, 4]],
      marks: [[7.8, "品川"], [13.5, "大森"], [16.1, "蒲田"], [17.8, "六郷橋"]],
      land: [[0, "city"], [7, "town"], [17.3, "bridge"], [18.8, "town"]], note: "平らで速い。終盤の六郷橋で誰かが仕掛ける。" },
    { n: 2, d: 23.1, from: "鶴見", to: "戸塚", rec: 3909, kind: "エースが競う最長区間", tag: 1,
      prof: [[0, 4], [8.2, 5], [12.5, 8], [13.8, 22], [15.3, 56], [16.5, 32], [18.5, 38], [20, 24], [21.2, 34], [22.4, 58], [23.1, 52]],
      marks: [[8.2, "横浜駅前"], [12.7, "保土ケ谷"], [15.2, "権太坂"], [21.6, "戸塚の壁"]],
      land: [[0, "town"], [6.5, "city"], [10.5, "town"], [13.5, "hill"], [17, "town"], [20.5, "hill"]], note: "権太坂と、中継所目前の「戸塚の壁」。後半に力を残したい。" },
    { n: 3, d: 21.4, from: "戸塚", to: "平塚", rec: 3565, kind: "下って海へ", tag: 1,
      prof: [[0, 52], [2, 58], [6, 46], [7.6, 40], [9.2, 12], [11.5, 6], [14.5, 5], [18, 6], [21.4, 5]],
      marks: [[7.7, "遊行寺の坂"], [11.6, "浜須賀"], [14.3, "茅ヶ崎"], [18.1, "湘南大橋"]],
      land: [[0, "town"], [6.5, "hill"], [9.5, "town"], [11.3, "sea"], [17.6, "seabridge"], [18.8, "sea"]], note: "前半は下り。海に出ると風と富士山が待つ。" },
    { n: 4, d: 20.9, from: "平塚", to: "小田原", rec: 3600, kind: "山への準備", tag: 3,
      prof: [[0, 5], [3, 9], [6, 16], [8, 11], [10, 25], [12, 14], [14, 24], [15.5, 9], [18, 14], [20.9, 36]],
      marks: [[4.7, "大磯"], [9.6, "二宮"], [15.2, "酒匂橋"], [17.6, "小田原城下"]],
      land: [[0, "sea"], [3.2, "pine"], [8.2, "town"], [11, "sea"], [14.8, "bridge"], [16, "town"]], note: "細かい上り下りが続く。終わりはゆるい上り。" },
    { n: 5, d: 20.8, from: "小田原", to: "芦ノ湖", rec: 4036, kind: "山上り", tag: 2,
      prof: [[0, 36], [2.5, 75], [3.6, 105], [5, 185], [7, 340], [9.3, 440], [11.7, 610], [14.2, 770], [16.2, 874], [17.5, 815], [18.7, 745], [20.8, 728]],
      marks: [[3.5, "箱根湯本"], [7, "大平台"], [9.4, "宮ノ下"], [11.8, "小涌谷"], [16.2, "最高点 874 m"], [18.8, "元箱根"]],
      land: [[0, "town"], [2.6, "onsen"], [4.4, "mountain"], [8.8, "onsen"], [10, "mountain"], [15, "summit"], [18.4, "lake"]], note: "標高差 約 840 m。上りの得意な選手とそうでない選手で数分の差が出る。" },
    { n: 6, d: 20.8, from: "芦ノ湖", to: "小田原", rec: 3407, kind: "山下り", tag: 2,
      prof: [[0, 728], [2.1, 745], [3.3, 815], [4.6, 874], [6.6, 770], [9.1, 610], [11.5, 440], [13.8, 340], [15.8, 185], [17.2, 105], [18.3, 75], [20.8, 36]],
      marks: [[4.6, "最高点 874 m"], [9, "小涌谷"], [11.4, "宮ノ下"], [13.8, "大平台"], [17.3, "箱根湯本"]],
      land: [[0, "lake"], [2.4, "summit"], [5.8, "mountain"], [10.8, "onsen"], [12, "mountain"], [16.4, "onsen"], [18.2, "town"]], note: "最初の 4.6 km は上り。そのあと一気に下る。湯本からの残り 3 km がきつい。" },
    { n: 7, d: 21.3, from: "小田原", to: "平塚", rec: 3643, kind: "追う者・逃げる者", tag: 3,
      prof: [[0, 36], [2.9, 14], [5.4, 9], [6.9, 24], [8.9, 14], [10.9, 25], [12.9, 11], [14.9, 16], [17.9, 9], [21.3, 5]],
      marks: [[3.3, "小田原城下"], [5.7, "酒匂橋"], [11.3, "二宮"], [16.2, "大磯"]],
      land: [[0, "town"], [5, "bridge"], [6.2, "sea"], [10, "town"], [12.8, "pine"], [17.8, "sea"]], note: "朝の冷え込みから昼へ、気温の差が大きい。" },
    { n: 8, d: 21.4, from: "平塚", to: "戸塚", rec: 3825, kind: "海から坂へ", tag: 3,
      prof: [[0, 5], [3.4, 6], [7, 5], [9.9, 6], [12.2, 12], [13.8, 14], [15.9, 46], [17.5, 44], [19.4, 58], [21.4, 52]],
      marks: [[3.3, "湘南大橋"], [7.1, "茅ヶ崎"], [9.8, "浜須賀"], [15.6, "遊行寺の坂"]],
      land: [[0, "sea"], [2.8, "seabridge"], [4, "sea"], [10.2, "town"], [13.6, "hill"], [17, "town"]], note: "後半の遊行寺の坂で足が止まりやすい。" },
    { n: 9, d: 23.1, from: "戸塚", to: "鶴見", rec: 4035, kind: "復路のエース区間", tag: 1,
      prof: [[0, 52], [0.7, 58], [1.9, 34], [3.1, 24], [4.6, 38], [6.6, 32], [7.8, 56], [9.3, 22], [10.6, 8], [14.9, 5], [23.1, 4]],
      marks: [[7.8, "権太坂"], [10.4, "保土ケ谷"], [14.8, "横浜駅前"], [20.1, "生麦"]],
      land: [[0, "hill"], [3, "town"], [6.6, "hill"], [9.8, "town"], [12.6, "city"], [16.6, "town"]], note: "復路でいちばん長い。逆転もここで起きる。" },
    { n: 10, d: 23.0, from: "鶴見", to: "大手町", rec: 4051, kind: "フィニッシュへ", tag: 3,
      prof: [[0, 4], [2.7, 4], [3.5, 11], [4.1, 4], [11, 5], [13, 9], [15, 5], [23, 4]],
      marks: [[3.5, "六郷橋"], [5.2, "蒲田"], [13.5, "品川"], [21.6, "日本橋"]],
      land: [[0, "town"], [2.6, "bridge"], [4, "town"], [13, "city"]], note: "優勝とシード権が決まる。日本橋を渡って大手町へ。" },
  ];
  let acc = 0; LEGS.forEach(l => { l.start = acc; acc += l.d; l.end = acc; acc = Math.round(acc * 10) / 10; });
  LEGS.forEach(l => { l.start = Math.round(l.start * 10) / 10; l.end = Math.round(l.end * 10) / 10; });
  const TOTAL = 217.1, HALF = 107.5;
  const CATS = { 1: "主要区間", 2: "山", 3: "つなぎ" };
  const elev = (leg, km) => { const p = leg.prof; for (let i = 1; i < p.length; i++) if (km <= p[i][0]) { const a = p[i - 1], b = p[i]; return a[1] + (b[1] - a[1]) * (km - a[0]) / (b[0] - a[0]); } return p[p.length - 1][1]; };
  const grade = (leg, km) => { const a = Math.max(0, km - .25), b = Math.min(leg.d, km + .25); return (elev(leg, b) - elev(leg, a)) / ((b - a) * 1000); };
  const landAt = (leg, km) => { let t = leg.land[0][1]; for (const l of leg.land) if (km >= l[0]) t = l[1]; return t; };
  /* 運営管理車から声をかけられる地点：5・10・15 km、残り 3 km、残り 1 km */
  const callPoints = leg => [5, 10, 15, Math.round((leg.d - 3) * 10) / 10, Math.round((leg.d - 1) * 10) / 10];
  const WATER = [10, 15];

  /* ---------- 名前 ---------- */
  const SEI = "相沢 青木 秋元 浅野 新井 荒川 飯島 石原 市川 今井 岩瀬 上原 内田 江口 遠藤 大石 大西 岡部 小川 沖田 奥村 尾崎 梶原 片桐 金子 上村 川口 河野 菊地 北川 木下 久保 倉田 黒木 小池 小島 後藤 小松 近藤 斉木 坂口 桜井 笹本 沢田 篠原 柴田 島崎 清水 白石 杉山 須藤 関口 高木 高瀬 滝沢 竹内 田島 立花 辻本 津田 手塚 土屋 寺島 戸田 冨永 中尾 永井 長沢 成瀬 新田 西尾 野口 野村 橋本 長谷 服部 浜田 早川 原口 東野 平井 広瀬 福島 藤井 藤原 古川 星野 堀内 前田 牧野 松永 丸山 三浦 水野 宮本 村上 森川 矢島 安田 山根 湯浅 横田 吉岡 米山 若林 渡会 和久井".split(" ");
  const MEI = "蒼太 陽向 大和 悠真 湊斗 樹 颯真 蓮 朔 律 奏多 晴翔 海翔 拓真 直樹 健斗 翔平 駿 航平 涼介 圭吾 隼人 俊介 智也 雄大 和馬 慎吾 啓太 亮 大輝 光希 優斗 伊織 新 楓雅 陸斗 瑛太 恭平 創 巧 旭 仁 柊真 誠 渉 倫太郎 圭一郎 真之介 虎太郎 勇気 佑樹 志音 匠海 歩夢 千紘 空 耀 理人 透 稜".split(" ");
  const mkName = used => { for (let i = 0; i < 50; i++) { const n = pick(SEI) + " " + pick(MEI); if (!used || !used.has(n)) { used && used.add(n); return n; } } return pick(SEI) + " " + pick(MEI); };

  /* ---------- 選手 ----------
     spd: 10000 m の地力（秒）。sta/up/dn/guts: 0〜100 */
  let nid = 1;
  const mkRunner = (base, sp, gr, used, bias) => {
    const r = { id: nid++, name: mkName(used), gr, spd: Math.round((base + gauss() * sp) * 10) / 10,
      sta: clamp(50 + gauss() * 15, 12, 95), up: clamp(42 + gauss() * 19, 5, 97), dn: clamp(44 + gauss() * 18, 5, 97), guts: clamp(50 + gauss() * 17, 8, 96),
      pot: clamp(1 + gauss() * .28, .4, 1.8), fat: 20, inj: 0, form: 0, foc: 0, hist: [] };
    if (bias) for (const k in bias) r[k] = clamp(r[k] + bias[k], 5, 97);
    r.pb = Math.round(r.spd + 4 + rnd() * 10);
    return r;
  };

  /* ---------- 時間の見積もり ---------- */
  const KF = [1.0342,1.0263,1.0216,1.0403,1.0847,1.0421,1.0294,1.0559,1.0509,1.0457]; /*KF*/
  const K = 0.9507;                        // 本番の環境補正（下の「調整の根拠」）
  const gradeMul = (g, r) => g >= 0 ? 1 + Math.min(g, .09) * (5.0 - 3.0 * r.up / 100) : 1 + Math.max(g, -.075) * (0.6 + 1.5 * r.dn / 100);
  const flatPace = (r, d, n) => (n ? KF[n - 1] : 1) * r.spd * Math.pow(d / 10, 1.078 - .03 * r.sta / 100) / d * K;   // 秒/km
  const formMul = f => 1 - f * .0055;      // f: −2〜+2
  const estTime = (r, leg, wx, useForm) => {
    let t = 0; const fp = flatPace(r, leg.d, leg.n) * (useForm ? formMul(r.form) : 1) * (1 + Math.max(0, r.fat - 30) * .0006);
    for (let k = .25; k < leg.d; k += .5) { const w = Math.min(.5, leg.d - k + .25); t += fp * gradeMul(grade(leg, k), r) * windMul(leg, k, wx) * w; }
    return t;
  };
  const halfTime = r => flatPace(r, 21.0975) / K * .982 * 21.0975;

  /* ---------- 天候 ---------- */
  const mkWeather = () => {
    const kind = pick(["晴れ", "晴れ", "晴れ", "くもり", "くもり", "小雨", "雪"]);
    return { kind, temp: Math.round(clamp(kind === "雪" ? 1 : 5 + gauss() * 3, -1, 13)), wind: Math.round(clamp(gauss() * 3, -6, 6)) }; // wind: ＋は西向きに走ると向かい風（m/s）
  };
  const windMul = (leg, km, wx) => {
    if (!wx) return 1;
    const l = landAt(leg, km), ex = l === "sea" || l === "seabridge" ? 1 : l === "summit" || l === "bridge" ? .8 : .3;
    return 1 + (leg.n <= 5 ? 1 : -1) * wx.wind * .0028 * ex;
  };
  const tempNow = (wx, leg) => wx.temp + (leg.n === 5 ? 1 : 0) + (leg.n % 5 === 1 ? 0 : (leg.n - 1) % 5 * 1.7) - (leg.n === 5 ? 5 : 0) - (leg.n === 6 ? 4 : 0);

  /* ---------- 大学（すべて架空） ---------- */
  const UNIV = [
    ["北辰大", "#17305c", "#ffffff", "#e2b33a", 1], ["湘洋大", "#0d7fa5", "#ffffff", "#f4f4f4", 2], ["帝都大", "#5b1f2e", "#f3e7d2", "#e9c65a", 3], ["明峰大", "#6a2c86", "#ffffff", "#f0d34a", 4],
    ["駒込学院大", "#e8e8ec", "#2b4fa0", "#7a4fc0", 5], ["城南大", "#c8202f", "#ffffff", "#1d2430", 6], ["霞ヶ浦大", "#2c8f86", "#ffffff", "#ffffff", 7], ["東都体育大", "#1c1c22", "#f2c400", "#f2c400", 8],
    ["相模野大", "#f07b1a", "#ffffff", "#1a2f6b", 9], ["葵大", "#1f6b3a", "#ffffff", "#e8e3c8", 10], ["赤城大", "#b8432a", "#ffe9c9", "#ffffff", 11], ["白鷺大", "#f4f6f8", "#2a9bd0", "#2a9bd0", 12],
    ["多摩丘大", "#7aa62b", "#ffffff", "#20340c", 13], ["国際青葉大", "#0f9d77", "#ffffff", "#ff8fa8", 14], ["陽光大", "#ffd23a", "#243046", "#d9372c", 15], ["桜川大", "#e89ab5", "#ffffff", "#6b1f3c", 16],
    ["関東文理大", "#3a4a63", "#ffffff", "#8fd0e8", 17], ["常磐野大", "#8a5a2b", "#ffffff", "#f3e2b8", 18], ["麗泉大", "#4aa3e0", "#ffffff", "#ffffff", 19], ["紅葉坂大", "#a3283f", "#ffd9a8", "#ffe28a", 20],
    ["武蔵台大", "#254f43", "#ffffff", "#c9e265", 21], ["鹿島灘大", "#0a4a7a", "#ffcf5a", "#ffcf5a", 22], ["大宮北大", "#d85a7f", "#ffffff", "#ffffff", 23], ["神田橋大", "#5a5f69", "#ffffff", "#ff7a3a", 24], ["日輪大", "#e2572b", "#ffffff", "#ffe9a0", 25],
  ];
  const levelBase = i => 1688 + i * 4.4;                       // 順に層が薄くなる（10 人平均の目安：28:10〜29:16）
  const mkTeam = (u, i, used) => {
    const t = { id: i, name: u[0], c1: u[1], c2: u[2], sash: u[3], lv: levelBase(i) + gauss() * 5, roster: [] };
    for (let k = 0; k < 14; k++) { const gr = 1 + k % 4; t.roster.push(mkRunner(t.lv + (2.5 - gr) * 7 + k * 1.6 - 9, 13, gr, used)); }
    return t;
  };

  /* ---------- 区間配置 ---------- */
  const ORDER_PRI = [5, 2, 6, 1, 3, 4, 9, 7, 10, 8];
  const autoOrder = (roster, useForm) => {
    const pool = roster.filter(r => !r.inj), out = Array(10).fill(null);
    for (const n of ORDER_PRI) {
      const leg = LEGS[n - 1]; let best = null, bs = 1e9;
      for (const r of pool) { let s = estTime(r, leg, null, useForm); if (n === 5 || n === 6) s -= .55 * flatPace(r, leg.d, leg.n) * leg.d; if (s < bs) { bs = s; best = r; } }
      if (best) { out[n - 1] = best.id; pool.splice(pool.indexOf(best), 1); }
    }
    return out;
  };
  const rollForm = r => { r.form = clamp(Math.round(gauss() * .95 - (Math.max(12, r.fat) - 22) * .024), -2, 2); };
  const FORM = { "-2": "絶不調", "-1": "不調", 0: "普通", 1: "好調", 2: "絶好調" };

  /* ---------- レース ---------- */
  const PACE = {
    ease: { mul: 1.018, name: "抑える" }, even: { mul: 1, name: "設定どおり" }, push: { mul: .984, name: "攻める" }, all: { mul: .962, name: "出し切る" },
  };
  const DT = 2;
  const mkRace = (teams, meId, wx1, wx2, diff) => {
    const T = teams.map(t => ({ id: t.id, name: t.name, c1: t.c1, c2: t.c2, sash: t.sash, order: t.order.slice(), rs: Object.fromEntries(t.roster.map(r => [r.id, r])),
      legT: [], legRank: [], passRank: [], off: 0, startT: 0, leg: 0, km: 0, run: null, done: false, dnfSash: [], pass: new Array(2172).fill(null), out: null, me: t.id === meId }));
    return { T, meId, wx: [wx1, wx2], diff, t: 0, day: 1, legWin: Array(10).fill(null), events: [], breakKm: 15 + rnd() * 3.6, day1Lead: 0, finished: false, kuri: [] };
  };
  const startRunner = (rc, tm, legI, t) => {
    const r = tm.rs[tm.order[legI]], leg = LEGS[legI];
    tm.leg = legI; tm.km = 0; tm.startT = t;
    tm.run = { id: r.id, E: 100 - Math.max(0, r.fat - 25) * .25 + r.form * 1.5, plan: tm.me ? "even" : "even", fp: flatPace(r, leg.d, leg.n) * formMul(r.form) * (1 + Math.max(0, r.fat - 30) * .0006) * (1 + gauss() * .0035), shout: 0, pace: 180, water: 0, trouble: 0, aiAgg: gauss(), called: 0 };
    tm.pass[Math.round(leg.start * 10)] = tm.pass[Math.round(leg.start * 10)] ?? t;
  };
  const startDay = (rc, day) => {
    rc.day = day; rc.t = 0;
    if (day === 1) rc.T.forEach(tm => startRunner(rc, tm, 0, 0));
    else {
      const o = rc.T.slice().sort((a, b) => a.out - b.out), top = o[0].out; rc.day1Lead = top;
      rc.T.forEach(tm => { const gap = tm.out - top, st = Math.min(gap, 600); tm.off = gap - st; tm.done = false; tm.pass[1075] = null; startRunner(rc, tm, 5, st); tm.km = 0; tm.wait = st; tm.pass[1075] = st; });
    }
  };
  const posOf = tm => LEGS[tm.leg].start + tm.km;
  const passAt = (tm, p) => { const i = Math.floor(p * 10 + 1e-6), a = tm.pass[i], b = tm.pass[i + 1]; if (a == null) return null; if (b == null) return a + (p * 10 - i) * .1 * (tm.run ? tm.run.pace : 180); return a + (b - a) * (p * 10 - i); };
  /* 総合順位と、先頭との差（秒）。復路は往路の時間差を含める */
  const standings = rc => {
    const base = rc.day === 1 ? 0 : HALF, act = rc.T.slice();
    const lead = act.reduce((a, b) => (posOf(b) > posOf(a) || (posOf(b) === posOf(a) && passAt(b, posOf(b)) + b.off < passAt(a, posOf(a)) + a.off)) ? b : a);
    const rows = act.map(tm => { const p = Math.max(base, posOf(tm)); const tNow = tm.fin != null && tm.done ? tm.fin : Math.max(rc.t, tm.startT); const lp = passAt(lead, Math.min(p, posOf(lead))); return { tm, pos: p, road: tNow - lp, gap: tNow + tm.off - (lp + lead.off) }; });
    rows.sort((a, b) => a.gap - b.gap); const g0 = rows[0].gap; rows.forEach((r, i) => { r.rank = i + 1; r.gap -= g0; });
    return rows;
  };
  const roadOrder = rc => rc.T.slice().sort((a, b) => posOf(b) - posOf(a));

  const KURI = { 1: 600, 2: 600, 3: 900, 4: 900, 6: 1200, 7: 1200, 8: 1200, 9: 1200 };
  const finishLeg = (rc, tm, tEnd) => {
    const legI = tm.leg, leg = LEGS[legI], lt = tEnd - tm.startT;
    tm.legT[legI] = lt; tm.pass[Math.round(leg.end * 10)] = tEnd;
    const r = tm.rs[tm.order[legI]]; const w = rc.legWin[legI];
    if (!w || lt < w.t) rc.legWin[legI] = { t: lt, name: r.name, team: tm.name, teamId: tm.id, rid: r.id };
    if (legI === 4) { tm.out = tEnd + tm.off; tm.done = true; tm.fin = tEnd; tm.km = leg.d; return; }
    if (legI === 9) { tm.total = rc.day1Lead + tEnd + tm.off; tm.done = true; tm.fin = tEnd; tm.km = leg.d; return; }
    startRunner(rc, tm, legI + 1, tEnd);
  };
  const drainMul = { ease: .80, even: 1, push: 1.23, all: 1.62 };

  const stepRunner = (rc, tm, ctx) => {
    const leg = LEGS[tm.leg], s = tm.run, r = tm.rs[s.id], wx = rc.wx[rc.day - 1];
    if (rc.t < tm.startT) return;
    /* 他校の作戦 */
    if (!tm.me || rc.auto) {
      const left = leg.d - tm.km, need = left * 90 / leg.d;
      s.plan = left < 1.2 && s.E > 4 ? "all" : left < 4 && s.E > need + 8 ? "push" : s.E > need + 9 + s.aiAgg * 3 && tm.km > 5 ? "push" : s.E < need - 9 ? "ease" : "even";
      if (tm.km < 5 && s.aiAgg > 1.1) s.plan = "push";
    }
    const g = grade(leg, tm.km);
    let pm = PACE[s.plan].mul, dm = drainMul[s.plan];
    if (s.shout > 0) { pm *= .988 - .006 * r.guts / 100; dm *= 1.12; }
    let pace = s.fp * gradeMul(g, r) * windMul(leg, tm.km, wx) * pm;
    /* 前の選手：背後につくと楽になり、見えると力が出る */
    const a = ctx.ahead.get(tm); let draft = false;
    if (a) { if (a.d < 9) { dm *= .9; draft = true; } if (a.d < 110) pace *= .997 - .002 * r.guts / 100; }
    /* 1 区の牽制：仕掛けるまでは集団のまま進む */
    if (tm.leg === 0 && tm.km < rc.breakKm && s.plan !== "push" && s.plan !== "all") { const pk = ctx.packPace * gradeMul(g, r); if (pace < pk) { pace = pk; dm *= .9; } else if (pace < pk * 1.03 && s.E > 45) { pace = pk; dm *= 1.13; } }
    /* 体力 */
    const temp = tempNow(wx, leg), heat = Math.max(0, temp - 9) * .022, cold = Math.max(0, 3 - temp) * .012;
    const km = DT / pace;
    s.E -= 95 / leg.d * dm * (1.13 - .26 * r.sta / 100) * (1 + heat + cold + (g > .02 ? (60 - r.up) * .0022 : 0) + (g < -.02 ? (55 - r.dn) * .0022 : 0)) * km;
    if (s.E < 25) { const x = 1 - Math.max(0, s.E) / 25; pace *= 1 + (.145 - .045 * r.guts / 100) * Math.pow(x, 1.3); }
    if (s.trouble) pace *= s.trouble;
    s.draft = draft; s.pace = s.pace * .8 + pace * .2; if (tm.km === 0) s.pace = pace;
    const k2 = tm.km + DT / pace;
    if (s.shout > 0) s.shout = Math.max(0, s.shout - (k2 - tm.km));
    /* 給水 */
    for (const w of WATER) if (tm.km < w && k2 >= w && !(tm.me && !rc.auto && rc.askWater)) { s.E += 2.5 + heat * 14; }
    /* 通過時刻 */
    const p0 = leg.start + tm.km, p1 = leg.start + Math.min(k2, leg.d);
    for (let i = Math.floor(p0 * 10 + 1e-6) + 1; i <= Math.floor(p1 * 10 + 1e-6); i++) tm.pass[i] = rc.t + (i / 10 - p0) * pace;
    if (k2 >= leg.d) { finishLeg(rc, tm, rc.t + (leg.d - tm.km) * pace); return "end"; }
    tm.km = k2;
  };
  const step = rc => {
    /* 走路上の前後（同じ道の上での距離） */
    const act = rc.T.filter(x => !x.done && rc.t >= x.startT).map(tm => ({ tm, p: posOf(tm) })).sort((a, b) => b.p - a.p), ahead = new Map();
    for (let i = 1; i < act.length; i++) ahead.set(act[i].tm, { d: (act[i - 1].p - act[i].p) * 1000, tm: act[i - 1].tm });
    let packPace = 172; if (rc.day === 1 && act.length && rc.T.some(x => x.leg === 0 && !x.done)) { const f = rc.T.filter(x => x.leg === 0).map(x => x.run.fp).sort((a, b) => a - b); packPace = f[Math.min(7, f.length - 1)] * 1.004; }
    let ended = null;
    for (const { tm } of act) { const e = stepRunner(rc, tm, { ahead, packPace }); if (e && tm.me) ended = "me"; }
    rc.t += DT;
    /* 繰り上げスタート */
    for (const tm of rc.T) {
      if (tm.done) continue; const n = tm.leg + 1, lim = KURI[n]; if (!lim) continue;
      const relay = LEGS[tm.leg].end; let first = null; for (const o of rc.T) { const x = o.pass[Math.round(relay * 10)]; if (x != null && (first == null || x < first)) first = x; }
      if (first != null && rc.t >= first + lim && rc.t >= tm.startT) {
        const leg = LEGS[tm.leg], s = tm.run, arr = rc.t + (leg.d - tm.km) * s.pace; const t0 = first + lim, lateness = arr - t0;
        tm.legT[tm.leg] = arr - tm.startT; tm.off += lateness; tm.dnfSash.push(n);
        for (let i = Math.floor(posOf(tm) * 10) + 1; i <= Math.round(relay * 10); i++) tm.pass[i] = t0 - (relay - i / 10) * s.pace * .02;
        rc.kuri.push({ team: tm.name, me: tm.me, n }); startRunner(rc, tm, tm.leg + 1, t0); if (tm.me) ended = "kuri";
      }
    }
    if (rc.T.every(x => x.done)) { if (rc.day === 2) rc.finished = true; return ended || "allDone"; }
    return ended;
  };
  const rankLeg = (rc, legI) => { const o = rc.T.filter(t => t.legT[legI] != null).sort((a, b) => a.legT[legI] - b.legT[legI]); o.forEach((t, i) => { t.legRank[legI] = i + 1; }); return o; };
  const runToEnd = rc => { let g = 0; while (!rc.T.every(x => x.done) && g++ < 40000) step(rc); };

  /* ---------- 表示用 ---------- */
  const fmt = (s, sec) => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60, p = v => String(v).padStart(2, "0"); return h ? `${h}:${p(m)}:${p(x)}` : `${m}:${p(x)}`; };
  const gapFmt = s => { s = Math.round(Math.abs(s)); return s < 60 ? `${s}\u00a0秒` : `${Math.floor(s / 60)}\u00a0分\u00a0${String(s % 60).padStart(2, "0")}\u00a0秒`; };

  return { KF, R, rnd, gauss, pick, clamp, LEGS, TOTAL, HALF, CATS, elev, grade, landAt, callPoints, WATER, mkName, mkRunner, estTime, halfTime, flatPace, mkWeather, tempNow, UNIV, mkTeam, levelBase, autoOrder, rollForm, FORM, PACE, mkRace, startDay, startRunner, posOf, passAt, standings, roadOrder, step, rankLeg, runToEnd, fmt, gapFmt, getNid: () => nid, setNid: v => { nid = v; }, DT, KURI };
})();
if (typeof module !== "undefined") module.exports = Engine;
