# 駅伝監督 / Ekiden Manager

架空の大学の監督になり、選手を育てて 10 区間・217.1 km の往復駅伝に挑むブラウザゲーム。`index.html` 1 つで動く（スマホ・PC、オフライン可）。

![海沿いを走る選手たち](screenshot.png)

![中継所の襷渡し](screenshot-relay.png)

## 遊び方

1. **育てる（4〜12 月）**: 月ごとに練習の種類と強さを決める。伸びるほど疲れもたまり、疲れは故障と当日の不調につながる。
2. **予選会（10 月）**: シード権がなければ、ハーフマラソン 10 人の合計で 10 位以内に入る。
3. **並べる（12 月 29 日）**: 10 人を区間に置く。当日の朝は控えと 1 日 4 人・合計 6 人まで入れ替えられる。
4. **声をかける（1 月 2 日・3 日）**: 5・10・15 km と残り 3 km・残り 1 km で走り方を指示する。
5. **誘う（3 月）**: 評判に応じて新入生を迎え、次の年へ。

難しさは「現実的な要因を入れるかどうか」で 3 段階（やさしい・標準・現実的）。

## 実際のデータに合わせたところ

- 区間の距離・区間記録（2026 年 9 月時点）、繰り上げスタートの時間、復路の 10 分差の一斉スタート、当日変更の人数
- 優勝 10 時間 40 分前後・10 位 10 時間 55 分前後になるように計算を調整
- 標高は地形のおおよその形。大学・選手・大会はすべて架空で、実在の団体や人物とは関係ない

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
| `tools/` | タイム水準の確認（`node tools/sim.js 30 cal`）と自動で遊ばせる試験 |

`python3 build.py` で `index.html` にまとめる。画面の遊びの設定は sharp・ledger・ink・rule・gothic・solid・cozy・calm。

## English

A single-file browser game about coaching a fictional university team in a 10-leg, 217.1 km round-trip ekiden relay. Train runners month by month, assign legs, and call out pace orders from the team car. All universities, runners and the race itself are fictional.
