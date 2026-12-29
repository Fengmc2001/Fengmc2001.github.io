---
title: "模擬ランダム化比較試験で、2回の測定をどう比べるか"
description: "10件の予備データで開始時点の違いを調べ、別の設計条件で必要数を計算しました。後半では開始時の86件と追跡時の200件を照合します。"
pubDate: "2025-10-22"
heroImage: "/biostatistics/ct-scatter.png"
badge: "Biostatistics"
tags: ["biostatistics", "clinical-trial", "rct", "t-test", "power-analysis", "sample-size", "r"]
---

本演習のデータ収集（患者カードの作成と記録）はグループ全員で共同実施した。CSV データの処理、R による統計解析、報告書の執筆はいずれも筆者が単独で行った。

[R コードと実行手順 / English notes](https://github.com/Fengmc2001/portfolio-projects/tree/main/simulated-rct-baseline-analysis)

**English.** In a ten-record pilot, the groups differed at baseline and the mean changes were 0 and 1. I used a separate planning scenario to calculate a sample size of 43 per group. For the larger exercise I matched 86 baseline records to 200 follow-up entries by group and ID. All observations are simulated.

## この演習で調べたこと

投与後の数値だけを見て、2群に差があると判断できるでしょうか。手元のカードを見直すと、開始時にすでに約14 mmHg の差がありました。そこで、投与後の値と、各人の投与前後の変化量を分けて比べました。ここで扱う数値はすべて演習用です。

## 実験の設計とデータ

### 患者カードとデータファイル

まずグループで多数の患者カードを作成した。各カードには架空の患者情報（年齢、性別、収縮期血圧 SBP、拡張期血圧 DBP）を記入した。このカードプールから 10 名分を抽出し、薬物投与群（Drug, $n = 5$）とプラセボ群（Placebo, $n = 5$）にランダムに割り付けた。

投与前のベースラインデータを `base0.csv`（id, age, sex, sbp_b, dbp_b）、投与 2 か月後の追跡データを `after0.csv`（id, group, sbp_a, dbp_a）に記録した。group 列の N（Drug 群）と P（Placebo 群）で処置群・対照群を区別している。

R でのデータ読込とマージは以下のように行った：

```r
base0 <- read.csv("base0.csv")
after0 <- read.csv("after0.csv")
yobi <- merge(base0, after0, by = "id")
yobi$group <- factor(yobi$group, labels = c("Drug", "Placebo"))
```

## 課題 1〜4：ベースラインバランスと相関構造

### 基本統計量（課題 1）

まず各群の連続変数について基本統計量（平均、標準偏差、中央値、最小値、最大値）を算出し、ヒストグラムで分布を確認した。また性別の度数分布も群別に集計した。

![ベースライン変数のヒストグラム](/biostatistics/ct-frequency.png)

| 変数 | Drug 群 平均 (SD) | Placebo 群 平均 (SD) |
|---|---|---|
| 年齢 | 45.6 (4.62) | 58.4 (6.77) |
| SBP 投与前 (sbp_b) | 151.6 (2.19) | 165.8 (4.76) |
| DBP 投与前 (dbp_b) | 96.0 (3.39) | 97.6 (8.73) |
| SBP 投与後 (sbp_a) | 151.6 (2.19) | 166.8 (12.15) |
| DBP 投与後 (dbp_a) | 96.0 (3.39) | 102.2 (7.19) |

年齢に約 13 歳、投与前 SBP に約 14 mmHg の差がある。$n = 5$ ずつではランダム割付だけでは不均衡を防ぎきれないことが確認できる。

### 相関構造の探索（課題 2）

連続変数（age, sbp_b, dbp_b, sbp_a, dbp_a）間の散布図行列を作成し、ピアソン相関係数を算出した。

![変数間の散布図行列](/biostatistics/ct-scatter.png)

| | age | sbp_b | dbp_b | sbp_a | dbp_a |
|---|---|---|---|---|---|
| age | 1.00 | 0.92 | 0.27 | 0.93 | 0.69 |
| sbp_b | | 1.00 | 0.31 | 0.91 | 0.65 |
| dbp_b | | | 1.00 | 0.46 | 0.58 |
| sbp_a | | | | 1.00 | 0.82 |

年齢と投与前 SBP に $r = 0.92$、年齢と投与後 SBP に $r = 0.93$ と非常に強い正の相関が認められた。投与前 SBP と投与後 SBP の相関も $r = 0.91$ と高く、ベースライン値の個人差が投与後の値にも大きく影響する構造が見える。このことは「投与後の血圧」単独での群間比較より、「投与前後の変化量」を評価する方がベースラインの個人差の影響を軽減できることを示唆している。

### 投与後 SBP の群間比較（課題 3）

投与 2 か月後の SBP を群別にプロットすると、Placebo 群の方が全体的に高い値を示した。しかし、これが治療効果の差なのか、それともベースラインからの差なのかは、この図だけでは判断できない。

### ベースラインバランスの総合評価（課題 4）

男性として記録されていたのは Drug 群で5件中1件、Placebo 群で5件中2件です。各群5件では、1件違うだけで割合は20ポイント変わります。ここでは人数と、開始時点の年齢・血圧の両方を記録しておきます。

## 課題 5〜6　投与後の値と変化量の比較

### 投与前と投与後それぞれでの群間比較（課題 5）

対応のない 2 群の t 検定（Welch の方法、等分散非仮定）を用いて、投与前と投与 2 か月後の SBP を群間比較した。

投与前 SBP：

```r
t.test(sbp_b ~ group, data = yobi, var.equal = FALSE)
```

![投与前SBPのボックスプロット](/biostatistics/ct-ttest-before.png)

- $t = -6.05$, $\text{df} \approx 5.6$, $p = 0.0012$
- 95% 信頼区間：$[-20.03, -8.37]$

投与 2 か月後 SBP：

```r
t.test(sbp_a ~ group, data = yobi, var.equal = FALSE)
```

![投与後SBPのボックスプロット](/biostatistics/ct-ttest-after.png)

- $t = -2.75$, $\text{df} \approx 4.3$, $p = 0.0478$
- 95% 信頼区間：$[-30.17, -0.23]$

投与前の時点で既に統計学的に有意な群間差が存在している。これはベースライン不均衡の直接的な証拠であり、投与後の単純比較だけでは治療効果を正しく評価できないことを示している。

### 前後変化量による評価（課題 6）

投与前後の SBP 変化量 $\text{diff} = \text{SBP}_\text{after} - \text{SBP}_\text{before}$ を各被験者について算出し、2 群間で t 検定を行った：

```r
yobi$diff <- yobi$sbp_a - yobi$sbp_b
t.test(diff ~ group, data = yobi, var.equal = FALSE)
```

- $t = -0.29$, $\text{df} = 4$, $p = 0.788$
- 95% 信頼区間：$[-10.66, 8.66]$

平均変化量は Drug 群で0、Placebo 群で +1 mmHg でした。差は −1 mmHg で、信頼区間は正負の両方にまたがっています。とくに Drug 群の5件では全員の前後の値が同じで、変化量の標本標準偏差は0でした。

## 課題 7　サンプルサイズ設計

次の計算は予備データの値とは切り離した設計例です。群間差を8、標準偏差を13と仮定したとき、どれだけの件数が必要かを調べました。

| パラメータ | 設定値 | 設定根拠 |
|---|---|---|
| 群間差 $\Delta$ | 8 mmHg | 検出したい差として仮定 |
| 標準偏差 $\sigma$ | 13 | 計算に用いた仮定値 |
| 有意水準 $\alpha$ | 両側 5% | 標準的設定 |
| 目標検出力 $1-\beta$ | 0.80 | 80% の確率で真の差を検出 |

```r
power.t.test(delta = 8, sd = 13, sig.level = 0.05,
             power = 0.80, type = "two.sample",
             alternative = "two.sided")
```

`power.t.test` の結果は1群あたり 42.434 件です。端数を切り上げると各群43件、合計86件になります。この計算から、予備データで差が小さかった理由までは分かりません。

## 課題 8〜10　86件の対応付けと集計

### 開始時の集団を決める

`base1.csv` には86件、`after1.csv` には200件あります。予備データと違って2群で同じ番号を使っているため、群と ID の組で照合しました。開始時の全86件に追跡値があり、追跡時にしかない114件は変化量の計算に含めていません。

```r
key <- c("group", "id")
stopifnot(!anyNA(base1[key]), !anyNA(after1[key]),
          !anyDuplicated(base1[key]), !anyDuplicated(after1[key]),
          nrow(dplyr::anti_join(base1, after1, by = key)) == 0)
post_only <- nrow(dplyr::anti_join(after1, base1, by = key))
main <- dplyr::left_join(base1, after1, by = key)
```

| 変数 | Drug 群 平均 (SD) | Placebo 群 平均 (SD) |
|---|---|---|
| 年齢 | 54.5 (7.96) | 54.0 (8.71) |
| SBP 投与前 | 160.7 | 159.3 |
| 性別（女性%）| 53.5% | 44.2% |

年齢と投与前 SBP の群平均は、予備データに比べて近い値でした。女性として記録されたのはそれぞれ23件と19件です。

### 主要評価項目の検定（課題 10）

SBP 変化量について Welch の t 検定を実施した：

- $t = -3.46$, $\text{df} = 83.79$, $p = 0.00086$
- 95% 信頼区間：$[-15.10, -4.07]$
- Drug 群の平均変化量：$-7.84$ mmHg（降圧）
- Placebo 群の平均変化量：$+1.74$ mmHg（微増）

この模擬データでの群間差は、Drug 群から Placebo 群を引いて −9.58 mmHg でした。設計に使った8 mmHg と集計結果の9.58 mmHg は別の値です。この演習から実際の薬の効果を推定することはできません。

## 振り返り

予備データと本演習のデータで違ったのは件数だけではありません。前者では番号だけで前後の測定を結べたのに対し、後者では同じ番号が別の群にも現れます。集計前に、キーの重複、対応のない件数、結合後の行数まで確認できるようにしました。

## ソースコードとデータ

本解析で使用した R コードおよび患者カードの模擬データ（CSV）は、以下の GitHub リポジトリにて公開している：

<div class="not-prose my-10">
  <a
    href="https://github.com/Fengmc2001/portfolio-projects/tree/main/simulated-rct-baseline-analysis"
    target="_blank"
    rel="noreferrer"
    class="group block rounded-xl border border-slate-200 bg-slate-50/80 p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white hover:shadow-md"
  >
    <div class="flex items-start gap-4">
      <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-800">
        <svg viewBox="0 0 24 24" aria-hidden="true" class="h-6 w-6 fill-current">
          <path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.53 2.87 8.38 6.84 9.74.5.1.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.38-3.37-1.38-.45-1.19-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.06 1.53 1.06.9 1.57 2.36 1.12 2.94.85.09-.67.35-1.12.63-1.38-2.22-.26-4.56-1.14-4.56-5.06 0-1.12.39-2.03 1.03-2.75-.1-.26-.45-1.31.1-2.72 0 0 .84-.28 2.75 1.05A9.3 9.3 0 0 1 12 6.98c.85 0 1.7.12 2.5.34 1.9-1.33 2.74-1.05 2.74-1.05.55 1.41.2 2.46.1 2.72.64.72 1.03 1.63 1.03 2.75 0 3.93-2.34 4.8-4.57 5.05.36.32.68.94.68 1.9 0 1.38-.01 2.49-.01 2.82 0 .27.18.59.69.49A10.08 10.08 0 0 0 22 12.26C22 6.58 17.52 2 12 2Z"></path>
        </svg>
      </div>
      <div>
        <p class="m-0 text-sm font-medium text-slate-500">GitHub</p>
        <p class="m-0 mt-1 text-lg font-semibold text-slate-900">simulated-rct-baseline-analysis</p>
        <p class="m-0 mt-2 text-sm leading-relaxed text-slate-600">
          模擬臨床試験におけるベースライン分析と検出力計算の R ソースコードとデータ。
        </p>
      </div>
    </div>
  </a>
</div>

[演習レポートの公開版 / Report in Japanese](/biostatistics/simulated-clinical-trial-report.pdf)
