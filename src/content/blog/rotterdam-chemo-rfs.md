---
title: "Rotterdam 乳がんデータの交絡とオーバーラップ重み付け"
description: "5年無再発生存率の差が、対象集団と重み付けでどう変わったかをまとめました。"
pubDate: "2026-09-05"
locale: "ja"
translationGroup: "rotterdam-chemo-rfs"
heroImage: "/biostatistics/rotterdam-chemo-rfs/presentation-plot-04.png"
badge: "Biostatistics"
tags: ["biostatistics", "survival-analysis", "causal-inference", "overlap-weighting", "r"]
---

[日本語](/ja/blog/rotterdam-chemo-rfs) · [中文](/zh/blog/rotterdam-chemo-rfs-zh) · [English](/blog/rotterdam-chemo-rfs-en)

**[2つの集団で比べる](https://fengmc2001.github.io/rotterdam-chemo-rfs/)** · **[発表スライド](https://fengmc2001.github.io/rotterdam-chemo-rfs/slides/)** · **[コード](https://github.com/Fengmc2001/rotterdam-chemo-rfs)**

2026年8月18日の発表をもとにした、個人の学習用解析です。公開用の文章整理と翻訳には AI を使用しました。査読は受けておらず、医療上の判断には使えません。

## 目的と結果

R の `survival::rotterdam` には、原発性乳がん患者2,982例の記録が入っています。化学療法を受けた580例と受けていない2,402例で、初回手術から再発または死亡までの期間（無再発生存、RFS）を比べました。

差はすべて「化学療法あり − なし」で、角括弧内は95%信頼区間です。

| 5年時点の指標 | 化学療法なし | 化学療法あり | 差 |
|---|---:|---:|---:|
| RFS、全体の未調整比較 | 57.5% [55.5, 59.5] | 53.7% [49.5, 57.7] | −3.8 ポイント [−8.4, +0.7] |
| RFS、リンパ節転移陽性・重み付け後 | 37.4% [32.4, 42.8] | 47.4% [42.4, 52.7] | +10.0 ポイント [+2.4, +17.7] |
| RMST、リンパ節転移陽性・重み付け後 | 3.00年 [2.80, 3.20] | 3.53年 [3.36, 3.70] | +194日 [+98, +289] |

RMST（制限平均生存時間）の +194 日は、最初の5年間に再発も死亡もなく過ごした期間の、平均の差です。余命が194日延びることや、患者ごとの治療効果を表す値ではありません。

![未調整の Kaplan–Meier 曲線](/biostatistics/rotterdam-chemo-rfs/presentation-plot-02.png)

全追跡期間のログランク検定では p = 0.4078 でした。有意差が出なかっただけなので、両群が同等だとは言えません。

## 差の向きが変わった理由

化学療法を受けた580例は、全員がリンパ節転移陽性でした。転移の有無は再発のしやすさにも関わるため、全体をそのまま比べると、治療の違いに患者背景の違いが混ざります。

転移陰性の1,436例には化学療法を受けた人がいないので、重み付けをしても比較相手は作れません。そこで、追加の解析は転移陽性の1,546例（なし966例、あり580例）に絞り、両群の背景が重なる部分に重みを置きました。

2つの解析は、調整の有無だけでなく対象の患者も違います。符号が変わった理由を、交絡を取り除いたことだけでは説明できません。

## 解析の手順

1. **RFS の計算。** 再発と死亡のうち早い方をイベントとしました。どちらもない場合は、課題の定義に従い、2つの追跡期間の長い方で打ち切ります。イベントは1,713例、打ち切りは1,269例です。
2. **未調整の比較。** Kaplan–Meier 法で生存率を推定し、5年時点の差の信頼区間は Greenwood の標準誤差から求めました。
3. **傾向スコア。** ロジスティック回帰に、年齢、リンパ節転移数、ER、PgR のスプライン項と、閉経状態、腫瘍径、組織学的グレードを入れました。手術年とホルモン療法は入れていません。この2つが交絡因子である可能性は残ります。
4. **オーバーラップ重み付け。** 傾向スコアを e とすると、化学療法ありの患者には 1 − e、なしの患者には e の重みを付けます。どちらの治療もあり得た患者ほど、重みが大きくなります。
5. **バランスの確認。** 重み付け後、標準化平均差の絶対値は最大でも約0.0126でした。有効サンプルサイズは、なし277.81、あり328.31です。
6. **調整生存曲線と RMST。** 患者単位のブートストラップを500回行い、毎回、傾向スコアと重みを推定し直しました。

![重み付け前後の共変量バランス](/biostatistics/rotterdam-chemo-rfs/presentation-plot-03.png)

![オーバーラップ重み付け後の生存曲線](/biostatistics/rotterdam-chemo-rfs/presentation-plot-04.png)

## 解析を再実行する

R で必要なパッケージを入れてから、リポジトリの直下で実行します。

```r
install.packages(c("survival", "ggplot2", "survminer", "WeightIt",
                  "cobalt", "adjustedCurves", "pammtools"))
```

```sh
Rscript analysis/run.R > results/run.log 2>&1
```

`analysis/survival.R` は発表で使ったスクリプトです。`run.R` はその計算式を変えずに、図、CSV、[実行環境](https://github.com/Fengmc2001/rotterdam-chemo-rfs/blob/main/results/sessionInfo.txt)を `results/` に書き出します。乱数シードは `20260717` です。パッケージのバージョンによって数値が少し変わることがあります。

作図には macOS の Hiragino Sans を指定しています。ほかの OS では日本語フォントを置き換えてください。

## 解釈の限界

- 無作為化されていない観察データなので、測定されていない交絡は調整できません。治療内容の違いや、打ち切りに関する仮定も結果に影響します。
- 起点は手術日ですが、化学療法をいつ始めたかは記録されていません。治療を始めるまで生存していた期間が、化学療法に有利に働いた可能性（不死時間バイアス）があります。
- 因果効果として読むには、一致性、交換可能性、正値性と、打ち切りに関する仮定が必要です。このデータだけでは確かめられません。
- ブートストラップ中に、傾向スコアの分離に関する警告が23件出ました。推定が不安定だった可能性があるため、[警告の全文](https://github.com/Fengmc2001/rotterdam-chemo-rfs/blob/main/results/bootstrap-warnings.txt)を残しています。
- 発表の付録で触れた Cox モデルの診断と ATE の逆確率重み付けは、`survival.R` に含まれていません。

## 参考文献

- R `survival` パッケージ：[Rotterdam データセットの説明](https://stat.ethz.ch/R-manual/R-devel/library/survival/html/rotterdam.html)
- Royston P, Altman DG. External validation of a Cox prognostic model: principles and methods. *BMC Med Res Methodol*. 2013;13:33. https://doi.org/10.1186/1471-2288-13-33
- Elkin EB et al. Adjuvant chemotherapy and survival in older women with hormone receptor-negative breast cancer. *J Clin Oncol*. 2006;24:2757–2764. https://doi.org/10.1200/JCO.2005.03.6053
- Du XL et al. Effectiveness of adjuvant chemotherapy for node-positive operable breast cancer in older women. *J Gerontol A*. 2005;60:1137–1144. https://doi.org/10.1093/gerona/60.9.1137
- Li F, Morgan KL, Zaslavsky AM. Balancing covariates via propensity score weighting. *JASA*. 2018;113:390–400. https://doi.org/10.1080/01621459.2016.1260466
- Li F, Thomas LE, Li F. Addressing extreme propensity scores via the overlap weights. *Am J Epidemiol*. 2019;188:250–257. https://doi.org/10.1093/aje/kwy201
- Denz R, Klaaßen-Mielke R, Timmesfeld N. A comparison of different methods to adjust survival curves for confounders. *Stat Med*. 2023;42:1461–1479. https://doi.org/10.1002/sim.9681
- Royston P, Parmar MKB. Restricted mean survival time: an alternative to the hazard ratio. *BMC Med Res Methodol*. 2013;13:152. https://doi.org/10.1186/1471-2288-13-152
- Hernán MA, Robins JM. [Causal Inference: What If](https://www.hsph.harvard.edu/miguel-hernan/causal-inference-book/).

学習用の資料です。授業の課題としてそのまま提出しないでください。コードと文章の権利は著者に、データセットと参考文献の権利はそれぞれの権利者にあります。
