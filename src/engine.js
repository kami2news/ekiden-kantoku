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
      land: [[0, "city"], [7, "town"], [17.3, "bridge"], [18.8, "town"]], note: "ほぼ平ら。集団で進み、17.8kmの六郷橋の上りで差がつきやすい。" },
    { n: 2, d: 23.1, from: "鶴見", to: "戸塚", rec: 3909, kind: "最長区間", tag: 1,
      prof: [[0, 4], [8.2, 5], [12.5, 8], [13.8, 22], [15.3, 56], [16.5, 32], [18.5, 38], [20, 24], [21.2, 34], [22.4, 58], [23.1, 52]],
      marks: [[8.2, "横浜駅前"], [12.7, "保土ケ谷"], [15.2, "権太坂"], [21.6, "戸塚の壁"]],
      land: [[0, "town"], [6.5, "city"], [10.5, "town"], [13.5, "hill"], [17, "town"], [20.5, "hill"]], note: "15kmの権太坂と、中継所手前1.5kmの「戸塚の壁」で足が止まりやすい。" },
    { n: 3, d: 21.4, from: "戸塚", to: "平塚", rec: 3565, kind: "下って海へ", tag: 1,
      prof: [[0, 52], [2, 58], [6, 46], [7.6, 40], [9.2, 12], [11.5, 6], [14.5, 5], [18, 6], [21.4, 5]],
      marks: [[7.7, "遊行寺の坂"], [11.6, "浜須賀"], [14.3, "茅ヶ崎"], [18.1, "湘南大橋"]],
      land: [[0, "town"], [6.5, "hill"], [9.5, "town"], [11.3, "sea"], [17.6, "seabridge"], [18.8, "sea"]], note: "11kmまで下りが多く、浜須賀から海沿いに出る。向かい風の年はタイムが落ちる。" },
    { n: 4, d: 20.9, from: "平塚", to: "小田原", rec: 3600, kind: "山への準備", tag: 3,
      prof: [[0, 5], [3, 9], [6, 16], [8, 11], [10, 25], [12, 14], [14, 24], [15.5, 9], [18, 14], [20.9, 36]],
      marks: [[4.7, "大磯"], [9.6, "二宮"], [15.2, "酒匂橋"], [17.6, "小田原城下"]],
      land: [[0, "sea"], [3.2, "pine"], [8.2, "town"], [11, "sea"], [14.8, "bridge"], [16, "town"]], note: "細かい起伏が続く。酒匂橋を過ぎると、小田原までゆるい上り。" },
    { n: 5, d: 20.8, from: "小田原", to: "芦ノ湖", rec: 4036, kind: "山上り", tag: 2,
      prof: [[0, 36], [2.5, 75], [3.6, 105], [5, 185], [7, 340], [9.3, 440], [11.7, 610], [14.2, 770], [16.2, 874], [17.5, 815], [18.7, 745], [20.8, 728]],
      marks: [[3.5, "箱根湯本"], [7, "大平台"], [9.4, "宮ノ下"], [11.8, "小涌谷"], [16.2, "最高点 874 m"], [18.8, "元箱根"]],
      land: [[0, "town"], [2.6, "onsen"], [4.4, "mountain"], [8.8, "onsen"], [10, "mountain"], [15, "summit"], [18.4, "lake"]], note: "16.2kmの最高点まで、標高差は約840m。上りの得意な選手とそうでない選手で数分違う。" },
    { n: 6, d: 20.8, from: "芦ノ湖", to: "小田原", rec: 3407, kind: "山下り", tag: 2,
      prof: [[0, 728], [2.1, 745], [3.3, 815], [4.6, 874], [6.6, 770], [9.1, 610], [11.5, 440], [13.8, 340], [15.8, 185], [17.2, 105], [18.3, 75], [20.8, 36]],
      marks: [[4.6, "最高点 874 m"], [9, "小涌谷"], [11.4, "宮ノ下"], [13.8, "大平台"], [17.3, "箱根湯本"]],
      land: [[0, "lake"], [2.4, "summit"], [5.8, "mountain"], [10.8, "onsen"], [12, "mountain"], [16.4, "onsen"], [18.2, "town"]], note: "4.6kmまで上り、そこから13km下る。箱根湯本から先の3.5kmで足が止まりやすい。" },
    { n: 7, d: 21.3, from: "小田原", to: "平塚", rec: 3643, kind: "追う者・逃げる者", tag: 3,
      prof: [[0, 36], [2.9, 14], [5.4, 9], [6.9, 24], [8.9, 14], [10.9, 25], [12.9, 11], [14.9, 16], [17.9, 9], [21.3, 5]],
      marks: [[3.3, "小田原城下"], [5.7, "酒匂橋"], [11.3, "二宮"], [16.2, "大磯"]],
      land: [[0, "town"], [5, "bridge"], [6.2, "sea"], [10, "town"], [12.8, "pine"], [17.8, "sea"]], note: "前半に起伏があり、大磯からは平ら。スタートは寒く、途中から気温が上がる。" },
    { n: 8, d: 21.4, from: "平塚", to: "戸塚", rec: 3825, kind: "海から坂へ", tag: 3,
      prof: [[0, 5], [3.4, 6], [7, 5], [9.9, 6], [12.2, 12], [13.8, 14], [15.9, 46], [17.5, 44], [19.4, 58], [21.4, 52]],
      marks: [[3.3, "湘南大橋"], [7.1, "茅ヶ崎"], [9.8, "浜須賀"], [15.6, "遊行寺の坂"]],
      land: [[0, "sea"], [2.8, "seabridge"], [4, "sea"], [10.2, "town"], [13.6, "hill"], [17, "town"]], note: "海沿いの平らな道のあと、15.6kmに遊行寺の坂がある。" },
    { n: 9, d: 23.1, from: "戸塚", to: "鶴見", rec: 4035, kind: "復路のエース区間", tag: 1,
      prof: [[0, 52], [0.7, 58], [1.9, 34], [3.1, 24], [4.6, 38], [6.6, 32], [7.8, 56], [9.3, 22], [10.6, 8], [14.9, 5], [23.1, 4]],
      marks: [[7.8, "権太坂"], [10.4, "保土ケ谷"], [14.8, "横浜駅前"], [20.1, "生麦"]],
      land: [[0, "hill"], [3, "town"], [6.6, "hill"], [9.8, "town"], [12.6, "city"], [16.6, "town"]], note: "復路でいちばん長い。権太坂を下り、横浜駅前からは平らな道が12km続く。" },
    { n: 10, d: 23.0, from: "鶴見", to: "大手町", rec: 4051, kind: "フィニッシュへ", tag: 3,
      prof: [[0, 4], [2.7, 4], [3.5, 11], [4.1, 4], [11, 5], [13, 9], [15, 5], [23, 4]],
      marks: [[3.5, "六郷橋"], [5.2, "蒲田"], [13.5, "品川"], [21.6, "日本橋"]],
      land: [[0, "town"], [2.6, "bridge"], [4, "town"], [13, "city"]], note: "3.5kmの六郷橋のほかは平ら。日本橋を渡ると残り1.4km。" },
  ];
  let acc = 0; LEGS.forEach(l => { l.start = acc; acc += l.d; l.end = acc; acc = Math.round(acc * 10) / 10; });
  LEGS.forEach(l => { l.start = Math.round(l.start * 10) / 10; l.end = Math.round(l.end * 10) / 10; });
  LEGS.forEach((l, i) => { l.kf = [1.0342, 1.0263, 1.0216, 1.0403, 1.0847, 1.0421, 1.0294, 1.0559, 1.0509, 1.0457][i]; l.dir = i < 5 ? 1 : -1; });
  const TOTAL = 217.1, HALF = 107.5;
  const CATS = { 1: "主要区間", 2: "山", 3: "つなぎ" };
  /* ほかの大会のコース。距離と区間記録は、対応する実在の大会の公表値（2026 年の大会まで）に合わせた。高低はおおよその形 */
  const mkLegs = (rows, kfs) => { let acc2 = 0; return rows.map((q, i) => { const [from, to, d, rec, kind, tag, prof, marks, land, note] = q; const l = { n: i + 1, d, from, to, rec, kind, tag, prof, marks, land, note, kf: kfs[i], dir: i % 2 ? -1 : 1, start: acc2 }; acc2 = Math.round((acc2 + d) * 10) / 10; l.end = acc2; return l; }); };
  const IZ = mkLegs([
    ["大社前", "出雲市役所", 8.0, 1350, "主導権を争う", 1, [[0, 18], [1.5, 10], [4, 8], [8, 12]], [[2, "松並木"], [5.6, "神門通り"]], [[0, "pine"], [2.4, "town"], [6.4, "city"]], "スタートから下るので、入りが速くなりやすい。"],
    ["出雲市役所", "斐川", 5.8, 927, "いちばん短い", 3, [[0, 12], [3, 8], [5.8, 7]], [[3, "斐伊川"]], [[0, "city"], [2.2, "bridge"], [3.6, "town"]], "6区間でいちばん短い。"],
    ["斐川", "平田", 8.5, 1376, "エースがそろう", 1, [[0, 7], [4, 5], [8.5, 6]], [[4, "築地松の里"]], [[0, "town"], [2, "pine"], [6.4, "town"]], "平野をまっすぐ走る。風の強い年は、1人で走ると苦しい。"],
    ["平田", "鳶巣", 6.2, 1030, "流れをつなぐ", 3, [[0, 6], [3, 8], [6.2, 12]], [[3, "平田の町並み"]], [[0, "town"], [3.8, "pine"]], "短くて平ら。"],
    ["鳶巣", "浜山", 6.4, 1055, "細かい起伏", 3, [[0, 12], [1.6, 26], [2.6, 14], [4, 30], [5.2, 16], [6.4, 20]], [[1.6, "一つ目の丘"], [4, "二つ目の丘"]], [[0, "hill"], [5, "pine"]], "小さな丘を2つ越える。"],
    ["浜山", "ドーム前", 10.2, 1697, "逆転のアンカー", 1, [[0, 20], [2.4, 10], [6, 8], [10.2, 9]], [[3, "浜街道"], [8, "ドーム手前"]], [[0, "pine"], [2, "sea"], [5, "town"], [8.6, "city"]], "6区間でいちばん長い。40秒差からの逆転もある。"],
  ], [1.0819, 1.063, 1.039, 1.0908, 1.0687, 1.0621]);
  const IS = mkLegs([
    ["熱田", "名古屋港", 9.5, 1618, "団子の 1 区", 1, [[0, 6], [5, 2], [9.5, 2]], [[4, "堀川"]], [[0, "city"], [6, "town"]], "集団で進むことが多く、残り1kmのスパートで差がつく。"],
    ["名古屋港", "長島", 11.1, 1851, "スピードの 2 区", 1, [[0, 2], [6, 1], [7.4, 9], [8.6, 1], [11.1, 1]], [[7.4, "木曽川の橋"]], [[0, "town"], [6.4, "bridge"], [8.8, "town"]], "7.4kmの橋の上は風が強い。"],
    ["長島", "桑名", 11.9, 1965, "川を越えて", 1, [[0, 1], [3, 8], [5, 1], [8, 9], [11.9, 4]], [[3, "一つ目の大橋"], [8, "二つ目の大橋"]], [[0, "bridge"], [6, "town"], [7.4, "bridge"], [9, "town"]], "大きな橋を2つ渡る。風の強い日は集団で走るほうが楽。"],
    ["桑名", "四日市", 11.8, 1983, "踏ん張りどころ", 3, [[0, 4], [6, 12], [11.8, 5]], [[6, "宿場の町"]], [[0, "town"], [9, "city"]], "6kmの宿場町までゆるく上り、あとは下る。"],
    ["四日市", "鈴鹿", 12.4, 2071, "中盤の要", 3, [[0, 5], [4, 14], [8, 30], [12.4, 22]], [[8, "鈴鹿の台地"]], [[0, "city"], [2.6, "town"], [7, "hill"]], "8kmの台地までゆるい上りが続く。"],
    ["鈴鹿", "津", 12.8, 2201, "つなぐ 6 区", 3, [[0, 22], [5, 12], [12.8, 4]], [[6, "松林"]], [[0, "hill"], [4, "pine"], [8, "sea"], [11, "town"]], "鈴鹿から海に向かって下る。"],
    ["津", "松阪", 17.6, 2971, "エースの 7 区", 1, [[0, 4], [8, 6], [12, 14], [17.6, 8]], [[6, "伊勢街道"], [12, "松阪の坂"]], [[0, "city"], [3, "town"], [9, "pine"], [14, "town"]], "17.6km。12kmの手前に坂がある。"],
    ["松阪", "伊勢", 19.7, 3332, "最長のアンカー", 1, [[0, 8], [6, 5], [12, 6], [17, 18], [18.4, 10], [19.7, 14]], [[7, "櫛田川"], [14, "宮川"], [17, "最後の坂"]], [[0, "town"], [6.4, "bridge"], [7.8, "town"], [13.4, "bridge"], [14.8, "pine"]], "19.7km。17kmの坂を越えると残り2.7km。"],
  ], [1.0829, 1.0569, 1.0414, 1.0486, 1.0343, 1.0771, 1.049, 1.0507]);
  const solo = (id, title, d, rec, kf, land, prof) => ({ id, name: title, short: title, ind: true, legs: [{ n: 1, d, from: "スタート", to: "フィニッシュ", title, rec, kind: "個人の競走", tag: 1, prof: prof || [[0, 5], [d, 5]], marks: [], land, note: d < 6 ? "トラックを12周半。" : d < 12 ? "トラックを25周。残り1000mで決まることが多い。" : "公道の周回コース。11km付近に上りがある。", kf, dir: 1, start: 0, end: d }], days: [1], kuri: {}, day: ["当日"] });
  [...IZ, ...IS].forEach(l => { l.kf *= 1.007; });
  const COURSES = {
    hakone: { id: "hakone", name: "東海道往復大学駅伝", short: "本大会", legs: LEGS, days: [5, 10], day: ["往路", "復路"], date: ["1/2", "1/3"], kuri: { 1: 600, 2: 600, 3: 900, 4: 900, 6: 1200, 7: 1200, 8: 1200, 9: 1200 }, swap: [4, 6], seed: 10, start: 8, season: "winter", temp: [5, 3.6] },
    izumo: { id: "izumo", name: "神在月駅伝", short: "神在月駅伝", legs: IZ, days: [6], day: ["当日"], date: ["10/12"], kuri: {}, swap: [2, 2], seed: 0, start: 9.2, season: "autumn", temp: [20, 3.5] },
    ise: { id: "ise", name: "伊勢路大学駅伝", short: "伊勢路駅伝", legs: IS, days: [8], day: ["当日"], date: ["11/1"], kuri: { 1: 600, 2: 600, 3: 600, 4: 600, 5: 600, 6: 600, 7: 600 }, swap: [3, 3], seed: 8, start: 8.1, season: "autumn", temp: [13, 3] },
    t5: { ...solo("t5", "5000 m", 5, 800, 1.0913, [[0, "stadium"]]), start: 17, season: "spring", temp: [17, 3] },
    t10: { ...solo("t10", "10000 m", 10, 1650, 1.0429, [[0, "stadium"]]), start: 18, season: "spring", temp: [17, 3] },
    half: { ...solo("half", "ハーフマラソン", 21.1, 3660, 1.0565, [[0, "city"], [6, "town"], [11, "hill"], [15, "town"], [19, "city"]], [[0, 10], [7, 14], [12, 34], [16, 14], [21.1, 10]]), start: 9, season: "spring", temp: [13, 3] },
  };
  const elev = (leg, km) => { const p = leg.prof; for (let i = 1; i < p.length; i++) if (km <= p[i][0]) { const a = p[i - 1], b = p[i]; return a[1] + (b[1] - a[1]) * (km - a[0]) / (b[0] - a[0]); } return p[p.length - 1][1]; };
  const grade = (leg, km) => { const a = Math.max(0, km - .25), b = Math.min(leg.d, km + .25); return (elev(leg, b) - elev(leg, a)) / ((b - a) * 1000); };
  const landAt = (leg, km) => { let t = leg.land[0][1]; for (const l of leg.land) if (km >= l[0]) t = l[1]; return t; };
  /* 声をかけられる地点。長い区間は 5・10・15 km と残り 3 km・1 km、短い区間は 3 km ごとと残り 1 km */
  const callPoints = leg => { const r1 = v => Math.round(v * 10) / 10, d = leg.d; if (d > 13) return [5, 10, 15].filter(c => c < d - 3.4).concat(r1(d - 3), r1(d - 1)); const st = d < 6.6 ? 2 : 3, a = []; for (let c = st; c < d - 1.6; c += st) a.push(c); return a.concat(r1(d - 1)); };
  const WATER = [10, 15];

  /* ---------- 名前 ---------- */
  const SEI = "佐藤 鈴木 高橋 田中 伊藤 渡辺 山本 中村 小林 加藤 吉田 山田 佐々木 山口 松本 井上 木村 林 斎藤 清水 山崎 森 池田 橋本 阿部 石川 山下 中島 石井 小川 前田 岡田 長谷川 藤田 後藤 近藤 村上 遠藤 青木 坂本 斉藤 福田 太田 西村 藤井 金子 岡本 藤原 中野 三浦 原田 中川 松田 竹内 小野 田村 中山 和田 石田 森田 上田 原 内田 柴田 酒井 宮崎 横山 高木 安藤 宮本 大野 小島 谷口 今井 工藤 高田 増田 丸山 杉山 村田 大塚 新井 小山 平野 藤本 河野 上野 野口 武田 松井 千葉 菅原 岩崎 久保 木下 佐野 野村 松尾 菊地 市川 杉本 古川 大西 島田 水野 桜井 高野 吉川 山内 西田 飯田 菊池 西川 小松 北村 安田 五十嵐 川口 平田 関 中田 久保田 服部 東 岩田 土屋 川崎 福島 本田 辻 樋口 秋山 田口 永井 中西 吉村 川上 石原 大橋 松岡 馬場 浅野 荒木 大久保 野田 小沢 田辺 川村 星野 黒田 堀 尾崎 望月 永田 熊谷 内藤 松村 西山 大谷 平井 大島 岩本 片山 本間 早川 横田 岡崎 荒井 大石 鎌田 成田 宮田 小田 石橋 篠原 須藤 河合 萩原 高山 大沢 小西 南 栗原 伊東 松原 三宅 福井 大森 奥村 岡 内山 片岡 松永 桑原 関口 北川 奥田 富田 古賀 八木 吉野 中沢 上原 今村 白石 中尾 小泉 川島 青山 平山 牧野 岡村 寺田 河村 児玉 坂口 西 大山 多田 小野寺 宮下 竹田 足立 小笠原 坂井 村山 天野 杉浦 東海林 鬼頭 宇佐美 沓掛 諸星 勅使河原 曽我部 百瀬 両角 上條 丸茂 有賀 帯刀 湯川 米倉 鳥居 浦川 梅木 江頭 有馬 是枝 川畑".split(" ");
  const MEI = "大翔 翔太 拓海 大輝 翔 海斗 陸 蓮 颯太 優斗 駿 健太 悠斗 翼 大樹 拓也 直人 航平 隼人 亮太 涼太 雄大 匠 樹 陽斗 悠真 湊 蒼 颯 大和 一輝 和真 圭太 拳士朗 光 弘樹 俊 昇吾 伸之介 誠也 聖人 宗一郎 太一 貴之 達哉 智哉 直輝 直也 渚 紀之 創太 晃成 皓太 剛 修平 秀斗 将吾 祥平 慎太郎 伸也 晋平 純平 淳史 史也 風雅 芳樹 真也 正樹 雅人 勝利 康平 佑弥 勇人 祐輔 吉之助 龍之介 龍生 涼 玲央 駿介 凌 稜真 瑠衣 倫也 廉 巧真 尚輝 哲平 敦也 啓介 健 謙吾 元気 幸太郎 公平 滉平 克樹 一馬 歩 章悟 彰 藍 育也 壱成 周 宙 泰雅 泰地 毅 武 洸太 悠介 雄介 佳祐 理玖 力斗 琉星 隆太 諒 遼太郎 渉 渡 文哉 仁 陣 心".split(" ");
  const mkName = used => { for (let i = 0; i < 50; i++) { const n = pick(SEI) + " " + pick(MEI); if (!used || !used.has(n)) { used && used.add(n); return n; } } return pick(SEI) + " " + pick(MEI); };

  /* ---------- 選手 ----------
     spd: 10000 m の地力（秒）。ほかは 0〜100 で、50 がふつう */
  const STATS = {
    sta: ["持久力", "長い区間でも速さが落ちにくい"], up: ["上り", "坂を上るときに失速しにくい"], dn: ["下り", "下り坂で速い"], kick: ["スパート", "残り 3 km から「出し切る」「攻める」と速い。揺さぶるときにも効く"],
    guts: ["粘り", "苦しくなってからの失速が小さい"], pack: ["集団走", "前の選手が近いと速く、後ろで楽に走れる"], solo: ["単独走", "まわりに誰もいなくても速さを保てる"], hot: ["暑さ", "気温が 10 ℃ を超える日に速く、体力も減りにくい"], cld: ["寒さ", "気温が 5 ℃ を下回る日に速く、体力も減りにくい"],
    ment: ["平常心", "当日の調子が上がりやすい。揺さぶられても崩れない"], tough: ["丈夫さ", "故障しにくい"], rec: ["回復力", "疲れが早く抜ける"],
  };
  const SK = Object.keys(STATS);
  const GROW = { early: ["早熟", [0, 1.32, 1.1, .85, .68]], mid: ["ふつう", [0, 1.13, 1.05, .96, .86]], late: ["晩成", [0, .78, .96, 1.18, 1.26]] };
  const TRAITS = {
    yama: ["山上り向き", "上り坂で体力の減りが 1 割少ない"], kuda: ["下り向き", "下り坂で体力の減りが 1 割少ない"], eki: ["駅伝に強い", "駅伝の日は調子が上がりやすい"], big: ["本大会で緊張する", "本大会の日は調子が下がりやすい"], slow: ["尻上がり型", "最初の 5 km は遅いが、10 km を過ぎると速くなる"], front: ["先行型", "最初の 5 km が速い。追う展開は少し苦手"],
    ame: ["雨と雪に強い", "雨や雪の日に少し速くなる"], tetsu: ["故障しにくい", "故障の起こりやすさが半分"], mushi: ["練習しすぎる", "伸びが 1 割大きいが、疲れもたまりやすい"], mood: ["明るい", "毎月、チームの結束が上がる"], oi: ["追い上げ型", "前に見える相手がいると速くなる"], nige: ["先頭で強い", "先頭を走ると速くなる"], neba: ["粘り強い", "失速が 2 割小さい"], cool: ["駆け引きがうまい", "「揺さぶる」が 2 割決まりやすく、消耗も半分"],
  };
  let nid = 1;
  const s50 = sd => clamp(50 + gauss() * sd, 8, 95);
  const enrich = r => { for (const [k, sd] of [["kick", 16], ["pack", 14], ["solo", 14], ["hot", 16], ["cld", 16], ["ment", 16], ["tough", 15], ["rec", 14]]) if (r[k] == null) r[k] = s50(sd); if (r.mot == null) r.mot = 3; if (!r.grow) { const q = rnd(); r.grow = q < .25 ? "early" : q < .75 ? "mid" : "late"; } if (!r.tr) { r.tr = []; if (rnd() < .42) r.tr.push(pick(Object.keys(TRAITS))); if (r.up > 78 && rnd() < .5 && !r.tr.includes("yama")) r.tr.push("yama"); if (r.dn > 78 && rnd() < .5 && !r.tr.includes("kuda")) r.tr.push("kuda"); r.tr.length = Math.min(2, r.tr.length); } if (r.pb5 == null) r.pb5 = Math.round(r.pb * .4815 + gauss() * 4); if (r.pbh == null) r.pbh = r.gr > 1 ? Math.round(halfTime(r) + 20 + rnd() * 50) : 0; return r; };
  const mkRunner = (base, sp, gr, used, bias) => {
    const r = { id: nid++, name: mkName(used), gr, spd: Math.round((base + gauss() * sp) * 10) / 10,
      sta: clamp(50 + gauss() * 15, 12, 95), up: clamp(42 + gauss() * 19, 5, 97), dn: clamp(44 + gauss() * 18, 5, 97), guts: clamp(50 + gauss() * 17, 8, 96),
      pot: clamp(1 + gauss() * .28, .4, 1.8), fat: 20, inj: 0, form: 0, foc: "", hist: [] };
    if (bias) for (const k in bias) if (r[k] != null) r[k] = clamp(r[k] + bias[k], 5, 97);
    r.pb = Math.round(r.spd + 4 + rnd() * 10); enrich(r); if (bias) for (const k in bias) if (SK.includes(k) && !["sta", "up", "dn", "guts"].includes(k)) r[k] = clamp(r[k] + bias[k], 5, 97); return r;
  };
  const has = (r, t) => !!r.tr && r.tr.includes(t);

  /* ---------- 時間の見積もり ---------- */
  const K = 0.9507;                        // 本番の環境補正（tools/sim.js で合わせた）
  const gradeMul = (g, r) => g >= 0 ? 1 + Math.min(g, .09) * (5.0 - 3.0 * r.up / 100) : 1 + Math.max(g, -.075) * (0.6 + 1.5 * r.dn / 100);
  const flatPace = (r, d, kf) => (kf || 1) * r.spd * Math.pow(d / 10, 1.074 - .022 * r.sta / 100) / d * K;   // 秒/km
  const formMul = f => 1 - f * .0055;      // f: −2〜+2
  const estTime = (r, leg, wx, useForm) => {
    let t = 0; const fp = flatPace(r, leg.d, leg.kf) * (useForm ? formMul(r.form) : 1) * (1 + Math.max(0, r.fat - 30) * .0006);
    for (let k = .25; k < leg.d; k += .5) { const w = Math.min(.5, leg.d - k + .25); t += fp * gradeMul(grade(leg, k), r) * windMul(leg, k, wx) * w; }
    return t;
  };
  const halfTime = r => flatPace(r, 21.0975) / K * .982 * 21.0975;

  /* ---------- 天候 ---------- */
  const mkWeather = cid => {
    const C = COURSES[cid] || COURSES.hakone, w = C.season === "winter", kind = pick(w ? ["晴れ", "晴れ", "晴れ", "くもり", "くもり", "小雨", "雪"] : ["晴れ", "晴れ", "晴れ", "晴れ", "くもり", "くもり", "小雨"]), big = rnd() < .18 ? 1.9 : 1;
    return { kind, temp: Math.round(clamp((kind === "雪" ? 1 : C.temp[0] + (kind === "晴れ" ? .8 : kind === "小雨" ? -2 : 0)) + gauss() * (kind === "雪" ? 1.2 : C.temp[1]), w ? -2 : 6, 29)), wind: Math.round(clamp(gauss() * 2.7 * big, -9, 9)) }; // wind: ＋は西向きに走ると向かい風（m/s）
  };
  const windMul = (leg, km, wx) => {
    if (!wx) return 1;
    const l = landAt(leg, km), ex = l === "sea" || l === "seabridge" ? 1 : l === "summit" || l === "bridge" ? .8 : l === "stadium" ? 0 : .3;
    return 1 + leg.dir * wx.wind * .0028 * ex;
  };
  const tempNow = (wx, leg) => leg.rec === 4036 || leg.rec === 3407 || LEGS.includes(leg) ? wx.temp + (leg.n === 5 ? 1 : 0) + (leg.n % 5 === 1 ? 0 : (leg.n - 1) % 5 * 1.5) - (leg.n === 5 ? 5 : 0) - (leg.n === 6 ? 4 : 0) : wx.temp + (leg.n - 1) * .4;

  /* ---------- 大学（すべて架空） ---------- */
  const UNIV = [
    ["北辰大", "#17305c", "#ffffff", "#e2b33a", 1], ["湘洋大", "#0d7fa5", "#ffffff", "#f4f4f4", 2], ["帝都大", "#5b1f2e", "#f3e7d2", "#e9c65a", 3], ["明峰大", "#6a2c86", "#ffffff", "#f0d34a", 4],
    ["駒込学院大", "#e8e8ec", "#2b4fa0", "#7a4fc0", 5], ["城南大", "#c8202f", "#ffffff", "#1d2430", 6], ["霞ヶ浦大", "#2c8f86", "#ffffff", "#ffffff", 7], ["東都体育大", "#1c1c22", "#f2c400", "#f2c400", 8],
    ["相模野大", "#f07b1a", "#ffffff", "#1a2f6b", 9], ["葵大", "#1f6b3a", "#ffffff", "#e8e3c8", 10], ["赤城大", "#b8432a", "#ffe9c9", "#ffffff", 11], ["白鷺大", "#f4f6f8", "#2a9bd0", "#2a9bd0", 12],
    ["多摩丘大", "#7aa62b", "#ffffff", "#20340c", 13], ["国際青葉大", "#0f9d77", "#ffffff", "#ff8fa8", 14], ["陽光大", "#ffd23a", "#243046", "#d9372c", 15], ["桜川大", "#e89ab5", "#ffffff", "#6b1f3c", 16],
    ["関東文理大", "#3a4a63", "#ffffff", "#8fd0e8", 17], ["常磐野大", "#8a5a2b", "#ffffff", "#f3e2b8", 18], ["麗泉大", "#4aa3e0", "#ffffff", "#ffffff", 19], ["紅葉坂大", "#a3283f", "#ffd9a8", "#ffe28a", 20],
    ["武蔵台大", "#254f43", "#ffffff", "#c9e265", 21], ["鹿島灘大", "#0a4a7a", "#ffcf5a", "#ffcf5a", 22], ["大宮北大", "#d85a7f", "#ffffff", "#ffffff", 23], ["神田橋大", "#5a5f69", "#ffffff", "#ff7a3a", 24], ["日輪大", "#e2572b", "#ffffff", "#ffe9a0", 25],
  ];
  const levelBase = i => 1688 + Math.min(i, 10) * 4.4 + Math.max(0, i - 10) * 2.6;                        // 順に層が薄くなる
  /* 他校の監督の型。走らせ方（堅実・賭け）と、力を置く区間が違う */
  const STYLE = { safe: { name: "堅実", mode: [.65, .35, 0], pri: null }, bold: { name: "攻め", mode: [0, .5, .5], pri: null }, out: { name: "往路重視", mode: [.1, .65, .25], pri: [5, 2, 1, 3, 4, 6, 9, 7, 8, 10] }, back: { name: "復路重視", mode: [.3, .6, .1], pri: [5, 6, 9, 7, 2, 8, 10, 3, 4, 1] }, hill: { name: "山重視", mode: [.2, .6, .2], pri: [5, 6, 2, 9, 4, 1, 3, 7, 10, 8] }, even: { name: "バランス", mode: [.15, .7, .15], pri: null } };
  const styleOf = t => STYLE[t.style] ? t.style : ["even", "bold", "back", "out", "safe", "hill"][t.id % 6];
  const mkTeam = (u, i, used) => {
    const t = { id: i, name: u[0], c1: u[1], c2: u[2], sash: u[3], lv: levelBase(i) + gauss() * 5, roster: [] };
    for (let k = 0; k < 14; k++) { const gr = 1 + k % 4; t.roster.push(mkRunner(t.lv + (2.5 - gr) * 7 + k * 1.6 - 9, 13, gr, used)); }
    return t;
  };

  /* ---------- 区間配置 ---------- */
  const autoOrder = (roster, useForm, cid, style) => {
    const C = COURSES[cid || "hakone"], L = C.legs, pool = roster.filter(r => !r.inj), out = Array(L.length).fill(null), pri = C.id === "hakone" ? (STYLE[style] || STYLE.even).pri || [5, 2, 6, 1, 3, 4, 9, 7, 10, 8] : L.map(l => l.n).sort((a, b) => (L[b - 1].tag === 1) - (L[a - 1].tag === 1) || L[b - 1].d - L[a - 1].d);
    for (const n of pri) {
      const leg = L[n - 1]; let best = null, bs = 1e9;
      for (const r of pool) { let s = estTime(r, leg, null, useForm); if (C.id === "hakone" && (n === 5 || n === 6)) s -= .55 * flatPace(r, leg.d, leg.kf) * leg.d; if (n === 1) s -= (r.pack - 50) * .06; if (n === L.length) s -= (r.kick - 50) * .08; if (s < bs) { bs = s; best = r; } }
      if (best) { out[n - 1] = best.id; pool.splice(pool.indexOf(best), 1); }
    }
    return out;
  };
  const rollForm = (r, cid) => { const big = cid === "hakone", ek = !(COURSES[cid] || {}).ind; let m = -(Math.max(12, r.fat) - 22) * .024 + (r.ment - 55) * .009 + ((r.mot || 3) - 3) * .16; if (ek && has(r, "eki")) m += .5; if (big && has(r, "big")) m -= .55; r.form = clamp(Math.round(gauss() * (1.2 - .5 * r.ment / 100) + m), -2, 2); };
  const FORM = { "-2": "絶不調", "-1": "不調", 0: "普通", 1: "好調", 2: "絶好調" };

  /* ---------- レース ---------- */
  const PACE = {
    ease: { mul: 1.018, dr: .80, name: "抑える" }, even: { mul: 1, dr: 1, name: "設定どおり" }, push: { mul: .984, dr: 1.23, name: "攻める" }, all: { mul: .962, dr: 1.62, name: "出し切る" }, follow: { mul: 1, dr: 1, name: "後ろにつく" },
  };
  const DT = 2, legsOf = rc => COURSES[rc.cid].legs, baseOf = rc => rc.cid === "hakone" && rc.day === 2 ? HALF : 0;
  const mkRace = (teams, meId, wx1, wx2, diff, cid) => {
    const C = COURSES[cid || "hakone"], L = C.legs, N = Math.round(L[L.length - 1].end * 10) + 1;
    const T = teams.map(t => ({ id: t.id, name: t.name, c1: t.c1, c2: t.c2, sash: C.ind ? null : t.sash, order: t.order.slice(), rs: Object.fromEntries(t.roster.map(r => [r.id, r])), bond: t.bond == null ? 50 : t.bond, recon: t.recon || 0, e0: t.e0 || 0, style: styleOf(t), mode: t.mode || null, pol: t.pol || null, flow: 0,
      legT: [], legRank: [], off: 0, startT: 0, leg: 0, km: 0, run: null, done: false, dnfSash: [], pass: new Array(N).fill(null), out: null, me: t.id === meId, rname: t.rname, mate: t.mate }));
    return { cid: C.id, T, meId, wx: [wx1, wx2 || wx1], diff, t: 0, day: 1, legWin: Array(L.length).fill(null), events: [], breakKm: L[0].d * (.7 + rnd() * .17), day1Lead: 0, finished: false, kuri: [] };
  };
  const startRunner = (rc, tm, legI, t) => {
    const L = legsOf(rc), r = tm.rs[tm.order[legI]], leg = L[legI];
    tm.leg = legI; tm.km = 0; tm.startT = t;
    tm.run = { id: r.id, E: 100 - Math.max(0, r.fat - 25) * .25 + r.form * 1.5 + (tm.bond - 50) * .08 + (tm.e0 || 0), plan: "even", fp: flatPace(r, leg.d, leg.kf) * formMul(r.form) * (1 + Math.max(0, r.fat - 30) * .0006) * (1 + gauss() * .0035), shout: 0, pace: 180, trouble: 0, aiAgg: gauss(), hold: 0, surge: 0, dr: 1 };
    const s = tm.run, u = rnd(), q = STYLE[tm.style].mode; s.turn = leg.d * (.3 + rnd() * .26); s.res = null; s.mul = 1; s.mode = tm.mode || (u < q[0] ? "safe" : u < q[0] + q[1] ? "norm" : "bet");
    /* 区間記録に近づくほど、縮めるのは難しい */
    s.est = forecast(rc, tm, "even").t; const T0 = leg.rec * 1.024, T1 = leg.rec * 1.012, up = Math.max(0, r.pack + r.solo + r.guts + r.kick - 220) * .00011 * leg.rec, x = s.est - up; if (x < T0) { const e = (x > T1 ? T0 - (T0 - x) * .55 : T0 - (T0 - T1) * .55 - (T1 - x) * .06) + up; s.fp *= e / s.est; s.est = e; }
    if (tm.du) { s.fp *= 1 - .003 * tm.du; tm.du = 0; }
    const i = Math.round(leg.start * 10); tm.pass[i] = tm.pass[i] ?? t;
  };
  /* 会心の走りと失速の見込み。走らせ方・当日の調子・平常心・粘り・襷の流れ・年の方針で決まる */
  const MODE = { safe: { name: "堅実", g: .3, b: .28, ag: 0, ab: 0 }, norm: { name: "ふつう", g: 1, b: 1, ag: 0, ab: 0 }, bet: { name: "勝負", g: 1, b: 1, ag: .22, ab: .18 } };
  const odds = (tm, mode) => {
    const s = tm.run, r = tm.rs[s.id], M = MODE[mode || s.mode] || MODE.norm, P = tm.pol || {}, F = (tm.flow || 0) * (P.f || 1);
    return { good: clamp((.12 + r.form * .035 + (r.ment - 55) * .001 + F * .032 + (P.g || 0) + (s.dg || 0)) * M.g + M.ag * (1 + (r.ment - 55) * .006), .01, .75), bad: clamp((.11 - r.form * .035 - ((r.guts + r.ment) / 2 - 55) * .0012 - F * .028 + (P.b || 0) + (s.db || 0)) * M.b + M.ab * (1 - (r.guts - 55) * .006), .01, .7) };
  };
  /* 会心・失速が表に出る。返り値は "good" | "bad" | "" */
  const turnOut = (rc, tm) => { const s = tm.run, r = tm.rs[s.id], leg = legsOf(rc)[tm.leg], o = odds(tm), u = rnd(), hill = leg.tag === 2 ? 1.5 : 1; s.res = u < o.good ? "good" : u > 1 - o.bad ? "bad" : ""; if (s.res === "good") s.mul = 1 - (.017 + rnd() * .013 + (rnd() < .1 ? .014 : 0)) * hill * (s.est < leg.rec * 1.018 ? .72 : 1); if (s.res === "bad") s.mul = 1 + .02 + rnd() * .024 + (rnd() < .1 ? .03 : 0); return s.res; };
  /* 会心のとき：go そのまま / more さらに攻める。失速のとき：calm 立て直す / fight 粘らせる */
  const moreOdds = r => clamp(.52 + (r.ment + r.kick - 110) * .003, .15, .85), fightOdds = r => clamp(.38 + (r.guts - 50) * .006, .1, .85);
  const react = (rc, tm, k) => { const s = tm.run, r = tm.rs[s.id]; if (k === "more") { if (rnd() < moreOdds(r)) { s.mul -= .013; return true; } s.mul = Math.min(1, s.mul + .016); s.E -= 4; return false; } if (k === "calm") { s.hold += 16; s.mul = 1 + (s.mul - 1) * .35; return true; } if (k === "fight") { if (rnd() < fightOdds(r)) { s.mul = 1.001; return true; } s.E -= 6; return false; } return true; };
  const startDay = (rc, day) => {
    rc.day = day; rc.t = 0;
    if (day === 1) rc.T.forEach(tm => startRunner(rc, tm, 0, 0));
    else {
      const o = rc.T.slice().sort((a, b) => a.out - b.out), top = o[0].out, i = HALF * 10; rc.day1Lead = top;
      rc.T.forEach(tm => { const gap = tm.out - top, st = Math.min(gap, 600); tm.off = gap - st; tm.done = false; tm.fin = null; tm.pass[i] = null; startRunner(rc, tm, 5, st); tm.pass[i] = st; });
    }
  };
  const posOf = (tm, rc) => COURSES[(rc || tm.rc || { cid: "hakone" }).cid].legs[tm.leg].start + tm.km;
  const passAt = (tm, p) => { const i = Math.floor(p * 10 + 1e-6), a = tm.pass[i], b = tm.pass[i + 1]; if (a == null) return null; if (b == null) return a + (p * 10 - i) * .1 * (tm.run ? tm.run.pace : 180); return a + (b - a) * (p * 10 - i); };
  /* 総合順位と、先頭との差（秒）。復路は往路の時間差を含める */
  const standings = rc => {
    const base = baseOf(rc), P = x => posOf(x, rc);
    const lead = rc.T.reduce((a, b) => (P(b) > P(a) || (P(b) === P(a) && passAt(b, P(b)) + b.off < passAt(a, P(a)) + a.off)) ? b : a);
    const rows = rc.T.map(tm => { const p = Math.max(base, P(tm)); const tNow = tm.fin != null && tm.done ? tm.fin : Math.max(rc.t, tm.startT); const lp = passAt(lead, Math.min(p, P(lead))); return { tm, pos: p, road: tNow - lp, gap: tNow + tm.off - (lp + lead.off) }; });
    rows.sort((a, b) => a.gap - b.gap); const g0 = rows[0].gap; rows.forEach((r, i) => { r.rank = i + 1; r.gap -= g0; });
    return rows;
  };
  const finishLeg = (rc, tm, tEnd) => {
    const C = COURSES[rc.cid], L = C.legs, legI = tm.leg, leg = L[legI], lt = tEnd - tm.startT;
    tm.legT[legI] = lt; tm.pass[Math.round(leg.end * 10)] = tEnd;
    const r = tm.rs[tm.order[legI]], w = rc.legWin[legI];
    if (!w || lt < w.t) rc.legWin[legI] = { t: lt, name: r.name, team: tm.name, teamId: tm.id, rid: r.id };
    if (legI === L.length - 1) { tm.total = rc.day1Lead + tEnd + tm.off; tm.done = true; tm.fin = tEnd; tm.km = leg.d; return; }
    if (C.days.length > 1 && legI === C.days[0] - 1) { pass2(tm, lt); tm.flow *= .4; tm.out = tEnd + tm.off; tm.done = true; tm.fin = tEnd; tm.km = leg.d; duel(rc, legI); return; }
    pass2(tm, lt); startRunner(rc, tm, legI + 1, tEnd); duel(rc, legI);
  };
  /* 直接対決：同じ区間で競い、勝った側の流れがよくなり、負けた側は悪くなる。番狂わせほど大きく動く
     d: {leg, a, b, p: a の勝つ見込み, k: 1 なら a が負けたときの痛手は小さい, w: 結果} */
  const duelGain = p => .4 + 1.2 * (1 - p), duelLoss = (p, k) => k ? .25 + .35 * p : .4 + 1.2 * p;
  const swing = (tm, w) => { const off = tm.done || !tm.run; tm.flow = clamp((tm.flow || 0) + w * (off ? .6 : 1.2), -2, 2); if (off) tm.du = (tm.du || 0) + w; else tm.run.fp *= 1 - .003 * w; };
  const duel = (rc, i) => (rc.duels || []).forEach(d => { if (d.w != null || d.leg !== i) return; const a = rc.T.find(t => t.id === d.a), b = rc.T.find(t => t.id === d.b); if (!a || !b || a.legT[i] == null || b.legT[i] == null) return; d.w = a.legT[i] <= b.legT[i] ? 1 : 0; const g = d.w ? duelGain(d.p) : -duelLoss(d.p, d.k); swing(a, g); swing(b, -g); });
  /* 流れ：前の走者の出来が次の走者に伝わる（−2〜＋2） */
  const pass2 = (tm, lt) => { const s = tm.run; if (s.mode === "safe") tm.flow = Math.max(0, tm.flow || 0); tm.flow = clamp((tm.flow || 0) * .5 + (s.res === "good" ? .8 : s.res === "bad" ? -.8 : 0) + (s.est ? clamp((s.est - lt) / 50, -1, 1) * .6 : 0), -2, 2); };
  /* いまの速さ（秒/km）と、1 km あたりの体力の減り。レースの計算と見込みの両方で使う
     c: {ahead: 前との距離 m, aheadPace, behind: 後ろとの距離 m, lead, shout, pack: 1 区の集団の速さ} */
  const motion = (rc, leg, s, r, wx, km, plan, c, recon) => {
    const g = grade(leg, km), left = leg.d - km, P = PACE[plan]; let pm = P.mul, dm = P.dr; const base = s.fp * gradeMul(g, r) * windMul(leg, km, wx);
    if ((plan === "all" || plan === "push") && left <= 3.2) pm *= 1 - (r.kick - 55) * (left < 1.25 ? .0011 : .0005) * (plan === "all" ? 1 : .6);
    if (c.shout > 0) { pm *= .988 - .006 * r.guts / 100; dm *= 1.12; } if (s.surge > 0) { pm *= .972; dm *= 1.12; }
    if (has(r, "slow")) pm *= km < 5 ? 1.005 : km > 10 ? .995 : 1; if (has(r, "front")) pm *= km < 5 ? .994 : c.ahead < 60 ? 1.0015 : 1;
    let pace = base * pm;
    if (plan === "follow" && c.ahead < 60) { const want = clamp(c.aheadPace * (c.ahead > 6 ? .988 : 1), base * .966, base * 1.03); pace = want; dm = Math.pow(base / want, 14) * (c.ahead < 14 ? .86 - (r.pack - 50) * .002 : 1); }
    if (c.ahead < 40) pace *= 1 - (r.pack - 55) * .00022;
    if (c.ahead < 9) dm *= .9 - (r.pack - 50) * .003; else if (c.ahead > 110 && c.behind > 40) { pace *= 1 - (r.solo - 55) * .00019; if (c.lead && has(r, "nige")) pace *= .995; }
    if (c.ahead < 110 && plan !== "follow") pace *= .9975 - .003 * r.guts / 100 - (has(r, "oi") ? .0035 : 0);
    if (wx && (wx.kind === "小雨" || wx.kind === "雪")) pace *= has(r, "ame") ? .996 : 1.0015;
    /* 1 区の牽制：仕掛けるまでは集団のまま進む */
    if (c.pack && plan !== "push" && plan !== "all") { const pk = c.pack * gradeMul(g, r); if (pace < pk) { pace = pk; dm *= .9 - (r.pack - 50) * .001; } else if (pace < pk * 1.03 && s.E > 45) { pace = pk; dm *= 1.13 - (r.pack - 50) * .001; } }
    const temp = wx ? tempNow(wx, leg) : 8, heat = Math.min(.2, Math.max(0, temp - 9) * .013) * (1.6 - 1.2 * r.hot / 100), cold = Math.max(0, 3 - temp) * .012 * (1.6 - 1.2 * r.cld / 100);
    pace *= 1 - (r.hot - 50) * .000045 * clamp(temp - 9, 0, 9) - (r.cld - 50) * .000045 * clamp(5 - temp, 0, 7);
    let hill = (g > .02 ? (60 - r.up) * .0022 : 0) + (g < -.02 ? (55 - r.dn) * .0022 : 0); if (g > .02 && has(r, "yama")) dm *= .9; if (g < -.02 && has(r, "kuda")) dm *= .9; if (recon === leg.n) dm *= .975;
    const len = Math.max(leg.d, 7.5), drain = (rc.cid === "hakone" ? 95 : 85) / len * dm * (1.09 - .18 * r.sta / 100) * (1 + heat + cold + hill);
    return { pace, drain, heat };
  };
  const fade = (E, r) => E < 25 ? 1 + (.16 - .075 * r.guts / 100) * (has(r, "neba") ? .8 : 1) * Math.pow(1 - Math.max(0, E) / 25, 1.3) + Math.max(0, -E) * .001 : 1;
  /* 見込み：いまの指示を区間の終わりまで続けた場合 */
  const forecast = (rc, tm, plan, o = {}) => {
    const leg = legsOf(rc)[tm.leg], s = { ...tm.run, surge: o.shake ? 1 : tm.run.surge }, r = tm.rs[s.id], wx = rc.wx[rc.day - 1], c0 = o.ctx || { ahead: 999, behind: 999 }; let k = tm.km, e = s.E - (o.shake ? shakeCost(r) : 0), t = Math.max(0, rc.t - tm.startT), dry = null, sh = o.shout ? 3 : s.shout;
    while (k < leg.d - 1e-9) { const w = Math.min(.1, leg.d - k), m = motion(rc, leg, s, r, wx, k, plan, { ...c0, ahead: plan === "follow" ? Math.min(8, c0.ahead) : 999, aheadPace: c0.aheadPace, behind: 20, shout: sh }, tm.recon); if ((o.mode || s.mode) === "safe") m.pace *= .993; e -= m.drain * w; if (e < 25 && dry == null) dry = k; t += m.pace * fade(e, r) * w; k += w; sh -= w; s.surge -= w; }
    return { t, e, left: leg.d - (dry == null ? leg.d : dry) };
  };
  const shakeOdds = (r, q) => clamp(.4 + (r.kick - q.ment) * .007 + (has(r, "cool") ? .2 : 0), .08, .9);
  const shakeCost = r => has(r, "cool") ? 1.5 : 3;
  /* 揺さぶる：まわり 15 m の相手の体力を削る。平常心の低い相手はついてこられず離れる。返り値は離れた相手の数 */
  const shake = (rc, tm) => { const s = tm.run, r = tm.rs[s.id], p = posOf(tm, rc); s.E -= shakeCost(r); s.surge = 1; let n = 0; for (const o of rc.T) { if (o === tm || o.done || rc.t < o.startT) continue; if (Math.abs(posOf(o, rc) - p) * 1000 < 15) { const q = o.rs[o.run.id]; if (rnd() < shakeOdds(r, q)) { o.run.E -= 9 + rnd() * 6; o.run.hold += 4; n++; } else o.run.E -= 3; } } return n; };

  const stepRunner = (rc, tm, ctx) => {
    const leg = legsOf(rc)[tm.leg], s = tm.run, r = tm.rs[s.id], wx = rc.wx[rc.day - 1];
    if (rc.t < tm.startT) return;
    if (s.hold > 0) { s.hold -= DT; return; }
    const a = ctx.ahead.get(tm), b = ctx.behind.get(tm);
    /* 他校の作戦 */
    if (!tm.me || rc.auto) {
      const left = leg.d - tm.km, need = left * 90 / leg.d;
      s.plan = left < 1.2 && s.E > 4 ? "all" : left < Math.min(4, leg.d * .3) && s.E > need + 8 ? "push" : s.E > need + 9 + s.aiAgg * 3 && tm.km > leg.d * .22 ? "push" : s.E < need - 9 ? "ease" : "even";
      if (tm.km < 5 && s.aiAgg > 1.1) s.plan = "push"; if (s.plan === "even" && a && a.d < 12 && s.aiAgg < -.6) s.plan = "follow";
    }
    const m = motion(rc, leg, s, r, wx, tm.km, s.plan, { ahead: a ? a.d : 999, aheadPace: a ? a.tm.run.pace : 180, behind: b ? b.d : 999, lead: !a, shout: s.shout, pack: tm.leg === 0 && tm.km < rc.breakKm ? ctx.packPace : 0 }, tm.recon);
    let pace = m.pace; const km = DT / pace; s.E -= m.drain * km; pace *= fade(s.E, r) * (s.mul || 1) * (1 - (s.mode === "safe" ? Math.max(0, tm.flow || 0) : tm.flow || 0) * .0012) * (s.mode === "safe" ? .993 : 1); if (s.trouble) pace *= s.trouble;
    s.pace = s.pace * .8 + pace * .2; if (tm.km === 0) s.pace = pace;
    const k2 = tm.km + DT / pace;
    if (s.shout > 0) s.shout = Math.max(0, s.shout - (k2 - tm.km)); if (s.surge > 0) s.surge = Math.max(0, s.surge - (k2 - tm.km));
    for (const w of WATER) if (tm.km < w && k2 >= w) s.E += 2.5 + m.heat * 14;
    const p0 = leg.start + tm.km, p1 = leg.start + Math.min(k2, leg.d);
    for (let i = Math.floor(p0 * 10 + 1e-6) + 1; i <= Math.floor(p1 * 10 + 1e-6); i++) tm.pass[i] = rc.t + (i / 10 - p0) * pace;
    if (k2 >= leg.d) { finishLeg(rc, tm, rc.t + (leg.d - tm.km) * pace); return "end"; }
    tm.km = k2;
    if (s.res === null && k2 >= s.turn) { const o = turnOut(rc, tm); if (o && tm.me && !rc.auto) return o; if (o === "bad") react(rc, tm, s.mode === "bet" ? "fight" : "calm"); else if (o === "good" && s.mode === "bet" && moreOdds(r) > .5) react(rc, tm, "more"); }
  };
  const step = rc => {
    const L = legsOf(rc), act = rc.T.filter(x => !x.done && rc.t >= x.startT).map(tm => ({ tm, p: posOf(tm, rc) })).sort((a, b) => b.p - a.p), ahead = new Map(), behind = new Map();
    for (let i = 1; i < act.length; i++) { const d = (act[i - 1].p - act[i].p) * 1000; ahead.set(act[i].tm, { d, tm: act[i - 1].tm }); behind.set(act[i - 1].tm, { d, tm: act[i].tm }); }
    let packPace = 172; if (rc.day === 1 && rc.T.some(x => x.leg === 0 && !x.done)) { const f = rc.T.filter(x => x.leg === 0).map(x => x.run.fp).sort((a, b) => a - b); packPace = f[Math.min(7, f.length - 1)] * 1.004; }
    let ended = null; rc.nb = { ahead, behind };
    for (const { tm } of act) { const e = stepRunner(rc, tm, { ahead, behind, packPace }); if (e && tm.me) ended = e === "end" ? "me" : e; }
    rc.t += DT;
    /* 繰り上げスタート */
    const KU = COURSES[rc.cid].kuri;
    for (const tm of rc.T) {
      if (tm.done) continue; const n = tm.leg + 1, lim = KU[n]; if (!lim) continue;
      const relay = L[tm.leg].end, ri = Math.round(relay * 10); let first = null; for (const o of rc.T) { const x = o.pass[ri]; if (x != null && (first == null || x < first)) first = x; }
      if (first != null && rc.t >= first + lim && rc.t >= tm.startT) {
        const leg = L[tm.leg], s = tm.run, arr = rc.t + (leg.d - tm.km) * s.pace; const t0 = first + lim, lateness = arr - t0;
        tm.legT[tm.leg] = arr - tm.startT; tm.off += lateness; tm.dnfSash.push(n);
        for (let i = Math.floor(posOf(tm, rc) * 10) + 1; i <= ri; i++) tm.pass[i] = t0 - (relay - i / 10) * s.pace * .02;
        rc.kuri.push({ team: tm.name, me: tm.me, n }); startRunner(rc, tm, tm.leg + 1, t0); duel(rc, n - 1); if (tm.me) ended = "kuri";
      }
    }
    if (rc.T.every(x => x.done)) { if (rc.day === COURSES[rc.cid].days.length) rc.finished = true; return ended || "allDone"; }
    return ended;
  };
  const rankLeg = (rc, legI) => { const o = rc.T.filter(t => t.legT[legI] != null).sort((a, b) => a.legT[legI] - b.legT[legI]); o.forEach((t, i) => { t.legRank[legI] = i + 1; }); return o; };
  const runToEnd = rc => { let g = 0; while (!rc.T.every(x => x.done) && g++ < 40000) step(rc); };

  /* ---------- 表示用 ---------- */
  const fmt = (s, sec) => { s = Math.round(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60, p = v => String(v).padStart(2, "0"); return h ? `${h}:${p(m)}:${p(x)}` : `${m}:${p(x)}`; };
  const gapFmt = s => { s = Math.round(Math.abs(s)); return s < 60 ? `${s}\u00a0秒` : `${Math.floor(s / 60)}\u00a0分\u00a0${String(s % 60).padStart(2, "0")}\u00a0秒`; };

  return { R, rnd, gauss, pick, clamp, LEGS, COURSES, legsOf, TOTAL, HALF, CATS, elev, grade, landAt, callPoints, WATER, mkName, mkRunner, enrich, has, STATS, SK, GROW, TRAITS, estTime, halfTime, flatPace, mkWeather, tempNow, UNIV, mkTeam, levelBase, autoOrder, STYLE, styleOf, MODE, odds, react, duelGain, duelLoss, moreOdds, fightOdds, rollForm, FORM, PACE, mkRace, startDay, startRunner, posOf, passAt, standings, step, rankLeg, runToEnd, forecast, shake, shakeCost, shakeOdds, fmt, gapFmt, getNid: () => nid, setNid: v => { nid = v; }, DT };
})();
if (typeof module !== "undefined") module.exports = Engine;
