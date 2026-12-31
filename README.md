# 駅伝監督 / Ekiden Manager

架空の大学の監督になり、選手を育てて 10 区間・217.1 km の往復駅伝に挑むブラウザゲーム。`index.html` 1 つで動く（スマホ・PC、オフライン可）。

**遊ぶ / Play**: https://kami2news.github.io/ekiden-kantoku/

![海沿いを走る選手たち](screenshot.png)

![中継所の襷渡し](screenshot-relay.png)

![春の対校戦のトラック](screenshot-track.png)

## 遊び方

1. **決める（4 月）**: 今年の目標と主将を選ぶ。目標を果たすと部費が届く。
2. **育てる（4〜12 月）**: 16 種類の練習から、上旬・中旬・下旬の組み合わせを決める。面談でやる気を保ち、部費で 7 つの設備を整える。伸びるほど疲れもたまり、疲れは故障と当日の不調につながる。
3. **競う**: 5 月は 5000 m・10000 m・ハーフの対校戦、6 月は選考会、9 月は記録会、10 月は神在月駅伝（6 区間 45.1 km）と予選会、11 月は伊勢路大学駅伝（8 区間 106.8 km）。
4. **並べる（12 月 29 日）**: 10 人を区間に置く。当日の朝は控えと 1 日 4 人・合計 6 人まで入れ替えられる。
5. **走らせる（1 月 2 日・3 日）**: 襷が渡るたびに「堅実に」「いつもどおり」「賭けに出る」を選ぶ。会心の走りや失速が起きたら、確実にまとめるか攻めるかを決める。声をかけるのは勝負どころだけ（設定ですべての地点にもできる）。堅実に積み上げても、一発を狙っても優勝できる。
6. **誘う（3 月）**: 評判に応じて新入生を迎え、次の年へ。
7. **残す**: 区間記録・大会記録・卒業生の名鑑が年ごとに積み重なる。殿堂に入った卒業生はコーチに招ける。29 の「監督の目標」もある。優勝を重ねると、他校が打倒王者で強くなる。

選手の力は 10000 m の速さのほかに 12 種類（持久力・上り・下り・スパート・粘り・集団走・単独走・暑さ・寒さ・平常心・丈夫さ・回復力）。やる気、早熟・晩成などの成長型、14 種類の特性もある。

難しさは「現実的な要因を入れるかどうか」で 3 段階（やさしい・標準・現実的）。

## 実際のデータに合わせたところ

- 区間の距離・区間記録（2026 年の大会まで）、秋の 2 つの駅伝の区間の距離・区間記録、繰り上げスタートの時間、復路の 10 分差の一斉スタート、当日変更の人数
- 優勝 10 時間 40 分前後・10 位 10 時間 55 分前後になるように計算を調整
- 標高は地形のおおよその形。大学・選手・大会の名前はすべて架空で、実在の団体や人物とは関係ない

## 場面の絵

場面は three.js の 3D で描く。カメラは「自動・横・正面・後ろ・空撮」から選べる。画像や 3D のファイルは使わず、すべてプログラムで形を作っている。動きが重い端末では細かさを自動で下げ、それでも重いときは軽い絵に切り替える（設定でも選べる）。

## 作り

| 場所 | 中身 |
|---|---|
| `src/engine.js` | 選手・コース・天候・レースの計算（画面なしでも動く） |
| `src/body3d.js` | 選手と沿道の人の 3D の形と走る動き |
| `src/world3d.js` | 道・町・海・山・木・車の 3D |
| `src/scene3d.js` | カメラ・光・天気と、2D／3D の切り替え |
| `src/scene2d.js` | 軽い絵（canvas 2D。3D が動かない端末用） |
| `src/ui.js` / `src/style.css` | 進行と画面 |
| `vendor/` | ゲーム用デザイン標準 [KG1](https://github.com/kami2news/kg1-game-design) の部品と [three.js](https://threejs.org/)（MIT、`three.LICENSE.txt`） |
| `tools/` | タイム水準の確認（`node tools/sim.js 30 hakone`）、条件をそろえた比較（`node tools/ab.js 40`）、何百回も自動で遊ばせる検証（`tools/batch.py`・`tools/bot.js`・`tools/summary.py`） |

`python3 build.py` で `index.html` にまとめる。画面の遊びの設定は sharp・ledger・ink・rule・gothic・solid・cozy・calm。

## English

A single-file browser game about coaching a fictional university team in a 10-leg, 217.1 km round-trip ekiden relay. Combine 16 kinds of training, build facilities, race in spring track meets and two autumn relays, then assign legs and call out tactics from the team car. All universities, runners and the race itself are fictional.
