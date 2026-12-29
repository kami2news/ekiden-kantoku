/* 駅伝監督：進行と画面 */
(() => {
  "use strict";
  const E = Engine, { LEGS, fmt, gapFmt, clamp, pick, rnd, gauss } = E;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  /* 数と単位の間を改行しない空白にする（KG1 content） */
  const NB = s => s.replace(/(\d) (?=[^\d\s<])/g, "$1\u00a0").replace(/(第|約|標高差|残り|年) (?=\d)/g, "$1\u00a0");
  const T = h => ("" + h).replace(/(^|>)([^<]+)/g, (m, a, b) => a + NB(b));
  const set = (el, h) => { el.innerHTML = T(h); };
  const KEY = "ekiden-kantoku", VER = 1;
  let S = null, rc = null, mode = "start", win = "", playing = false, spd = 80, last = 0, asked = null, anim = null, still = {}, tickT = [], uiT = 0, prevRank = 0, shoutOn = false, lookDx = new Map();
  const opt = { sfx: false, mode: "auto", reduce: false, gfx: "auto", cam: "auto" };
  const reduced = () => opt.reduce || KG1.reducedMotion();

  const IC = {
    train: '<path d="M4 18c3-1 3-5 6-5s3 3 6 3 4-2 4-2"/><circle cx="13" cy="5.5" r="1.8"/><path d="M8 10l4-2 2 3 3 1"/>', men: '<circle cx="9" cy="8" r="3"/><path d="M3.5 19c.5-3.5 2.7-5.5 5.5-5.500s5 2 5.5 5.5"/><path d="M15.5 5.500a3 3 0 0 1 0 5M17 13.800c2 .6 3.2 2.4 3.5 5.2"/>', cup: '<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4c0 3 1 4.5 3.3 5M17 6h3c0 3-1 4.5-3.3 5M12 14v4M8.5 20h7"/>', log: '<path d="M6 3.500h9l3.5 3.500V20.500H6z"/><path d="M9 11h6.500M9 14.500h6.500M9 8h3"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3.500v3M12 17.500v3M3.5 12h3M17.5 12h3M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2"/>',
    rank: '<path d="M4 20V13h5v7M9.5 20V6h5v14M15 20v-9h5v9"/>', leg: '<path d="M3 18l5-3 3-6 3 4 3-7 4 12z"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>', play: '<path d="M8 5v14l11-7z"/>', pause: '<path d="M8 5v14M16 5v14"/>', skip: '<path d="M5 5v14l9-7zM18 5v14"/>',
  };
  const ic = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
  const mk = (c1, sash) => `<svg class="mk" viewBox="0 0 34 34" aria-hidden="true"><path d="M8 4h5c1 3 7 3 8 0h5v26H8z" fill="${c1}" stroke="#fff" stroke-width="1.5"/><path d="M11 5l14 21v4L8.8 6z" fill="${sash}"/></svg>`;

  /* ---------- 保存 ---------- */
  const save = () => { try { const o = { ...S, rng: E.R.s, nid: E.getNid(), ver: VER, race: null }; if (rc) o.race = { ...rc, T: rc.T.map(t => ({ ...t, rs: undefined })) }; localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) {} };
  const load = () => { try { const o = JSON.parse(localStorage.getItem(KEY)); if (!o || o.ver !== VER || !o.me || !Array.isArray(o.me.roster) || !Array.isArray(o.teams)) return null; return o; } catch (e) { return null; } };
  const saveOpt = () => { try { localStorage.setItem(KEY + "-opt", JSON.stringify(opt)); } catch (e) {} };
  const loadOpt = () => { try { Object.assign(opt, JSON.parse(localStorage.getItem(KEY + "-opt")) || {}); } catch (e) {} KG1.setMode(opt.mode, KEY + "-mode"); KG1.sfx(!!opt.sfx); Scene.setMode(opt.gfx === "2d" ? "2d" : opt.gfx); Scene.setCam(opt.cam); Scene.onNote = w => { KG1.toast(w === "lost" ? "3D が止まったので、軽い絵に切り替えた" : "動きが重いので、軽い絵に切り替えた。設定で 3D に戻せる"); opt.gfx = "2d"; frameCam(); }; };
  const relink = () => { const m = new Map(allTeams().map(t => [t.id, t])); rc.T.forEach(t => { t.rs = Object.fromEntries(m.get(t.id).roster.map(r => [r.id, r])); }); };

  /* ---------- 選択肢 ---------- */
  const STYLES = [
    { k: "seed", nm: "シード権を守る中堅校", tag: "本大会から始められる", tx: "前回 9 位。層はほどほどで、次の柱が要る。", lv: 1721, rep: 58, seeded: true },
    { k: "old", nm: "山に強い古豪", tag: "予選会から", tx: "上りの得意な選手が集まる伝統校。平地の速さが足りない。", lv: 1730, rep: 62, seeded: false, bias: { up: 14, guts: 6 } },
    { k: "new", nm: "伸びしろの大きい新興校", tag: "予選会から", tx: "1・2 年生が中心。いまは遅いが、よく伸びる。", lv: 1736, rep: 42, seeded: false, bias: { sta: -5 }, pot: .22 },
  ];
  const DIFF = [["やさしい", "故障とブレーキ（急な失速）が起きない。声かけはいつでもできる。"], ["標準", "故障と体調の波がある。声かけは 5・10・15 km と残り 3 km・残り 1 km だけ。"], ["現実的", "標準に加えて、脱水や低体温のブレーキが起きる。残り体力は数字で見えない。"]];
  const KITS = [["#254f43", "#ffffff", "#f2c400"], ["#1f3f8a", "#ffffff", "#f07b1a"], ["#a3202a", "#ffffff", "#f6e6b0"], ["#6b2f7f", "#ffe28a", "#ffffff"], ["#0f7f8c", "#ffffff", "#ff6b5a"], ["#f4f5f2", "#1f3f8a", "#c23a1a"], ["#22262a", "#e2b33a", "#e2b33a"], ["#e77a2b", "#ffffff", "#1d3a6b"]];
  const MENU = {
    int: { nm: "スピード練習", tx: "トラックで 1000 m を繰り返す", spd: 1, sta: .25, up: 0, dn: 0, guts: .2, fat: 13 },
    dist: { nm: "距離走", tx: "30 km を集団で走る", spd: .4, sta: 1, up: .1, dn: .1, guts: .4, fat: 14 },
    hill: { nm: "坂の練習", tx: "上りと下りを走り込む", spd: .4, sta: .3, up: 1, dn: .8, guts: .5, fat: 14 },
    jog: { nm: "ジョグ中心", tx: "疲れを増やさずに土台を作る", spd: .4, sta: .45, up: 0, dn: 0, guts: 0, fat: -3 },
    rest: { nm: "休養", tx: "思い切って休む", spd: .05, sta: 0, up: 0, dn: 0, guts: 0, fat: -28 },
  };
  const INT = [["軽め", .65, .55], ["標準", 1, 1], ["追い込む", 1.4, 1.65]];
  const MON = { 4: ["新入生が入寮した。1 年が始まる", "spring"], 5: ["春の対校戦。走り込みの土台を作る", "spring"], 6: ["記録会の季節。蒸し暑くなる", "summer"], 7: ["前期の試験と練習を両立させる", "summer"], 8: ["夏合宿。1 年でいちばん伸びる月", "summer"], 9: ["夏の疲れが出やすい", "autumn"], 10: ["予選会の月", "autumn"], 11: ["10000 m の記録会。選考が大詰め", "autumn"], 12: ["調整の月。疲れを抜いて区間を決める", "winter"], 13: ["本大会", "winter"] };
  const FOC = { "": "なし", spd: "スピード", sta: "持久力", up: "上り", dn: "下り" };

  const allTeams = () => [S.me, ...S.teams];
  const me = () => S.me;
  const roster = () => S.me.roster;
  const byId = id => roster().find(r => r.id === id);
  const avg10 = t => { const a = t.roster.filter(r => !r.inj).map(r => r.spd).sort((x, y) => x - y).slice(0, 10); return a.reduce((x, y) => x + y, 0) / Math.max(1, a.length); };
  const log = (t, c) => { S.log.unshift({ y: S.year, m: S.month, t, c }); S.log.length = Math.min(S.log.length, 120); };
  const mLabel = m => m === 13 ? "1 月" : `${m} 月`;

  /* ================= 開始画面 ================= */
  const st = { name: "武蔵台大", kit: 0, style: 0, diff: 1 };
  const startScreen = () => {
    mode = "start"; $("#game").inert = true; const sv = load();
    let el = $("#start"); if (!el) { el = document.createElement("main"); el.id = "start"; document.body.append(el); }
    set(el, `<div class="top"><canvas id="scv" role="img" aria-label="海沿いの道を走る 3 人の選手"></canvas><div class="ttl"><h1 class="kg1-disp">駅伝監督</h1><p>10 人で 217.1 km。育てて、並べて、車から声をかける。</p></div></div>
      <div class="body">
        ${sv ? `<div class="cta"><button class="kg1-btn is-cta" id="cont">続きから始める（${esc(sv.me.name)}・${sv.year} 年目 ${mLabel(sv.month)}）</button><span class="hint">新しく始めると、いまの記録は消える。</span></div>` : ""}
        <div class="stack">
          <div class="kg1-field"><label for="tn">大学の名前</label><input type="text" id="tn" maxlength="10" value="${esc(st.name)}" autocomplete="off"></div>
          <div><div class="kg1-h">ユニフォームと襷</div><div class="sw sec" role="radiogroup" aria-label="ユニフォームと襷の色">${KITS.map((k, i) => `<button role="radio" aria-checked="${i === st.kit}" aria-label="色 ${i + 1}" data-kit="${i}" style="background:${k[0]};--s:${k[2]}"></button>`).join("")}</div></div>
          <div><div class="kg1-h">難しさ</div><div class="kg1-seg is-wide sec" id="df">${DIFF.map((d, i) => `<button aria-pressed="${i === st.diff}">${d[0]}</button>`).join("")}</div><p class="sec" id="dfx">${DIFF[st.diff][1]}</p></div>
        </div>
        <div class="stack"><div><div class="kg1-h">どの大学から始めるか</div><div class="kg1-picks sec" role="radiogroup" aria-label="大学の型" style="grid-template-columns:1fr">${STYLES.map((s, i) => `<button class="kg1-pick" role="radio" aria-checked="${i === st.style}" data-sty="${i}"><span class="t1"><b>${s.nm}</b><span>${s.tag}</span></span><span class="t2">${s.tx}</span></button>`).join("")}</div></div>
          <p class="hint">大学・選手・大会はすべて架空。区間の距離と記録の水準は、実際の東京〜箱根の往復駅伝の公表値に合わせた。</p></div>
        <div class="cta"><button class="kg1-btn ${sv ? "is-primary is-wide" : "is-cta"}" id="go">${sv ? "新しく始める" : "監督に就く（4 月から）"}</button></div>
      </div>`);
    el.hidden = false; Scene.init($("#scv"));
    $("#tn").oninput = e => { st.name = e.target.value; };
    $$("[data-kit]").forEach(b => b.onclick = () => { st.kit = +b.dataset.kit; $$("[data-kit]").forEach(x => x.setAttribute("aria-checked", x === b)); });
    $$("[data-sty]").forEach(b => b.onclick = () => { st.style = +b.dataset.sty; $$("[data-sty]").forEach(x => x.setAttribute("aria-checked", x === b)); });
    KG1.seg($("#df"), i => { st.diff = i; set($("#dfx"), DIFF[i][1]); });
    $("#go").onclick = () => sv ? confirmSheet("新しく始めるか", "いまの記録は消えて、元に戻せない。", "記録を消して新しく始める", newGame) : newGame();
    if (sv) $("#cont").onclick = () => { S = sv; E.R.s = sv.rng; E.setNid(sv.nid); rc = S.race; S.race = null; if (rc) relink(); enter(); };
  };
  const newGame = () => {
    const sty = STYLES[st.style], k = KITS[st.kit], used = new Set(); E.R.s = (Date.now() ^ (Math.random() * 1e9)) | 0; E.setNid(1);
    const ai = E.UNIV.filter(u => u[0] !== "武蔵台大").map((u, i) => { const t = E.mkTeam(u, i, used); t.base = E.levelBase(i); return t; });
    const mine = { id: 99, name: (st.name.trim() || "武蔵台大").slice(0, 10), c1: k[0], c2: k[1], sash: k[2], roster: [] };
    for (let g = 1; g <= 4; g++) for (let i = 0; i < 5; i++) { const r = E.mkRunner(sty.lv + 7 + (2.5 - g) * 12 + (i - 2) * 8, 9, g, used, sty.bias); if (sty.pot) r.pot = clamp(r.pot + sty.pot, .4, 2); mine.roster.push(r); }
    const seeds = ai.slice(0, sty.seeded ? 9 : 10).map(t => t.id); if (sty.seeded) seeds.push(99);
    S = { year: 1, month: 4, me: mine, teams: ai, sty: st.style, diff: st.diff, rep: sty.rep, seeds, inRace: sty.seeded, menu: "dist", int: 1, order: null, log: [], hist: [], best: {}, swaps: [0, 0], ev: null, guide: 0 };
    rc = null; log(`${mine.name}の監督に就いた。${sty.seeded ? "シード権があり、本大会に出られる。" : "10 月の予選会で 10 位以内に入れば本大会に出られる。"}`, "is-event"); save(); enter(true);
  };
  const enter = first => {
    const el = $("#start"); if (el) el.hidden = true; $("#game").inert = false; Scene.init($("#cv")); still = { jump: true }; tickT = []; drawTick();
    if (rc) { mode = "race"; win = ""; frame(); if (S.phase === "am") return orderScreen(2); if (S.phase === "day1") return day1Result(); if (S.phase === "final") return finalResult(); return relaySheet(true); }
    mode = "season"; win = innerWidth >= 920 && S.month <= 12 ? "train" : ""; frame();
    if (S.phase === "am1") return orderScreen(1); if (S.phase === "spring") return springScreen();
    if (first) openSheet(`<p class="eyebrow">就任</p><h2>目標は、まず 10 位以内（シード権）</h2><p class="lead">4 月から 12 月まで、月ごとに練習を決めて選手を伸ばす。1 月 2 日・3 日の本大会では 10 人を区間に並べ、運営管理車から声をかけて走りを動かす。</p><ul class="lead" style="margin:0;padding-left:1.2em"><li>練習で伸びるほど疲れもたまる。疲れは故障と当日の不調につながる。</li><li>5 区は上り、6 区は下りの力で数分の差がつく。早めに育てる。</li><li>10 位以内なら、来年は予選会を走らずに出られる。</li></ul><div class="foot"><button class="kg1-btn is-primary" data-x>4 月の練習を決める</button></div>`);
  };

  /* ================= 共通の窓 ================= */
  const ov = () => $("#ov");
  const openSheet = (html, o = {}) => { const b = $("#sh"); b.className = "kg1-sheet" + (o.wide ? " wide" : ""); set(b, html); b.scrollTop = 0; KG1.sheet(ov(), true, { required: !!o.required }); b.tabIndex = -1; b.focus({ preventScroll: true }); b.scrollTop = 0; b.querySelectorAll("[data-x]").forEach(x => x.onclick = () => { closeSheet(); o.then && o.then(); }); return b; };
  const closeSheet = () => KG1.sheet(ov(), false);
  const confirmSheet = (h, t, y, fn) => { openSheet(`<h2>${h}</h2><p class="lead">${t}</p><div class="foot"><button class="kg1-btn" data-x>戻る</button><button class="kg1-btn is-primary" id="yes">${y}</button></div>`); $("#yes").onclick = () => { closeSheet(); fn(); }; };
  const choiceSheet = (eb, h, t, cs) => { const b = openSheet(`<p class="eyebrow">${eb}</p><h2>${h}</h2><p class="lead">${t}</p><div class="kg1-choices">${cs.map((c, i) => `<button class="kg1-choice" data-i="${i}" ${c.off ? "disabled" : ""}><b>${c.nm}</b><span>${c.tx}</span></button>`).join("")}</div>`, { required: true }); b.querySelectorAll("[data-i]").forEach(x => x.onclick = () => { KG1.sfx("ok"); closeSheet(); cs[+x.dataset.i].fn(); }); };

  const TOOLS = { season: [["train", "練習"], ["men", "選手"], ["cup", "大会"], ["log", "記録"], ["gear", "設定"]], race: [["rank", "順位"], ["leg", "区間"], ["men", "選手"], ["log", "実況"], ["gear", "設定"]] };
  const frame = () => {
    set($("#rail"), TOOLS[mode].map(([k, n]) => `<button data-t="${k}" aria-pressed="${win === k}">${ic(k)}<span>${n}</span>${mode === "season" && k === "train" && S.month <= 12 ? '<i class="dot"></i>' : ""}</button>`).join(""));
    $$("#rail button").forEach(b => b.onclick = () => { win = win === b.dataset.t ? "" : b.dataset.t; KG1.sfx("tap"); frame(); });
    $("#rank").hidden = mode !== "race"; $("#ask").hidden = !(mode === "race" && asked); drawBand(); drawDock(); drawWin(); if (mode === "race") drawRank(); frameCam();
  };
  const drawBand = () => {
    const t = me(); let sub, k = [];
    if (mode === "race" && rc) {
      const m = rc.T.find(x => x.me), l = LEGS[m.leg], rows = E.standings(rc), i = rows.findIndex(r => r.tm.me), r = rows[i], s = m.run, up = rows[i - 1], dn = rows[i + 1], h = 8 * 3600 + rc.t;
      sub = `${rc.day === 1 ? "往路 1/2" : "復路 1/3"}・${l.n} 区・${Math.floor(h / 3600)}:${String(Math.floor(h % 3600 / 60)).padStart(2, "0")}`;
      k = [["総合", `${r.rank}<small>位</small>`, "is-hero"], ["前との差", up ? gapFmt(r.gap - up.gap) : "先頭", "", "opt"], ["後ろとの差", dn ? gapFmt(dn.gap - r.gap) : "—", "", "opt"], ["1 km", m.done ? "—" : fmt(s.pace), ""], ["残り", m.done ? "0.0<small>km</small>" : `${(l.d - m.km).toFixed(1)}<small>km</small>`, "", "opt"]];
      const e = clamp(s.E, 0, 100); if (S.diff < 2) k.push(["体力", null, e]); else k.push(["表情", e > 60 ? "余裕" : e > 35 ? "集中" : e > 15 ? "苦しい" : "限界", ""]);
      var warn = [];
    } else { sub = `${S.year} 年目・${mLabel(S.month)}`; const hv = roster().filter(r => r.inj).length, f = roster().reduce((a, r) => a + r.fat, 0) / roster().length; k = [["10 人平均（10000 m）", fmt(avg10(t)), "is-hero"], ["本大会", S.inRace ? "出場" : S.month > 10 ? "予選落ち" : "予選会へ", "", "opt"], ["疲れ", `${Math.round(f)}`, ""], ["故障", `${hv}<small>人</small>`, "", "opt"], ["評判", `${Math.round(S.rep)}`, "", "opt"]]; }
    set($("#band"), `${mk(t.c1, t.sash)}<div class="nm"><b>${esc(t.name)}</b><span>${sub}</span></div><div id="kpi">${k.map(([a, v, c, o]) => `<div class="${o || ""}"><div class="k">${a}</div>${v === null ? `<div class="bar" role="img" aria-label="残り体力 ${Math.round(c)}"><i class="${c < 25 ? "b" : c < 50 ? "w" : ""}" style="width:${c}%"></i></div>` : `<div class="v ${c}">${v}</div>`}</div>`).join("")}</div>`);
  };
  const drawDock = () => {
    const d = $("#dock");
    if (mode === "season") { const m = MENU[S.menu]; d.innerHTML = ""; set(d, S.month <= 12 ? `<div class="plan"><b>${mLabel(S.month)}：${MON[S.month][0]}</b><p>練習は「${m.nm}」・${INT[S.int][0]}。伸ばす選手 ${roster().filter(r => r.foc).length} 人。</p></div><div id="ctl"><button class="kg1-btn is-sig" id="next" style="min-height:48px;padding:0 24px;font-size:15px">${mLabel(S.month)}の練習を始める</button></div>` : `<div class="plan"><b>1 月 2 日・3 日：本大会</b><p>${S.inRace ? "区間を決めて、大手町のスタートに立つ。" : "今年は出られない。沿道から見て、来年に備える。"}</p></div><div id="ctl"><button class="kg1-btn is-sig" id="next" style="min-height:48px;padding:0 24px;font-size:15px">${S.inRace ? "区間を決める" : "本大会を見に行く"}</button></div>`); $("#next").onclick = nextMonth; return; }
    set(d, `<div id="ctl"><div class="r"><button class="kg1-btn is-primary" id="pp" style="min-width:104px"></button><button class="kg1-btn" id="sk">${ic("skip")}次の地点へ</button></div><div class="r"><div class="kg1-seg" id="sp" aria-label="速さ">${[[40, "×0.5"], [80, "×1"], [160, "×2"], [400, "×5"]].map(([v, n]) => `<button data-v="${v}" aria-pressed="${v === spd}" class="kg1-num">${n}</button>`).join("")}</div><button class="kg1-btn toggle" id="au" aria-pressed="${!!rc.auto}">コーチに任せる</button></div></div><div class="prof"><canvas id="pf" role="img"></canvas></div>`);
    const pp = $("#pp"); const lab = () => { set(pp, playing ? ic("pause") + "止める" : ic("play") + "走らせる"); }; lab(); pp.onclick = () => { if (asked) return KG1.toast("先に指示を決める"); playing = !playing; lab(); };
    $("#sk").onclick = skip; KG1.seg($("#sp"), (i, b) => { spd = +b.dataset.v; }); $("#au").onclick = () => { rc.auto = !rc.auto; $("#au").setAttribute("aria-pressed", rc.auto); if (rc.auto && asked) answer("even", true); };
    drawProf();
  };
  const drawWin = () => {
    const w = $("#win"); w.hidden = !win; if (!win) return; const nm = TOOLS[mode].find(x => x[0] === win); if (!nm) { win = ""; w.hidden = true; return; }
    set($("#winh"), `${ic(win)}<span>${nm[1]}</span><button aria-label="窓を閉じる" id="wx">${ic("close")}</button>`); $("#wx").onclick = () => { win = ""; frame(); };
    ({ train: wTrain, men: wMen, cup: wCup, log: wLog, gear: wGear, rank: wRank, leg: wLeg })[win]($("#winb"));
  };

  /* ================= 育成 ================= */
  const wTrain = b => {
    if (S.month > 12) return set(b, `<p class="sec">本大会の月なので、練習は決められない。4 月からまた始まる。</p>`);
    set(b, `<div class="kg1-h">${mLabel(S.month)}の練習</div><div class="kg1-choices sec" role="radiogroup" aria-label="練習の種類">${Object.entries(MENU).map(([k, m]) => `<button class="kg1-choice kg1-pick" role="radio" aria-checked="${S.menu === k}" data-m="${k}" style="min-height:0"><b>${m.nm}</b><span>${m.tx}。${eff(m)}</span></button>`).join("")}</div>
      <div class="kg1-h">強さ</div><div class="kg1-seg is-wide sec" id="in">${INT.map((x, i) => `<button aria-pressed="${i === S.int}">${x[0]}</button>`).join("")}</div><p class="hint sec">追い込むと伸びは 1.4 倍、疲れは 1.7 倍。疲れが 60 を超えると伸びが鈍り、${S.diff ? "故障が増える" : "当日の調子が落ちる"}。</p>
      <div class="kg1-h">疲れの多い選手</div>${roster().slice().sort((x, y) => y.fat - x.fat).slice(0, 4).map(r => stat(r.name.split(" ")[0], r.fat, true)).join("")}${innerWidth < 920 ? `<button class="kg1-btn is-sig is-wide sec" id="next2">${mLabel(S.month)}の練習を始める</button>` : ""}`); if ($("#next2")) $("#next2").onclick = () => { win = ""; frame(); nextMonth(); };
    b.querySelectorAll("[data-m]").forEach(x => x.onclick = () => { S.menu = x.dataset.m; frame(); }); KG1.seg($("#in"), i => { S.int = i; frame(); });
  };
  const eff = m => { const a = []; const g = (v, n) => { if (v >= .8) a.push(n + " ◎"); else if (v >= .35) a.push(n + " ○"); }; g(m.spd, "速さ"); g(m.sta, "持久力"); g(m.up, "上り"); g(m.dn, "下り"); return (a.join("・") || "伸びは少ない") + `。疲れ ${m.fat > 0 ? "＋" : "−"}${Math.abs(m.fat)}`; };
  const stat = (n, v, bad) => `<div class="st"><span>${esc(n)}</span><div class="m"><i class="${bad ? (v > 60 ? "b" : v > 45 ? "w" : "") : ""}" style="width:${clamp(v, 0, 100)}%"></i></div><span class="n">${Math.round(v)}</span></div>`;
  const plRow = r => `<button class="pl" data-p="${r.id}"><span class="a">${esc(r.name)}<small>${r.gr} 年</small></span><span class="b">${fmt(r.spd)}</span><span class="c"><span>持久力 ${Math.round(r.sta)}</span><span>上り ${Math.round(r.up)}</span><span>下り ${Math.round(r.dn)}</span><span>疲れ ${Math.round(r.fat)}</span>${r.inj ? `<b class="dn">故障 あと ${r.inj} か月</b>` : ""}${r.foc ? `<b class="up">重点：${FOC[r.foc]}</b>` : ""}</span></button>`;
  const SORT = { spd: ["10000 m", r => r.spd], sta: ["持久力", r => -r.sta], up: ["上り", r => -r.up], dn: ["下り", r => -r.dn], gr: ["学年", r => -r.gr] }; let sortK = "spd";
  const wMen = b => {
    set(b, `<div class="kg1-seg is-wide sec" id="so" aria-label="並べ方">${Object.entries(SORT).map(([k, v]) => `<button aria-pressed="${k === sortK}" data-k="${k}" style="padding:0 6px">${v[0]}</button>`).join("")}</div><p class="hint sec">選手を押すと、くわしい力と重点練習を見られる。</p>${roster().slice().sort((a, c) => SORT[sortK][1](a) - SORT[sortK][1](c)).map(plRow).join("")}`);
    KG1.seg($("#so"), (i, x) => { sortK = x.dataset.k; drawWin(); }); b.querySelectorAll("[data-p]").forEach(x => x.onclick = () => playerSheet(byId(+x.dataset.p)));
  };
  const bestLeg = r => { const a = LEGS.map(l => [l.n, E.estTime(r, l, null) / l.rec]).sort((x, y) => x[1] - y[1]); return a.slice(0, 2).map(x => `${x[0]} 区`).join("・"); };
  const playerSheet = r => {
    const n = roster().filter(x => x.foc).length;
    openSheet(`<p class="eyebrow">${r.gr} 年${r.inj ? `・故障中（あと ${r.inj} か月）` : ""}</p><h2>${esc(r.name)}</h2><dl class="kg1-kv"><div><dt>10000 m の力</dt><dd>${fmt(r.spd)}</dd></div><div><dt>自己記録</dt><dd>${fmt(r.pb)}</dd></div><div><dt>ハーフの目安</dt><dd>${fmt(E.halfTime(r))}</dd></div><div><dt>向いている区間</dt><dd>${bestLeg(r)}</dd></div></dl>
      <div>${stat("持久力", r.sta)}${stat("上り", r.up)}${stat("下り", r.dn)}${stat("粘り", r.guts)}${stat("疲れ", r.fat, true)}</div><p class="hint">伸びしろ：${r.pot > 1.3 ? "とても大きい" : r.pot > 1.05 ? "大きい" : r.pot > .8 ? "ふつう" : "小さい"}。${r.hist.length ? "本大会：" + r.hist.map(h => `${h.y} 年目 ${h.n} 区 区間 ${h.r} 位`).join("、") : "本大会の出走はまだない。"}</p>
      ${mode === "season" && S.month <= 12 ? `<div class="kg1-h">重点練習（${n} / 4 人）</div><div class="kg1-seg is-wide" id="fo">${Object.entries(FOC).map(([k, v]) => `<button data-k="${k}" aria-pressed="${(r.foc || "") === k}" style="padding:0 4px" ${!r.foc && k && n >= 4 ? "disabled" : ""}>${v}</button>`).join("")}</div><p class="hint">選んだ力がよく伸びる代わりに、毎月の疲れが 5 増える。同時に 4 人まで。</p>` : ""}<div class="foot"><button class="kg1-btn is-primary" data-x>選手の一覧に戻る</button></div>`, { then: frame });
    if ($("#fo")) KG1.seg($("#fo"), (i, x) => { r.foc = x.dataset.k; playerSheet(r); save(); });
  };
  const wCup = b => {
    const ts = allTeams().map(t => ({ t, a: avg10(t) })).sort((x, y) => x.a - y.a);
    set(b, `<div class="kg1-h">コース <span class="aside">往路 107.5 km・復路 109.6 km</span></div>${LEGS.map(l => `<div class="legrow" style="cursor:default"><span class="no ${l.tag === 2 ? "c2" : ""}">${l.n}</span><span class="l1">${l.from} → ${l.to}・${l.d} km</span><span class="tm">${fmt(l.rec)}</span><span class="l1" style="color:var(--ink);font-size:14px">${l.note}</span><span class="fm">区間記録</span></div>`).join("")}
      <div class="kg1-h">各校の力 <span class="aside">10000 m の 10 人平均</span></div><table class="kg1-ledger"><tbody>${ts.map((x, i) => `<tr class="${x.t.id === 99 ? "me" : ""}"><td>${i + 1}　<i class="sash" style="background:${x.t.sash === "#ffffff" ? x.t.c1 : x.t.sash}"></i>${esc(x.t.name)}${S.seeds.includes(x.t.id) ? "（シード）" : ""}</td><td>${fmt(x.a)}</td></tr>`).join("")}</tbody></table>`);
  };
  const wLog = b => {
    if (mode === "race") { set(b, `<ul class="kg1-log">${rc.log.map(l => `<li class="${l.c || ""}"><span class="dd">${l.h}</span><span class="t">${l.t}</span></li>`).join("") || "<li><span></span><span>まだ何も起きていない。</span></li>"}</ul>`); return; }
    set(b, `${S.hist.length ? `<div class="kg1-h">本大会の成績</div><table class="kg1-ledger"><thead><tr><th>年</th><th>往路</th><th>復路</th><th>総合</th><th>タイム</th></tr></thead><tbody>${S.hist.map(h => `<tr><td>${h.y} 年目</td><td>${h.a || "—"}</td><td>${h.b || "—"}</td><td>${h.r ? h.r + " 位" : "不出場"}</td><td>${h.t ? fmt(h.t) : "—"}</td></tr>`).join("")}</tbody></table>` : ""}<div class="kg1-h">日誌</div><ul class="kg1-log">${S.log.map(l => `<li class="${l.c || ""}"><span class="dd">${l.y} 年目<br>${mLabel(l.m)}</span><span class="t">${l.t}</span></li>`).join("")}</ul>`);
  };
  const wGear = b => {
    set(b, `<div class="kg1-h">画面</div><div class="kg1-seg is-wide sec" id="gm" aria-label="明るさ">${[["auto", "自動"], ["light", "明るい"], ["dark", "暗い"]].map(([k, n]) => `<button data-k="${k}" aria-pressed="${opt.mode === k}">${n}</button>`).join("")}</div>
      <div class="sec" style="display:flex;gap:8px;flex-wrap:wrap"><button class="kg1-btn toggle" id="gs" aria-pressed="${opt.sfx}">効果音を鳴らす</button><button class="kg1-btn toggle" id="gr" aria-pressed="${opt.reduce}">動きを減らす</button></div>
      <div class="kg1-h">場面の絵</div><div class="kg1-seg is-wide sec" id="gg" aria-label="場面の絵">${[["auto", "自動"], ["3d", "3D"], ["2d", "軽い絵"]].map(([k, n]) => `<button data-k="${k}" aria-pressed="${opt.gfx === k}">${n}</button>`).join("")}</div><p class="hint sec">${Scene.failed ? "この端末では 3D を表示できないため、軽い絵で動いている。" : "「自動」は 3D で描き、動きが重いときだけ軽い絵に切り替える。"}</p>
      <div class="kg1-h">出典・前提</div><p class="sec">区間の距離・区間記録（2026 年 9 月時点）・繰り上げスタートの時間・当日変更の人数は、実際の東京〜箱根の往復駅伝の公表値や報道に合わせた。声をかけられる地点は、報道にある 5・10・15 km、残り 3 km・残り 1 km を使っている。</p><p class="sec">標高は地形のおおよその形。選手のタイムは 10000 m の力を距離に応じて延ばし、坂・風・気温・疲れで変わる簡単な式で計算し、優勝 10 時間 40 分前後・10 位 10 時間 55 分前後になるように合わせた。大学・選手・大会はすべて架空で、実在の団体や人物とは関係ない。</p>
      <div class="kg1-h">保存</div><p class="sec">月が進むときと襷を渡すときに、このブラウザへ自動で保存する。</p><div class="sec"><button class="kg1-btn" id="gt">題名の画面に戻る</button></div><p class="hint sec">駅伝監督 v2.0</p>`);
    KG1.seg($("#gm"), (i, x) => { opt.mode = x.dataset.k; KG1.setMode(opt.mode, KEY + "-mode"); saveOpt(); drawProf(); }); $("#gs").onclick = () => { opt.sfx = !opt.sfx; KG1.sfx(opt.sfx); KG1.sfx("ok"); saveOpt(); drawWin(); }; $("#gr").onclick = () => { opt.reduce = !opt.reduce; saveOpt(); drawWin(); };
    KG1.seg($("#gg"), (i, x) => { opt.gfx = x.dataset.k; Scene.setMode(opt.gfx); saveOpt(); frameCam(); });
    $("#gt").onclick = () => { playing = false; const back = () => { if (mode === "season") save(); asked = null; rc = null; S = null; startScreen(); }; mode === "race" ? confirmSheet("題名の画面に戻るか", "この区間の走りは、襷を受けた時点からやり直しになる。", "題名の画面に戻る", back) : back(); };
  };

  /* ---- 1 か月 ---- */
  const trainOne = (r, m, k, boost) => {
    if (r.inj) { r.inj--; r.fat = Math.max(8, r.fat - 22); if (!r.inj) log(`${r.name}が故障から練習に戻った。`, "is-good"); return; }
    const [, g, fx] = INT[S.menu === "rest" ? 0 : S.int], eff = (r.fat > 60 ? .55 : r.fat > 48 ? .82 : 1) * r.pot * g * (boost || 1) * [0, 1.15, 1.05, .95, .85][r.gr], f = r.foc;
    const add = a => (m[a] || 0) + (f === a ? .95 : 0);
    r.spd -= add("spd") * 2.2 * eff * clamp((r.spd - 1605) / 105, .12, 1.35); r.sta = clamp(r.sta + add("sta") * 2 * eff * (1 - r.sta / 125), 0, 97); r.up = clamp(r.up + add("up") * 3.1 * eff * (1 - r.up / 125), 0, 98); r.dn = clamp(r.dn + add("dn") * 3.1 * eff * (1 - r.dn / 125), 0, 98); r.guts = clamp(r.guts + (m.guts || 0) * 1.4 * eff, 0, 97);
    r.fat = clamp(r.fat - 8 + (m.fat > 0 ? m.fat * fx * (1.18 - r.sta / 280) : m.fat) + (f ? 5 : 0) + gauss() * 2.5, 5, 98);
    if (S.diff && m.fat > 0 && rnd() < Math.pow(Math.max(0, r.fat - 18) / 100, 2.1) * .36 * fx) { r.inj = 1 + (rnd() < .35 ? 1 : 0) + (r.fat > 70 ? 1 : 0); r.foc = ""; log(`${r.name}が${pick(["すね", "足底", "膝", "アキレス腱", "腰"])}を痛めた。復帰まで ${r.inj} か月。`, "is-bad"); S.newInj.push(r); }
  };
  const nextMonth = () => {
    if (anim) return; if (S.month === 13) return S.inRace ? (S.order = S.order || E.autoOrder(roster()), S.phase = "", orderScreen(0)) : watchRace();
    KG1.sfx("ok"); $("#next").disabled = true; win = innerWidth >= 920 ? win : ""; $("#win").hidden = !win; anim = { t: 0 };
    const go = () => { anim = null; doMonth(); }; reduced() ? go() : setTimeout(go, 1500);
  };
  const doMonth = () => {
    const before = roster().map(r => [r.id, r.spd]), a0 = avg10(me()); S.newInj = []; const m = MENU[S.menu]; roster().forEach(r => trainOne(r, m, 0, S.boost)); S.boost = 1; S.teams.forEach(t => t.roster.forEach(r => { r.spd -= rnd() * 1.1; r.sta = clamp(r.sta + rnd() * 1.3, 0, 92); r.guts = clamp(r.guts + rnd() * .5, 0, 90); r.up = clamp(r.up + rnd() * .9, 0, 96); r.dn = clamp(r.dn + rnd() * .8, 0, 96); }));
    const up = roster().map(r => ({ r, d: before.find(x => x[0] === r.id)[1] - r.spd })).sort((a, b) => b.d - a.d).slice(0, 3), mm = S.month, inj = S.newInj.slice(), a1 = avg10(me());
    log(`${m.nm}（${INT[S.int][0]}）を続けた。`); const cont = () => { S.month++; if (S.month === 13) win = ""; roster().forEach(r => { r.spd = Math.round(r.spd * 100) / 100; }); save(); frame(); };
    openSheet(`<p class="eyebrow">${mLabel(mm)}の終わり</p><h2>10 人平均 ${fmt(a0)} → ${fmt(a1)}</h2><div>${up.map(u => `<div class="kg1-row" style="display:flex;justify-content:space-between"><span><b>${esc(u.r.name)}</b>（${u.r.gr} 年）</span><span class="kg1-num up">▲ ${u.d.toFixed(1)} 秒速く</span></div>`).join("")}${inj.map(r => `<div class="kg1-row" style="display:flex;justify-content:space-between"><span><b>${esc(r.name)}</b>（${r.gr} 年）</span><span class="dn">▼ 故障 ${r.inj} か月</span></div>`).join("")}</div>${(f => f > 42 && mm < 12 ? `<p class="lead"><b class="dn">▼ 全体の疲れが ${Math.round(f)} まで来た。</b>このまま続けると伸びが鈍り、本番の調子も落ちる。「休養」か「ジョグ中心」を挟む頃合い。</p>` : mm === 11 && f > 25 ? `<p class="lead">12 月は「休養」か「ジョグ中心」で疲れを抜くと、本番の調子が上がる。</p>` : "")(roster().reduce((q, r) => q + r.fat, 0) / roster().length)}<div class="foot"><button class="kg1-btn is-primary" data-x>${mm === 12 ? "本大会へ進む" : "次へ進む"}</button></div>`, { required: true, then: () => monthEvent(mm, cont) });
  };
  const topN = n => roster().filter(r => !r.inj).sort((a, b) => a.spd - b.spd).slice(0, n);
  const monthEvent = (m, cont) => {
    if (m === 6 || m === 11) return choiceSheet(`${mLabel(m)}`, "10000 m の記録会に出るか", "主力 8 人の招待が届いた。力を測れて評判も上がるが、疲れが残る。", [
      { nm: "主力 8 人で出る", tx: "自己記録をねらう。8 人の疲れ ＋7、好記録なら評判が上がる", fn: () => { const rs = topN(8).map(r => { const t = Math.round(r.spd * (1 + (r.fat - 30) * .00035) + gauss() * 7 + 3), pb = t < r.pb; r.fat = clamp(r.fat + 7, 0, 98); const old = r.pb; if (pb) { r.pb = t; r.spd -= 1; } r.guts = clamp(r.guts + 1, 0, 97); return { r, t, pb, old }; }).sort((a, b) => a.t - b.t); const n = rs.filter(x => x.pb).length; S.rep = clamp(S.rep + n * .5 + (rs[0].t < 1690 ? 2 : 0), 0, 100); log(`記録会で ${n} 人が自己記録を更新した。最速は${rs[0].r.name}の ${fmt(rs[0].t)}。`, n ? "is-good" : ""); openSheet(`<p class="eyebrow">記録会</p><h2>${n} 人が自己記録を更新した</h2><table class="kg1-ledger"><thead><tr><th>選手</th><th>記録</th><th>これまで</th></tr></thead><tbody>${rs.map(x => `<tr><td>${esc(x.r.name)}</td><td class="${x.pb ? "is-pos" : ""}">${x.pb ? "▲ " : ""}${fmt(x.t)}</td><td>${fmt(x.old)}</td></tr>`).join("")}</tbody></table><div class="foot"><button class="kg1-btn is-primary" data-x>練習に戻る</button></div>`, { required: true, then: cont }); } },
      { nm: "見送って練習を続ける", tx: "疲れは増えない", fn: cont }]);
    if (m === 7) return choiceSheet("夏合宿の準備", "8 月の合宿をどこで行うか", "合宿の月は、いつもの 1.6 倍伸びる。場所によって伸び方が変わる。", [
      { nm: "高地で走り込む", tx: "全員の持久力 ＋3、疲れ ＋6", fn: () => { roster().forEach(r => { r.sta = clamp(r.sta + 3, 0, 97); r.fat = clamp(r.fat + 6, 0, 98); }); S.boost = 1.6; log("夏合宿は高地で行うことにした。"); cont(); } },
      { nm: "峠の多い温泉地で坂を走る", tx: "全員の上り・下り ＋4、疲れ ＋5", fn: () => { roster().forEach(r => { r.up = clamp(r.up + 4, 0, 98); r.dn = clamp(r.dn + 4, 0, 98); r.fat = clamp(r.fat + 5, 0, 98); }); S.boost = 1.6; log("夏合宿は峠の多い温泉地で行うことにした。"); cont(); } },
      { nm: "涼しい湖畔で疲れをためずに走る", tx: "疲れ −8", fn: () => { roster().forEach(r => { r.fat = clamp(r.fat - 8, 5, 98); }); S.boost = 1.6; log("夏合宿は涼しい湖畔で行うことにした。"); cont(); } }]);
    if (m === 10 && !S.seeds.includes(99)) return qualify(cont);
    if (m === 12) return cont();
    const pool = EV.filter(e => e.k !== S.lastEv && (!e.if || e.if())); const e = pick(pool); S.lastEv = e.k; e.run(cont, m);
  };
  const EV = [
    { k: "slump", run: (c) => { const r = pick(topN(10)); choiceSheet("寮の夜", `${r.name}が伸び悩んでいる`, `${esc(r.name)}：「練習はできているのに、レースになると足が動きません」`, [{ nm: "フォームを見直す", tx: "持久力 ＋5、疲れ −4", fn: () => { r.sta = clamp(r.sta + 5, 0, 97); r.fat = Math.max(5, r.fat - 4); log(`${r.name}とフォームを見直した。`); c(); } }, { nm: "上りの練習に誘う", tx: "上り ＋8、疲れ ＋3", fn: () => { r.up = clamp(r.up + 8, 0, 98); r.fat += 3; log(`${r.name}が上りの練習を始めた。`); c(); } }, { nm: "思い切って休ませる", tx: "疲れ −20、粘り ＋2", fn: () => { r.fat = Math.max(5, r.fat - 20); r.guts = clamp(r.guts + 2, 0, 97); log(`${r.name}を休ませた。`); c(); } }]); } },
    { k: "food", run: c => choiceSheet("寮の食堂", "食事の献立を見直すか", "管理栄養士から、鉄分と補食を増やす案が出た。", [{ nm: "案のとおりに見直す", tx: "全員の疲れ −7", fn: () => { roster().forEach(r => r.fat = Math.max(5, r.fat - 7)); log("寮の献立を見直した。", "is-good"); c(); } }, { nm: "予算を遠征に回す", tx: "全員の粘り ＋2", fn: () => { roster().forEach(r => r.guts = clamp(r.guts + 2, 0, 97)); log("遠征の回数を増やした。"); c(); } }]) },
    { k: "press", run: c => choiceSheet("取材", "密着取材の申し込みが来た", "放送されれば高校生の目にも留まる。選手は落ち着かないかもしれない。", [{ nm: "受ける", tx: "評判 ＋3、主力 5 人の疲れ ＋5", fn: () => { S.rep = clamp(S.rep + 3, 0, 100); topN(5).forEach(r => r.fat += 5); log("密着取材を受けた。"); c(); } }, { nm: "断って練習に集中する", tx: "主力 5 人の粘り ＋2", fn: () => { topN(5).forEach(r => r.guts = clamp(r.guts + 2, 0, 97)); log("取材を断り、練習に集中した。"); c(); } }]) },
    { k: "cap", run: c => { const r = pick(roster().filter(x => x.gr >= 3)); choiceSheet("選手の集まり", "4 年生から相談があった", `「下級生がポイント練習についてこられません。組を分けますか」`, [{ nm: "力の近い者で組を分ける", tx: "下級生の疲れ −8", fn: () => { roster().filter(x => x.gr <= 2).forEach(x => x.fat = Math.max(5, x.fat - 8)); log("練習の組を力ごとに分けた。"); c(); } }, { nm: "全員で同じ練習を続ける", tx: "下級生の 10000 m が 2 秒速く、疲れ ＋5", fn: () => { roster().filter(x => x.gr <= 2).forEach(x => { x.spd -= 2; x.fat = clamp(x.fat + 5, 0, 98); }); log("全員で同じ練習を続けた。"); c(); } }]); } },
    { k: "shoe", run: c => choiceSheet("用具", "新しい厚底の靴を試すか", "反発が強く速く走れるが、足への負担も変わる。", [{ nm: "主力から順に慣らす", tx: "主力 8 人が 1.5 秒速く、疲れ ＋3", fn: () => { topN(8).forEach(r => { r.spd -= 1.5; r.fat += 3; }); log("新しい靴を主力から試した。", "is-good"); c(); } }, { nm: "いまの靴で続ける", tx: "変化なし", fn: () => { log("靴は変えないことにした。"); c(); } }]) },
    { k: "cold", if: () => S.month >= 9, run: c => choiceSheet("寮", "せきをする部員が出た", "広がる前に手を打つか。", [{ nm: "3 日間、全体練習を止める", tx: "全員の疲れ −6、10000 m が 1 秒遅く", fn: () => { roster().forEach(r => { r.fat = Math.max(5, r.fat - 6); r.spd += 1; }); log("練習を 3 日止め、広がりを防いだ。"); c(); } }, { nm: "手洗いと換気で乗り切る", tx: "4 割の見込みで主力 3 人が 1 か月休む", fn: () => { if (rnd() < .4) { const a = topN(10); [a[1], a[4], a[7]].filter(Boolean).forEach(r => { r.inj = 1; r.foc = ""; }); log("風邪が広がり、主力 3 人が 1 か月休むことになった。", "is-bad"); KG1.toast("主力 3 人が 1 か月休む"); } else log("風邪は広がらなかった。", "is-good"); c(); } }]) },
    { k: "hill", run: c => { const r = roster().filter(x => !x.inj).sort((a, b) => b.up - a.up)[0]; choiceSheet("山の候補", `${r.name}を 5 区に向けて育てるか`, `坂の練習で、${esc(r.name)}だけが最後まで足取りを崩さなかった。`, [{ nm: "5 区の候補として鍛える", tx: "上り ＋7、粘り ＋3、疲れ ＋6", fn: () => { r.up = clamp(r.up + 7, 0, 98); r.guts = clamp(r.guts + 3, 0, 97); r.fat = clamp(r.fat + 6, 0, 98); log(`${r.name}を 5 区の候補として鍛え始めた。`, "is-good"); c(); } }, { nm: "平地の力を優先する", tx: "10000 m が 3 秒速く", fn: () => { r.spd -= 3; log(`${r.name}は平地の練習を優先した。`); c(); } }]); } },
  ];
  /* ---- 予選会 ---- */
  const qualify = cont => {
    const run = sty => {
      const rows = allTeams().filter(t => !S.seeds.includes(t.id)).map(t => { const a = t.roster.filter(r => !r.inj).sort((x, y) => x.spd - y.spd).slice(0, 12).map(r => { const mine = t.id === 99; const sd = mine ? (sty === "pack" ? 28 : 60) : 42; return { r, t: E.halfTime(r) * (1 + Math.max(0, r.fat - 35) * .0006) + gauss() * sd + (mine ? (sty === "pack" ? 6 : -6) : 0) }; }).sort((x, y) => x.t - y.t).slice(0, 10); while (a.length < 10) a.push({ r: null, t: 4300 }); return { t, a, s: a.reduce((p, q) => p + q.t, 0) }; }).sort((x, y) => x.s - y.s);
      const i = rows.findIndex(x => x.t.id === 99), ok = i < 10; S.qual = rows.slice(0, 10).map(x => x.t.id); S.inRace = ok; const line = rows[9].s; roster().forEach(r => r.fat = clamp(r.fat + 6, 0, 98)); S.rep = clamp(S.rep + (ok ? 2 : -7), 0, 100);
      log(ok ? `予選会を ${i + 1} 位で通過した。` : `予選会 ${i + 1} 位。本大会に届かなかった。`, ok ? "is-good" : "is-bad"); KG1.sfx(ok ? "good" : "bad");
      openSheet(`<p class="eyebrow">予選会・ハーフマラソン 10 人の合計</p><div class="big">${i + 1}<small> 位 ${ok ? "通過" : "落選"}</small></div><p class="lead">${ok ? `10 位と 11 位の境まで ${gapFmt((rows[10] ? rows[10].s : line) - rows[i].s)}の余裕があった。` : `10 位まで ${gapFmt(rows[i].s - line)}足りなかった。`}</p><table class="kg1-ledger"><tbody>${rows.map((x, k) => `<tr class="${x.t.id === 99 ? "me" : ""} ${k === 9 ? "seed" : ""}"><td>${k + 1}　${esc(x.t.name)}</td><td>${fmt(x.s)}</td></tr>`).join("")}</tbody></table><div class="foot"><button class="kg1-btn is-primary" data-x>11 月へ進む</button></div>`, { required: true, then: cont });
    };
    choiceSheet("10 月・予選会", "どう走らせるか", "12 人が走り、上位 10 人の合計タイムで争う。10 位以内なら本大会に出られる。", [{ nm: "集団で走る", tx: "ばらつきが小さい。1 人あたり 6 秒ほど遅くなる見込み", fn: () => run("pack") }, { nm: "それぞれの力で走る", tx: "1 人あたり 6 秒ほど速くなる見込み。ばらつきが大きい", fn: () => run("free") }]);
  };

  /* ================= 区間の配置 ================= */
  const entry = () => { const ids = S.order.filter(Boolean); return ids.concat(roster().filter(r => !r.inj && !ids.includes(r.id)).sort((a, b) => a.spd - b.spd).slice(0, 6).map(r => r.id)); };
  /* day 0：区間を決める / 1・2：当日変更 */
  const orderScreen = day => {
    const o = S.order, from = day === 2 ? 5 : 0, to = day === 1 ? 5 : 10, wx = day ? rcWx(day) : null, used = S.swaps[0] + S.swaps[1], leftDay = 4 - (day ? S.swaps[day - 1] : 0), left = Math.min(leftDay, 6 - used);
    const f = r => day ? `<span class="${r.form > 0 ? "up" : r.form < 0 ? "dn" : ""}">${r.form > 0 ? "▲ " : r.form < 0 ? "▼ " : ""}${E.FORM[r.form]}</span>` : `疲れ ${Math.round(r.fat)}`;
    let sum = 0; const row = i => { const l = LEGS[i], r = byId(o[i]); const t = r ? E.estTime(r, l, wx, !!day) : 0; sum += t; return `<button class="legrow ${r ? "" : "empty"}" data-l="${i}" ${day && left <= 0 ? "disabled" : ""}><span class="no ${l.tag === 2 ? "c2" : ""}">${l.n}</span><span class="l1">${l.from} → ${l.to}・${l.d} km・${l.kind}</span><span class="tm">${r ? fmt(t) : "—"}</span><span class="l2">${r ? esc(r.name) + `<small>${r.gr} 年・${fmt(r.spd)}</small>` : "選手を選ぶ"}</span><span class="fm">${r ? f(r) : ""}</span></button>`; };
    const A = [], B = []; for (let i = from; i < to; i++) (i < 5 || day === 2 && i < 8 ? A : B).push(row(i)); const ok = o.every(Boolean);
    openSheet(`<p class="eyebrow">${day ? (day === 1 ? "1 月 2 日 朝・往路" : "1 月 3 日 朝・復路") : "12 月 29 日・区間エントリー"}</p><h2>${day ? "当日の変更を決める" : "10 人を区間に並べる"}</h2><p class="lead">${day ? `天気は${wx.kind}、${wx.temp} ℃、${windTx(wx, day)}。控えの選手と入れ替えられるのは、あと ${Math.max(0, left)} 人（1 日 4 人・合計 6 人まで）。区間どうしの入れ替えはできない。` : "区間を押すと、走る選手を選べる。残りの 6 人は控えに入り、当日の朝に入れ替えられる。"}</p><div class="${B.length ? "cols" : ""}"><div>${A.join("")}</div>${B.length ? `<div>${B.join("")}</div>` : ""}</div><p class="kg1-num" style="text-align:right;font-size:16px;font-weight:600">見込み合計 ${fmt(sum)}</p><div class="foot">${day ? "" : `<button class="kg1-btn" data-x>あとで決める</button><button class="kg1-btn" id="aut">コーチの案に戻す</button>`}<button class="kg1-btn is-sig" id="okk" ${ok ? "" : "disabled"}>${day === 0 ? "この並びで本大会へ向かう" : day === 1 ? "往路をスタートする（8:00）" : "復路をスタートする（8:00）"}</button></div>`, { required: !!day, wide: true });
    $$("[data-l]").forEach(b => b.onclick = () => pickRunner(day, +b.dataset.l)); if ($("#aut")) $("#aut").onclick = () => { S.order = E.autoOrder(roster()); orderScreen(0); };
    $("#okk").onclick = () => { KG1.sfx("ok"); closeSheet(); if (day === 0) { S.swaps = [0, 0]; S.entry = entry(); S.wx = [E.mkWeather(), E.mkWeather()]; const all = [...roster(), ...S.teams.flatMap(t => t.roster)]; all.forEach(r => { if (!roster().includes(r)) r.fat = clamp(16 + gauss() * 6, 8, 50); E.rollForm(r); if (S.diff === 0) r.form = Math.max(-1, r.form); }); S.phase = "am1"; save(); orderScreen(1); } else if (day === 1) startRace(); else startDay2(); };
  };
  const rcWx = d => S.wx[d - 1];
  const windTx = (wx, d) => { const w = wx.wind * (d === 1 ? 1 : -1); return Math.abs(w) < 1 ? "風はほとんどない" : `海沿いは${w > 0 ? "向かい風" : "追い風"} ${Math.abs(w)} m/s`; };
  const pickRunner = (day, i) => {
    const l = LEGS[i], cur = S.order[i], wx = day ? rcWx(day) : null; let pool = day ? S.entry.map(byId).filter(r => r && !S.order.includes(r.id)) : roster().filter(r => !r.inj);
    const list = pool.map(r => ({ r, t: E.estTime(r, l, wx, !!day), at: S.order.indexOf(r.id) })).sort((a, b) => a.t - b.t);
    const b = openSheet(`<p class="eyebrow">${l.n} 区・${l.from} → ${l.to}・${l.d} km</p><h2>${l.n} 区を走る選手</h2><p class="lead">${l.note}${cur ? `いまは${esc(byId(cur).name)}（${day ? E.FORM[byId(cur).form] + "・" : ""}${fmt(E.estTime(byId(cur), l, wx, !!day))}）。` : ""}</p><div>${list.map(x => `<button class="pl" data-r="${x.r.id}" ${x.r.id === cur ? "disabled" : ""}><span class="a">${esc(x.r.name)}<small>${x.r.gr} 年${x.at >= 0 ? `・いま ${x.at + 1} 区` : ""}</small></span><span class="b">${fmt(x.t)}</span><span class="c"><span>10000 m ${fmt(x.r.spd)}</span><span>持久力 ${Math.round(x.r.sta)}</span><span>上り ${Math.round(x.r.up)}</span><span>下り ${Math.round(x.r.dn)}</span><span>${day ? E.FORM[x.r.form] : "疲れ " + Math.round(x.r.fat)}</span></span></button>`).join("") || "<p>入れ替えられる控えがいない。</p>"}</div><div class="foot"><button class="kg1-btn" id="bk">並びに戻る</button></div>`, { required: true });
    $("#bk").onclick = () => orderScreen(day);
    b.querySelectorAll("[data-r]").forEach(x => x.onclick = () => { const id = +x.dataset.r, at = S.order.indexOf(id); if (at >= 0) S.order[at] = cur; S.order[i] = id; if (day) { S.swaps[day - 1]++; log(`${l.n} 区を${byId(id).name}に変えた。`); } save(); orderScreen(day); });
  };

  /* ================= 本大会 ================= */
  const field = withMe => { const q = S.qual || autoQual(); const ids = [...new Set([...S.seeds, ...q])]; let ts = allTeams().filter(t => ids.includes(t.id) && (t.id !== 99 || withMe)); if (ts.length < 20) for (const t of S.teams) { if (ts.length >= 20) break; if (!ts.includes(t)) ts.push(t); } return ts.slice(0, 20); };
  const autoQual = () => allTeams().filter(t => !S.seeds.includes(t.id) && t.id !== 99).map(t => ({ id: t.id, s: avg10(t) + gauss() * 3 })).sort((a, b) => a.s - b.s).slice(0, 10).map(x => x.id);
  const newRace = withMe => { const ts = field(withMe); ts.forEach(t => { t.order = t.id === 99 ? S.order : E.autoOrder(t.roster, true); }); const r = E.mkRace(ts, 99, S.wx[0], S.wx[1], S.diff); r.log = []; r.auto = false; return r; };
  const startRace = () => { rc = newRace(true); E.startDay(rc, 1); S.phase = "run"; mode = "race"; win = ""; playing = false; prevRank = 0; rlog("20 校の 1 区走者が大手町をスタートした。", "is-event"); save(); frame(); relaySheet(); };
  const startDay2 = () => { const m = mine(); m.order = S.order.slice(); E.startDay(rc, 2); S.phase = "run"; mode = "race"; win = ""; prevRank = 0; rlog("芦ノ湖を往路の順にスタートした。10 分以上離れた大学は 8:10 に一斉に出た。", "is-event"); save(); frame(); relaySheet(); };
  const mine = () => rc.T.find(t => t.me);
  const clock = () => { const h = 8 * 3600 + rc.t; return `${Math.floor(h / 3600)}:${String(Math.floor(h % 3600 / 60)).padStart(2, "0")}`; };
  const rlog = (t, c, quiet) => { rc.log.unshift({ h: `${rc.day === 1 ? "2 日" : "3 日"} ${clock()}`, t, c }); rc.log.length = Math.min(80, rc.log.length); if (!quiet) { tickT.push({ t, c, e: performance.now() + 4200 }); if (tickT.length > 3) tickT.shift(); drawTick(); } };
  const drawTick = () => { set($("#tick"), tickT.map(x => `<div class="${x.c === "is-event" ? "is-sig" : ""}">${x.t}</div>`).join("")); };

  /* 見込み：いまの指示を区間の終わりまで続けた場合 */
  const forecast = (plan, shout) => {
    const m = mine(), l = LEGS[m.leg], s = m.run, r = m.rs[s.id], wx = rc.wx[rc.day - 1]; let k = m.km, e = s.E, t = rc.t - m.startT, dry = null, sh = shout ? 3 : s.shout; if (rc.t < m.startT) t = 0;
    const dm = { ease: .8, even: 1, push: 1.23, all: 1.62 }[plan], tp = E.tempNow(wx, l), heat = Math.max(0, tp - 9) * .022, cold = Math.max(0, 3 - tp) * .012;
    while (k < l.d) { const w = Math.min(.1, l.d - k), g = E.grade(l, k); let p = s.fp * (g >= 0 ? 1 + Math.min(g, .09) * (5 - 3 * r.up / 100) : 1 + Math.max(g, -.075) * (.6 + 1.5 * r.dn / 100)) * E.PACE[plan].mul * (sh > 0 ? .988 - .006 * r.guts / 100 : 1); e -= 95 / l.d * dm * (sh > 0 ? 1.12 : 1) * (1.13 - .26 * r.sta / 100) * (1 + heat + cold + (g > .02 ? (60 - r.up) * .0022 : 0) + (g < -.02 ? (55 - r.dn) * .0022 : 0)) * w; if (e < 25) { if (dry == null) dry = k; p *= 1 + (.145 - .045 * r.guts / 100) * Math.pow(1 - Math.max(0, e) / 25, 1.3); } t += p * w; k += w; sh -= w; }
    return { t, e, dry, left: l.d - (dry == null ? l.d : dry) };
  };
  const fTx = f => S.diff === 2 ? `区間 ${fmt(f.t)} 前後<br>${f.e > 14 ? "余裕がありそうだ" : f.e > 2 ? "最後は苦しくなりそうだ" : "最後まで持たないかもしれない"}` : `区間 ${fmt(f.t)} 前後<br>${f.e > 25 ? `体力が ${Math.round(f.e)} 余る` : f.e > 2 ? `残り ${Math.max(.1, f.left).toFixed(1)} km から苦しくなる` : `残り ${f.left.toFixed(1)} km から失速する`}`;
  const PTX = { ease: "「落ち着いて、力を残そう」", even: "「いいリズムだ、そのまま」", push: "「行けるぞ、前を追え」", all: "「ここで全部出し切れ」" };
  const planBtns = sh => ["ease", "even", "push", "all"].map(p => { const f = forecast(p, sh); return `<button class="kg1-choice" data-pl="${p}"><b>${E.PACE[p].name}</b><span>${PTX[p]}</span><span>${fTx(f)}</span></button>`; }).join("");
  const ask = km => {
    if (asked === null) return; const m = mine(), l = LEGS[m.leg], r = m.rs[m.run.id], rows = E.standings(rc), i = rows.findIndex(x => x.tm.me), rest = l.d - km; const nm = rest <= 3.05 ? `残り ${rest.toFixed(0)} km` : `${km} km 地点`;
    const near = rows[i - 1] ? `前の${esc(rows[i - 1].tm.name)}と ${gapFmt(rows[i].gap - rows[i - 1].gap)}` : "先頭を走っている"; const lg = S.diff < 2 ? `残り体力 ${Math.round(m.run.E)}` : "";
    set($("#ask"), `<div class="q"><b>${l.n} 区 ${nm}：${esc(r.name)}に声をかける</b><span>${rows[i].rank} 位・${near}${lg ? "・" + lg : ""}</span></div><div class="cs">${planBtns(shoutOn)}</div><div class="f"><button class="kg1-btn toggle" id="sh1" aria-pressed="${shoutOn}" ${m.run.used ? "disabled" : ""}>${m.run.used ? "この区間の檄は使った" : "檄を飛ばす：3 km 速く、体力も減る（1 回だけ）"}</button></div>`);
    $("#ask").hidden = false; $("#tick").hidden = true; $$("#ask [data-pl]").forEach(b => b.onclick = () => answer(b.dataset.pl)); if (!m.run.used) $("#sh1").onclick = () => { shoutOn = !shoutOn; ask(km); };
  };
  const answer = (p, silent) => { const s = mine().run; s.plan = p; if (shoutOn && !s.used) { s.used = true; s.shout = 3; rlog(`${mine().rs[s.id].name}に檄を飛ばした。`, "", true); } shoutOn = false; asked = null; $("#ask").hidden = true; $("#tick").hidden = false; KG1.sfx("ok"); if (!silent) playing = true; drawDock(); };

  /* 襷を受けたときのシート（出だしの指示） */
  const relaySheet = resumed => {
    const m = mine(), l = LEGS[m.leg], r = m.rs[m.run.id], i = m.leg, prev = i > 0 && i !== 5 ? i - 1 : -1; playing = false; drawBand(); drawDock();
    let head = ""; const rows = E.standings(rc), me1 = rows.find(x => x.tm.me); if (prev >= 0 && m.legT[prev]) { const pr = m.rs[m.order[prev]], done = rc.T.filter(t => t.legT[prev] != null).sort((a, b) => a.legT[prev] - b.legT[prev]), k = done.findIndex(t => t.me) + 1; head = `<p class="lead">${m.dnfSash.includes(prev + 1) ? `<b class="dn">${LEGS[prev].to}中継所で繰り上げスタートになった。襷はつながらなかった。</b><br>` : ""}${prev + 1} 区の${esc(pr.name)}は ${fmt(m.legT[prev])}（ここまで着いた中で区間 ${k} 位）。総合 ${me1.rank} 位で${LEGS[prev].to}中継所を出る。</p>`; }
    const wx = rc.wx[rc.day - 1];
    const b = openSheet(`<p class="eyebrow">${rc.day === 1 ? "往路" : "復路"}・${l.n} 区 ${l.from} → ${l.to}・${l.d} km</p><h2>${esc(r.name)}（${r.gr} 年）${prev >= 0 ? "が襷を受けた" : "がスタートに立つ"}</h2>${head}<p class="lead">${l.note}</p><div class="kg1-chips"><span class="kg1-chip">体調 <b>${E.FORM[r.form]}</b></span><span class="kg1-chip">${wx.kind} <b>${Math.round(E.tempNow(wx, l))} ℃</b></span><span class="kg1-chip">${windTx(wx, rc.day)}</span><span class="kg1-chip">区間記録 <b>${fmt(l.rec)}</b></span></div><div class="kg1-h">出だしの走り方</div><div class="kg1-choices">${planBtns(false)}</div><p class="hint">次に声をかけられるのは 5 km 地点。${resumed === true ? "保存したところから再開した。" : ""}</p>`, { required: true });
    b.querySelectorAll("[data-pl]").forEach(x => x.onclick = () => { closeSheet(); mine().run.plan = x.dataset.pl; KG1.sfx("ok"); hand = null; still.jump = true; playing = true; drawDock(); });
  };

  let hand = null;
  const nextCall = (m, k0, k1) => { if (S.diff === 0) return null; for (const c of E.callPoints(LEGS[m.leg])) if (k0 < c && k1 >= c) return c; return null; };
  const calls0 = (m, k0, k1) => { for (const c of E.callPoints(LEGS[m.leg])) if (k0 < c && k1 >= c) return c; return null; };
  const advance = n => {
    for (let i = 0; i < n; i++) {
      const m = mine(), leg = m.leg, k0 = m.km, E0 = m.run.E, ev = E.step(rc); if (S.diff === 2) brake(m);
      if (ev === "me" || ev === "kuri") { legEnd(leg, ev); return "end"; }
      if (m.done) return "end";
      const mk1 = LEGS[leg].marks.find(x => k0 < x[0] && m.km >= x[0]); const rows = i % 6 === 0 || mk1 ? E.standings(rc) : null;
      if (rows) { const q = rows.findIndex(x => x.tm.me) + 1; if (prevRank && q !== prevRank && m.km > .4) { const o = rows[q < prevRank ? q : q - 2]; if (Math.abs(q - prevRank) >= 1 && (m.leg > 0 || m.km > rc.breakKm - 1)) rlog(q < prevRank ? `${esc(m.rs[m.run.id].name)}が${o ? esc(o.tm.name) + "を抜き、" : ""}${q} 位に上がった。` : `${o ? esc(o.tm.name) + "に抜かれ、" : ""}${q} 位に下がった。`, q < prevRank ? "is-good" : "is-bad"); } prevRank = q; if (mk1) rlog(`${mk1[1].split(" ")[0]}を ${q} 位で通過。${rows[0].tm.me ? "先頭を走っている" : `先頭と ${gapFmt(rows[q - 1].gap)}差`}。`); }
      if (E0 >= 25 && m.run.E < 25) rlog(`${esc(m.rs[m.run.id].name)}の足取りが重くなってきた。`, "is-bad");
      const c = calls0(m, k0, m.km); if (c != null && !rc.auto) { playing = false; asked = c; shoutOn = false; KG1.sfx("alert"); drawDock(); ask(c); return "ask"; }
    }
  };
  /* 現実的：脱水・低体温によるブレーキ */
  const brake = m => { const s = m.run, wx = rc.wx[rc.day - 1], tp = E.tempNow(wx, LEGS[m.leg]); if (s.trouble || m.km < 12) return; const p = .000012 * (tp > 11 ? 3 : tp < 2 ? 2.5 : 1) * (s.E < 20 ? 5 : 1) * (s.plan === "all" || s.plan === "push" ? 1.6 : 1); if (Math.random() < p) { s.trouble = 1.12 + Math.random() * .1; rlog(`${esc(m.rs[s.id].name)}がふらついた。${tp > 8 ? "脱水" : "低体温"}の兆しがある。`, "is-event"); } };
  const legEnd = (leg, ev) => {
    playing = false; asked = null; $("#ask").hidden = true; $("#tick").hidden = false; const m = mine(), l = LEGS[leg]; if (ev === "kuri") rlog(`${l.to}中継所で繰り上げスタートになった。`, "is-event"); else rlog(leg === 4 || leg === 9 ? `${l.to}にフィニッシュした。${fmt(m.legT[leg])}。` : `${l.to}中継所で襷を渡した。${fmt(m.legT[leg])}。`, "is-event"); KG1.sfx(ev === "kuri" ? "bad" : "good");
    prevRank = 0; hand = { leg, ev, t: 0 }; drawBand();
    if (leg === 4) { E.runToEnd(rc); S.phase = "day1"; } else if (leg === 9) { E.runToEnd(rc); S.phase = "final"; } save();
    const go = () => { hand && (hand.done = true); if (leg === 4) day1Result(); else if (leg === 9) finalResult(); else relaySheet(); }; reduced() ? go() : setTimeout(go, 1700);
  };
  const skip = () => { if (asked) return KG1.toast("先に指示を決める"); if (!ov().hidden || hand && !hand.done) return; let g = 0; while (g++ < 4000) { const r = advance(1); if (r) break; } still.jump = true; drawBand(); drawProf(); drawRank(); };

  /* ---- 結果 ---- */
  const resTable = (rows, val) => `<table class="kg1-ledger"><tbody>${rows.map((t, i) => `<tr class="${t.me ? "me" : ""} ${i === 9 ? "seed" : ""}"><td>${i + 1}　<i class="sash" style="background:${t.sash === "#ffffff" ? t.c1 : t.sash}"></i>${esc(t.name)}</td><td>${fmt(val(t))}</td></tr>`).join("")}</tbody></table>`;
  const legTable = (a, b) => { const m = mine(); return `<table class="kg1-ledger"><thead><tr><th>区間・選手</th><th>タイム</th><th>区間</th></tr></thead><tbody>${LEGS.slice(a, b).map((l, k) => { const i = a + k; E.rankLeg(rc, i); const r = m.rs[m.order[i]], q = m.legRank[i], nr = m.legT[i] < l.rec; return `<tr><td>${l.n}　${esc(r.name)}（${r.gr} 年）</td><td>${fmt(m.legT[i])}</td><td class="${q <= 3 ? "is-pos" : ""}">${q === 1 ? "区間賞" : q + " 位"}${nr ? "・記録超え" : ""}</td></tr>`; }).join("")}</tbody></table>`; };
  const day1Result = () => {
    const o = rc.T.slice().sort((a, b) => a.out - b.out), i = o.findIndex(t => t.me), m = o[i], g = m.out - o[0].out; S.d1 = i + 1;
    openSheet(`<p class="eyebrow">1 月 2 日・往路の結果</p><div class="big">往路 ${i + 1}<small> 位　${fmt(m.out)}</small></div><p class="lead">${i === 0 ? "往路優勝。" : `先頭の${esc(o[0].name)}と ${gapFmt(g)}差。`}${g > 600 ? "10 分を超えたので、復路は 8:10 の一斉スタートになる。見た目の順位と総合順位が変わることに気をつける。" : i ? "復路はこの差のままスタートする。" : ""}10 位と${i < 10 ? `は ${gapFmt(o[9].out - m.out)}` : `の差は ${gapFmt(m.out - o[9].out)}`}。</p><div class="cols"><div><div class="kg1-h">自校の 5 人</div>${legTable(0, 5)}</div><div><div class="kg1-h">往路の順位</div>${resTable(o, t => t.out)}</div></div><div class="foot"><button class="kg1-btn is-primary" data-x>翌朝の復路へ進む</button></div>`, { required: true, wide: true, then: () => { roster().forEach(r => { if (!S.order.slice(0, 5).includes(r.id) && rnd() < .35) r.form = clamp(r.form + (rnd() < .5 ? -1 : 1), -2, 2); }); S.phase = "am"; save(); orderScreen(2); } });
  };
  const finalResult = () => {
    const o = rc.T.slice().sort((a, b) => a.total - b.total), i = o.findIndex(t => t.me), m = o[i], rk = i + 1, back = rc.T.slice().sort((a, b) => (a.total - a.out) - (b.total - b.out)).findIndex(t => t.me) + 1; for (let k = 0; k < 10; k++) E.rankLeg(rc, k);
    const prize = m.legRank.map((q, k) => q === 1 ? k : -1).filter(k => k >= 0), nrec = rc.legWin.map((w, k) => ({ w, k })).filter(x => x.w.t < LEGS[x.k].rec);
    KG1.sfx(rk <= 10 ? "good" : "bad"); const h = rk === 1 ? "総合優勝。胴上げが始まった" : rk <= 3 ? "表彰台に上がった" : rk <= 10 ? "シード権を手にした" : `シード権まで ${gapFmt(m.total - o[9].total)}届かなかった`;
    openSheet(`<p class="eyebrow">1 月 3 日・総合成績</p><div class="big">総合 ${rk}<small> 位　${fmt(m.total)}</small></div><h2>${h}</h2><p class="lead">往路 ${S.d1} 位、復路 ${back} 位。${m.dnfSash.length ? `襷は ${m.dnfSash.map(n => LEGS[n - 1].to).join("・")}で途切れた。` : "襷は最後までつながった。"}${prize.length ? `区間賞は${prize.map(k => `${k + 1} 区の${esc(m.rs[m.order[k]].name)}`).join("、")}。` : ""}${rk > 1 ? `優勝は${esc(o[0].name)}（${fmt(o[0].total)}）。` : ""}</p><div class="cols"><div><div class="kg1-h">自校の 10 人</div>${legTable(0, 10)}${nrec.length ? `<div class="kg1-h">区間記録を超えた走り</div>${nrec.map(x => `<p>${x.k + 1} 区 ${esc(x.w.name)}（${esc(x.w.team)}）${fmt(x.w.t)}</p>`).join("")}` : ""}</div><div><div class="kg1-h">総合順位 <span class="aside">10 位までシード権</span></div>${resTable(o, t => t.total)}</div></div><div class="foot"><button class="kg1-btn is-primary" data-x>春を迎える</button></div>`, { required: true, wide: true, then: () => {
      m.legRank.forEach((q, k) => { const r = byId(m.order[k]); r && r.hist.push({ y: S.year, n: k + 1, r: q }); }); S.hist.unshift({ y: S.year, a: S.d1, b: back, r: rk, t: m.total }); S.rep = clamp(S.rep + (rk === 1 ? 10 : rk <= 3 ? 7 : rk <= 10 ? 3 : -4) + prize.length + (58 - S.rep) * .12, 5, 100); log(`本大会は総合 ${rk} 位（${fmt(m.total)}）。${rk <= 10 ? "シード権を得た。" : "来年は予選会から。"}`, rk <= 10 ? "is-good" : "is-bad"); endYear(o.slice(0, 10).map(t => t.id)); } });
  };
  const watchRace = () => {
    S.wx = [E.mkWeather(), E.mkWeather()]; S.teams.forEach(t => t.roster.forEach(r => { r.fat = 24; E.rollForm(r); })); rc = newRace(false); E.startDay(rc, 1); E.runToEnd(rc); E.startDay(rc, 2); E.runToEnd(rc); const o = rc.T.slice().sort((a, b) => a.total - b.total); rc = null;
    openSheet(`<p class="eyebrow">1 月 3 日・沿道</p><h2>優勝は${esc(o[0].name)}</h2><p class="lead">走れなかった悔しさを、選手たちは黙って見つめていた。</p>${resTable(o, t => t.total)}<div class="foot"><button class="kg1-btn is-primary" data-x>春を迎える</button></div>`, { required: true, then: () => { S.hist.unshift({ y: S.year }); roster().forEach(r => r.guts = clamp(r.guts + 4, 0, 97)); log("本大会を沿道から見た。全員の粘りが 4 上がった。"); endYear(o.slice(0, 10).map(t => t.id)); } });
  };
  /* ---- 卒業と勧誘 ---- */
  const endYear = seeds => {
    rc = null; hand = null; tickT = []; drawTick(); still.jump = true; S.seeds = seeds; S.qual = null; S.order = null; S.lost = roster().filter(r => r.gr === 4).map(r => r.name); const used = new Set(allTeams().flatMap(t => t.roster.map(r => r.name)));
    S.me.roster = roster().filter(r => r.gr < 4); roster().forEach(r => { r.gr++; r.fat = 18; r.form = 0; r.inj = 0; r.foc = ""; });
    S.teams.forEach(t => { t.base = t.base == null ? t.lv : t.base; t.lv += gauss() * 5 + (t.base - t.lv) * .25; t.roster = t.roster.filter(r => r.gr < 4); t.roster.forEach(r => { r.gr++; r.spd -= 2 + rnd() * 3.5; r.form = 0; }); while (t.roster.length < 14) t.roster.push(E.mkRunner(t.lv + 13 + rnd() * 14, 11, 1, used, { sta: -8, up: -6, dn: -5 })); });
    const n = 10; S.cand = Array.from({ length: n }, (_, k) => { const c = E.mkRunner(1779 - S.rep * .42 + (k - 4.5) * 2, 13, 1, used, pick([null, null, { up: 26 }, { dn: 26 }, { sta: 16 }])); c.cost = clamp(Math.round((1788 - c.spd) * .42 + (c.pot - 1) * 16 + Math.max(0, c.up - 60) * .22 + 7), 3, 40); return c; }).sort((a, b) => b.cost - a.cost); S.got = []; S.pts = Math.round(42 + S.rep * .55); S.phase = "spring"; S.month = 13; mode = "season"; win = ""; save(); frame(); springScreen();
  };
  const springScreen = () => {
    const need = Math.min(S.cand.length, 20 - roster().length), used = S.got.reduce((a, id) => a + S.cand.find(c => c.id === id).cost, 0), left = S.pts - used;
    openSheet(`<p class="eyebrow">3 月・卒業と勧誘</p><h2>4 年生 ${S.lost.length} 人が卒業した</h2><p class="lead">${S.lost.map(esc).join("、")}。来年の新入生を ${need} 人まで誘える。声をかける力は評判で決まり、残り <b class="kg1-num">${left}</b> / ${S.pts}。</p><div>${S.cand.map(c => { const on = S.got.includes(c.id), off = !on && (c.cost > left || S.got.length >= need); return `<button class="pl sel" data-c="${c.id}" aria-pressed="${on}" ${off ? "disabled" : ""}><span class="a" style="color:inherit">${esc(c.name)}<small style="color:inherit">10000 m ${fmt(c.spd)}</small></span><span class="b">${on ? "✓ " : ""}${c.cost}</span><span class="c" style="color:inherit"><span>持久力 ${Math.round(c.sta)}</span><span>上り ${Math.round(c.up)}</span><span>下り ${Math.round(c.dn)}</span><span>伸びしろ ${c.pot > 1.3 ? "とても大きい" : c.pot > 1.05 ? "大きい" : c.pot > .8 ? "ふつう" : "小さい"}</span></span></button>`; }).join("")}</div><p class="hint">誘わなかった枠には、一般入部の選手が入る。</p><div class="foot"><button class="kg1-btn is-primary" id="sp1">${S.got.length} 人を迎えて ${S.year + 1} 年目を始める</button></div>`, { required: true, wide: true });
    $$("[data-c]").forEach(b => b.onclick = () => { const id = +b.dataset.c, y = $("#sh").scrollTop; S.got = S.got.includes(id) ? S.got.filter(x => x !== id) : [...S.got, id]; springScreen(); $("#sh").scrollTop = y; });
    $("#sp1").onclick = () => { closeSheet(); const u = new Set(allTeams().flatMap(t => t.roster.map(r => r.name))); S.got.forEach(id => { const c = S.cand.find(x => x.id === id); delete c.cost; roster().push(c); }); while (roster().length < 20) roster().push(E.mkRunner(1798 - S.rep * .2, 12, 1, u)); S.year++; S.month = 4; S.phase = ""; S.inRace = S.seeds.includes(99); S.cand = null; log(`${S.year} 年目が始まった。${S.inRace ? "シード校として本大会に出られる。" : "10 月の予選会から本大会をめざす。"}`, "is-event"); save(); win = innerWidth >= 920 ? "train" : ""; frame(); };
  };

  /* ---- レース中の窓 ---- */
  const drawRank = () => {
    const rows = E.standings(rc), i = rows.findIndex(r => r.tm.me), a = clamp(i - 3, 0, rows.length - 7); const show = rows.slice(a, a + 7), g = rows[i].gap;
    set($("#rank"), `<div class="h"><span>総合順位</span><span>自校との差</span></div><div class="in">${show.map(r => { const d = r.gap - g; return `<div class="rk ${r.tm.me ? "me" : ""} ${r.rank === 11 ? "seed" : ""} ${Math.abs(r.rank - i - 1) > 1 ? "far" : ""}"><span class="n">${r.rank}</span><i style="background:${r.tm.c1}"></i><span class="t">${esc(r.tm.name)}</span><span class="g">${r.tm.me ? "" : (Math.abs(d) < .5 ? "" : d < 0 ? "−" : "＋") + fmt(Math.abs(d))}</span></div>`; }).join("")}</div>`);
  };
  const wRank = b => { const rows = E.standings(rc); set(b, `<table class="kg1-ledger"><thead><tr><th>総合</th><th>地点</th><th>先頭との差</th></tr></thead><tbody>${rows.map(r => `<tr class="${r.tm.me ? "me" : ""} ${r.rank === 10 ? "seed" : ""}"><td>${r.rank}　<i class="sash" style="background:${r.tm.sash === "#ffffff" ? r.tm.c1 : r.tm.sash}"></i>${esc(r.tm.name)}</td><td>${r.tm.done ? "着" : `${r.tm.leg + 1} 区 ${r.tm.km.toFixed(1)}`}</td><td>${r.rank === 1 ? "—" : "＋" + fmt(r.gap)}</td></tr>`).join("")}</tbody></table>${rc.day === 2 ? '<p class="hint sec">復路の順位は、往路の時間差を足した総合の順位。</p>' : ""}`); };
  const wLeg = b => { const m = mine(), l = LEGS[m.leg], r = m.rs[m.run.id]; set(b, `<div class="kg1-h">${l.n} 区・${l.kind}</div><p class="sec">${l.note}</p><dl class="kg1-kv is-2 sec"><div><dt>走る選手</dt><dd>${esc(r.name)}</dd></div><div><dt>いまの指示</dt><dd>${E.PACE[m.run.plan].name}</dd></div><div><dt>距離</dt><dd>${l.d} km</dd></div><div><dt>区間記録</dt><dd>${fmt(l.rec)}</dd></div></dl><div class="kg1-h">見どころ</div>${l.marks.map(x => `<div class="kg1-row" style="display:flex;justify-content:space-between"><span>${x[1]}</span><span class="kg1-num">${x[0]} km</span></div>`).join("")}${m.legT.length ? `<div class="kg1-h">ここまでの区間タイム</div>${m.legT.map((t, i) => t ? `<div class="kg1-row" style="display:flex;justify-content:space-between"><span>${i + 1} 区 ${esc(m.rs[m.order[i]].name)}</span><span class="kg1-num">${fmt(t)}</span></div>` : "").join("")}` : ""}`); };

  /* 高低図：いまの区間と各校の位置 */
  const drawProf = () => {
    const c = $("#pf"); if (!c || mode !== "race") return; const b = c.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1), W = b.width, H = b.height; if (!W) return; if (c.width !== Math.round(W * d)) { c.width = Math.round(W * d); c.height = Math.round(H * d); }
    const x = c.getContext("2d"), cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim(), m = mine(), l = LEGS[hand && !hand.done ? hand.leg : m.leg], es = l.prof.map(p => p[1]), lo = Math.min(...es), hi = Math.max(...es, lo + 60); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H);
    const X = k => 6 + (W - 12) * k / l.d, Y = e => H - 18 - (H - 46) * (e - lo) / (hi - lo); x.beginPath(); x.moveTo(X(0), H - 16); l.prof.forEach(p => x.lineTo(X(p[0]), Y(p[1]))); x.lineTo(X(l.d), H - 16); x.closePath(); x.fillStyle = v("--surface2"); x.fill(); x.save(); x.clip(); const mk = hand && !hand.done ? l.d : m.km; x.fillStyle = v("--accent"); x.globalAlpha = .4; x.fillRect(0, 0, X(mk), H); x.restore(); x.beginPath(); l.prof.forEach((p, i) => i ? x.lineTo(X(p[0]), Y(p[1])) : x.moveTo(X(p[0]), Y(p[1]))); x.strokeStyle = v("--ink"); x.lineWidth = 1.6; x.stroke();
    x.font = "500 12px 'Barlow Semi Condensed','Zen Kaku Gothic New',sans-serif"; x.textBaseline = "alphabetic"; x.fillStyle = v("--muted"); x.textAlign = "left"; x.fillText(l.from, 6, H - 3); x.textAlign = "right"; x.fillText(l.to, W - 6, H - 3); x.textAlign = "center"; let lx = 60; for (const q of l.marks) { const w = x.measureText(q[1]).width; if (X(q[0]) - w / 2 > lx && X(q[0]) + w / 2 < W - 50) { x.fillText(q[1], X(q[0]), H - 3); lx = X(q[0]) + w / 2 + 6; } } x.fillStyle = v("--sig"); for (const k of E.callPoints(l)) { x.beginPath(); x.moveTo(X(k), H - 16); x.lineTo(X(k) - 4, H - 23); x.lineTo(X(k) + 4, H - 23); x.fill(); }
    if (hand && !hand.done) return; for (const t of rc.T) { if (t.done || t.leg !== m.leg || t.me || rc.t < t.startT) continue; const px = X(t.km), py = Y(E.elev(l, t.km)); x.beginPath(); x.arc(px, py - 5, 4.5, 0, 7); x.fillStyle = t.c1; x.fill(); x.strokeStyle = v("--surface"); x.lineWidth = 1.2; x.stroke(); }
    const px = X(m.km), py = Y(E.elev(l, m.km)); x.beginPath(); x.moveTo(px, py - 2); x.lineTo(px, py - 25); x.strokeStyle = v("--ink"); x.lineWidth = 2; x.stroke(); x.fillStyle = v("--sig"); x.beginPath(); const dr = px > W - 40 ? -1 : 1; x.moveTo(px, py - 26); x.lineTo(px + 20 * dr, py - 20); x.lineTo(px, py - 14); x.fill(); c.setAttribute("aria-label", `${l.n} 区の高低図。${m.km.toFixed(1)} km を走行中`);
  };

  /* ---- 情景に渡す値 ---- */
  const look = r => r.id * 7 % 23;
  const view = dt => {
    const { rh } = Scene.size(), mob = innerWidth < 920;
    if (mode === "start") { const k = KITS[st.kit]; return { land: "sea", hour: 10.5, weather: "晴れ", season: "winter", grade: 0, crowd: .7, speed: 1, mx: innerWidth < 700 ? .4 : .5, me: { c1: k[0], c2: k[1], sash: k[2], no: "11", team: st.name, look: 1 }, others: [{ id: 1, team: "城南大", dx: rh * 1.05, lane: -1, c1: "#c8202f", c2: "#fff", sash: "#1d2430", no: "6", look: 2, ph: 1.1 }, { id: 2, team: "駒込学院大", dx: -rh * 1.15, lane: 1, c1: "#e8e8ec", c2: "#2b4fa0", sash: "#7a4fc0", no: "5", look: 3, ph: 2.3 }], jump: still.jump, lift: -10 }; }
    if (mode === "season") { const s = MON[S.month] || MON[4], camp = S.month === 8, t = me(), rs = topN(6); return { land: camp ? "camp" : "campus", hour: S.month >= 11 ? 8.2 : 9.5, weather: S.month === 6 ? "くもり" : "晴れ", season: s[1], grade: camp ? .03 : 0, crowd: 0, speed: anim ? 1.7 : .72, lift: mob ? 20 : 30, mx: mob ? .5 : .62, others: rs.map((r, i) => ({ id: "s" + i, team: t.name, no: "", dx: rh * (i - 2.5) * (Scene.is3d ? .82 : .62), lane: [0, -2, 1, -1, 2, 0][i] * .9, c1: t.c1, c2: t.c2, c3: "#2a3338", bib: false, sash: null, look: look(r), ph: i * 1.3, label: r.name.split(" ")[0] })), jump: still.jump }; }
    const m = mine(), h = hand && !hand.done ? hand : null, li = h ? h.leg : m.leg, l = LEGS[li], km = h ? l.d : Math.min(l.d, m.km), wx = rc.wx[rc.day - 1], sc = d => Math.sign(d) * rh * .62 * Math.pow(Math.abs(d), .55); const r = m.rs[h ? m.order[li] : m.run.id];
    const v = { land: E.landAt(l, km), hour: 8 + rc.t / 3600, weather: wx.kind, snow: wx.kind === "雪", season: "winter", grade: E.grade(l, km), crowd: [5, 6].includes(l.n) && km > 4 && km < 16 ? .45 : .82, speed: playing ? 1 : asked ? .8 : h ? .15 : ov().hidden ? .8 : 0, stop: h && !playing, car: !(li === 0 && km < 2), lift: lift = lift + ((mob ? 36 + (asked ? 150 : 0) : 44 + (asked ? 128 : 0)) - lift) * (still.jump ? 1 : Math.min(1, dt * 7)), jump: still.jump, others: [], me: { c1: m.c1, c2: m.c2, sash: m.dnfSash.includes(li) && li !== 4 && li !== 9 ? "#ffffff" : m.sash, no: String(li + 1), look: look(r), team: S.me.name, label: r.name, tired: clamp((45 - m.run.E) / 45, 0, 1) } };
    if (h) { v.relay = { name: li === 4 || li === 9 ? l.to + " FINISH" : l.to + "中継所", x: rh * .45, hand: h.ev !== "kuri" && li !== 4 && li !== 9 }; v.focus = Scene.is3d && v.relay.hand ? .55 : 0; if (li !== 4 && li !== 9 && h.ev !== "kuri") { const n = m.rs[m.order[li + 1]]; v.me.stand = true; v.me.hold = true; v.me.reach = 1; v.me.noSash = true; v.others.push({ id: "next", team: S.me.name, dx: rh * (Scene.is3d ? .62 : .72), lane: 0, c1: m.c1, c2: m.c2, no: String(li + 2), look: look(n), stand: true, reach: -1, label: n.name }); } return v; }
    if (m.done) return v; const p = E.posOf(m), near = [];
    for (const t of rc.T) { if (t.me || t.done || rc.t < t.startT) continue; const d = (E.posOf(t) - p) * 1000; if (Math.abs(d) < 60) near.push({ t, d }); } near.sort((a, b) => Math.abs(a.d) - Math.abs(b.d));
    const ids = new Set(); near.slice(0, 12).forEach((n, i) => { const q = n.t.rs[n.t.run.id]; let x = lookDx.get(n.t.id); const tg = sc(n.d + (Math.abs(n.d) < .8 ? (n.t.id % 5 - 2) * .5 : 0)); x = x == null || still.jump ? tg : x + (tg - x) * Math.min(1, dt * 4); lookDx.set(n.t.id, x); ids.add(n.t.id); v.others.push({ id: n.t.id, team: n.t.name, dx: x, lane: [-1.7, -.9, .9, 1.7, -2.4][n.t.id % 5], c1: n.t.c1, c2: n.t.c2, sash: n.t.sash, no: String(n.t.id + 1), look: look(q), ph: n.t.id * 1.1, tired: clamp((35 - n.t.run.E) / 35, 0, 1), label: i < (mob ? 2 : 4) ? n.t.name : "" }); }); for (const k of lookDx.keys()) if (!ids.has(k)) lookDx.delete(k);
    v.lead = E.standings(rc)[0].tm.me && rc.day === 1 || !rc.T.some(t => !t.me && E.posOf(t) > p); const rest = (l.d - km) * 1000; if (rest < 120) v.relay = { name: li === 4 || li === 9 ? "FINISH" : l.to + "中継所", x: sc(rest) + rh * .5 }; else { const q = l.marks.find(z => Math.abs(z[0] - km) < .18); if (q) v.mark = { name: q[1].split(" ")[0], x: (q[0] - km) / .18 * Scene.size().span * .8 }; const w = E.WATER.find(z => Math.abs(z - km) < .12); if (w) v.water = (w - km) / .12 * Scene.size().span * .7; } return v;
  };
  /* 操作の面に隠れていない範囲（上・右・下・左）を測り、選手をその真ん中に映す */
  let padC = null, padT = 0;
  const pads = () => { const n = performance.now(); if (padC && n - padT < 180) return padC; padT = n; if (mode === "start") return padC = [0, 0, innerWidth < 920 ? 60 : 40, 0]; const h = q => { const e = $(q); return e && !e.hidden ? e.getBoundingClientRect() : null; }, mob = innerWidth < 920, d = h("#ask") || h("#dock"), b = h("#band"), w = mob ? null : h("#win"), k = mode === "race" ? h("#rank") : null; { const c = $("#cams"); c.style.bottom = mob && d ? innerHeight - d.top + 8 + "px" : ""; c.style.visibility = mob && (asked || win) ? "hidden" : ""; } return padC = [(b ? b.bottom : 0) + (mob && k ? k.height : 0), k && !mob ? 120 : 0, d ? innerHeight - d.top : 0, w ? w.right : mob ? 0 : 72]; };
  const CAMS = [["auto", "自動"], ["side", "横"], ["front", "正面"], ["rear", "後ろ"], ["air", "空撮"]];
  const frameCam = () => { const c = $("#cams"); c.hidden = !(Scene.is3d && (mode === "race" || mode === "season")); if (c.hidden) return; set(c, CAMS.map(([k, n]) => `<button data-c3="${k}" aria-pressed="${opt.cam === k}">${n}</button>`).join("")); c.querySelectorAll("button").forEach(b => b.onclick = () => { opt.cam = b.dataset.c3; Scene.setCam(opt.cam); saveOpt(); frameCam(); }); };
  let acc = 0, lift = 40;
  const loop = now => {
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    try {
      if (mode === "race" && rc && playing) { acc += dt * spd / E.DT; const n = Math.floor(acc); acc -= n; if (n) advance(n); }
      if (tickT.length && tickT[0].e < now) { tickT.shift(); drawTick(); }
      uiT += dt; if (mode === "race" && rc && uiT > .25 && playing) { uiT = 0; drawBand(); drawProf(); drawRank(); if (win === "rank" || win === "leg" || win === "log") { const w = $("#winb"), y = w.scrollTop; drawWin(); w.scrollTop = y; } }
      if (document.visibilityState !== "hidden") { if (Scene.takeSwap()) { still.jump = true; lookDx.clear(); frameCam(); } const v = view(dt); v.reduced = reduced(); v.pad = pads(); v.hold = !!asked; Scene.draw(v, dt); still.jump = false; const lab = mode === "race" ? `${LEGS[mine().leg].n} 区を走る${mine().rs[mine().run.id].name}` : "練習で走る選手たち"; const cv = $("#cv"); if (cv.dataset.l !== lab) { cv.dataset.l = lab; cv.setAttribute("aria-label", lab); } }
    } catch (e) { console.error(e); }
    requestAnimationFrame(loop);
  };
  addEventListener("resize", () => { Scene.resize(); drawProf(); });
  addEventListener("keydown", e => { if (e.target.matches && e.target.matches("input,textarea")) return; if (e.key === "Escape" && win && ov().hidden) { win = ""; frame(); } if (e.key === " " && mode === "race" && ov().hidden && !asked && (e.target === document.body)) { e.preventDefault(); $("#pp").click(); } if (asked && ov().hidden && "1234".includes(e.key)) { const b = $$("#ask [data-pl]")[+e.key - 1]; b && b.click(); } });
  loadOpt(); startScreen(); requestAnimationFrame(loop);
  window.__ek = { get S3() { return Scene3D; }, get S() { return S; }, get rc() { return rc; }, get mode() { return mode; }, get asked() { return asked; }, set spd(v) { spd = v; } };
})();
