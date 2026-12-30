/* 条件をそろえた比較。使い方: node tools/ab.js 回数 [hakone|izumo|ise]
   同じチーム・同じ天気・同じ相手で、指示や能力値だけを変えて順位とタイムの差を測る */
const E = require("../src/engine.js"), N = +process.argv[2] || 40, cid = process.argv[3] || "hakone", clone = x => JSON.parse(JSON.stringify(x));
const world = k => { E.R.s = 7000 + k * 97; const used = new Set(), T = E.UNIV.slice(0, 20).map((u, i) => { const t = E.mkTeam(u, i, used); t.bond = 50; return t; }), me = T[9]; T.forEach(t => { t.roster.forEach(r => { r.fat = 20 + E.gauss() * 6; E.rollForm(r, cid); }); }); return { T, me: me.id, wx: [E.mkWeather(cid), E.mkWeather(cid)] }; };
const race = (w, k, mod, plan) => {
  const T = clone(w.T), me = T.find(t => t.id === w.me); if (mod) me.roster.forEach(mod); T.forEach(t => { t.order = E.autoOrder(t.roster, true, cid); }); if (plan && plan.order) me.order = plan.order(me);
  E.R.s = 90000 + k * 31; const rc = E.mkRace(T, w.me, w.wx[0], w.wx[1], 1, cid), m = rc.T.find(t => t.id === w.me); rc.auto = !plan || !plan.fn; const days = E.COURSES[cid].days.length;
  for (let d = 1; d <= days; d++) { E.startDay(rc, d); let g = 0, ok = null; while (!rc.T.every(x => x.done) && g++ < 40000) { if (plan && plan.fn && !m.done && m.run) { const l = E.legsOf(rc)[m.leg]; if (m.km === 0) m.run.plan = plan.start || "even"; const cp = E.callPoints(l), c = cp.find(c => m.km >= c && !(m.run.dn || []).includes(c)); if (c != null) { m.run.dn = [...(m.run.dn || []), c]; plan.fn(rc, m, l, c); } } E.step(rc); } }
  for (let i = 0; i < E.legsOf(rc).length; i++) E.rankLeg(rc, i); const o = rc.T.slice().sort((a, b) => a.total - b.total); return { t: m.total, r: o.findIndex(t => t.id === w.me) + 1, leg: m.legT.slice(), wx: rc.wx };
};
const W = Array.from({ length: N }, (_, k) => world(k)), av = a => a.reduce((x, y) => x + y, 0) / a.length, sd = a => { const m = av(a); return Math.sqrt(av(a.map(x => (x - m) ** 2)) / a.length); };
const reform = (s, v) => (w, k) => { const w2 = clone(w), me = w2.T.find(t => t.id === w.me); E.R.s = 4000 + k * 13; me.roster.forEach(r => { r[s] = Math.min(98, r[s] + v); E.rollForm(r, cid); }); return race(w2, k); };
const cmp = (nm, base, f) => { const x = W.map((w, k) => f(w, k)), d = x.map((q, k) => q.t - base[k].t); console.log(nm.padEnd(16, "　"), "差", av(d).toFixed(0).padStart(5), "秒 ±" + sd(d).toFixed(0).padStart(3), " 平均", av(x.map(q => q.r)).toFixed(1), "位"); return x; };
module.exports = { E, W, race, cmp, av, sd, N, cid };
if (require.main === module) {
  const b = W.map((w, k) => race(w, k)); console.log(cid, N, "回　基準：自動", E.fmt(av(b.map(x => x.t))), av(b.map(x => x.r)).toFixed(1), "位");
  console.log("--- 能力値を全員 ＋20"); for (const s of E.SK.filter(s => !["ment", "tough", "rec"].includes(s))) cmp(E.STATS[s][0], b, (w, k) => race(w, k, r => { r[s] = Math.min(98, r[s] + 20); })); { const b2 = W.map(reform("ment", 0)); console.log("（平常心は調子を振り直して比較）"); cmp("平常心", b2, reform("ment", 20)); } cmp("速さ 10 秒", b, (w, k) => race(w, k, r => { r.spd -= 10; })); cmp("疲れ ＋20", b, (w, k) => race(w, k, r => { r.fat += 20; })); cmp("体調 ＋1", b, (w, k) => race(w, k, r => { r.form = Math.min(2, r.form + 1); }));
  console.log("--- 指示");
  const P = (nm, p) => cmp(nm, b, (w, k) => race(w, k, null, p)), set = p => ({ start: p, fn: (rc, m) => { m.run.plan = p; } });
  const near = (rc, m) => { const a = rc.nb && rc.nb.ahead.get(m); return a && a.d < 60 ? a : null; };
  const pe = P("ずっと設定どおり", set("even")); P("ずっと抑える", set("ease")); P("ずっと攻める", set("push")); P("ずっと出し切る", set("all"));
  P("最後だけ出し切る", { start: "even", fn: (rc, m, l, c) => { m.run.plan = l.d - c < 1.6 ? "all" : "even"; } }); P("最後3kmから", { start: "even", fn: (rc, m, l, c) => { m.run.plan = l.d - c < 3.2 ? "all" : "even"; } });
  P("つけるときつく", { start: "even", fn: (rc, m, l, c) => { m.run.plan = l.d - c < 1.6 ? "all" : near(rc, m) ? "follow" : "even"; } });
  P("毎回揺さぶる", { start: "even", fn: (rc, m, l, c) => { const n = rc.nb && [rc.nb.ahead.get(m), rc.nb.behind.get(m)].some(x => x && x.d < 15); if (n && (m.run.shk || 0) < 2) { E.shake(rc, m); m.run.shk = (m.run.shk || 0) + 1; } m.run.plan = l.d - c < 1.6 ? "all" : "even"; } });
  P("檄＋最後だけ", { start: "even", fn: (rc, m, l, c) => { if (!m.run.used && l.d - c <= 5.1) { m.run.used = true; m.run.shout = 3; } m.run.plan = l.d - c < 1.6 ? "all" : "even"; } });
  P("見込み最速を選ぶ", { start: "even", fn: (rc, m, l, c) => { const a = near(rc, m); let bt = 1e9, bp = "even"; for (const p of ["ease", "even", "push", "all"].concat(a ? ["follow"] : [])) { const f = E.forecast(rc, m, p, { ctx: a ? { ahead: a.d, aheadPace: a.tm.run.pace, behind: 20 } : null }); if (f.t < bt) { bt = f.t; bp = p; } } m.run.plan = bp; } });
  console.log("--- 配置"); P("配置ランダム", { order: m => m.roster.filter(r => !r.inj).map(r => [E.rnd(), r.id]).sort((a, b) => a[0] - b[0]).map(x => x[1]).slice(0, E.COURSES[cid].legs.length) });
}
