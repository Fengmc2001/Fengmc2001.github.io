---
title: "重回帰分析における外れ値の処理と信頼区間のシミュレーション検証"
description: "多変量データに対する重回帰モデリングにおいて、回帰診断による外れ値の特定・除外効果の検証と、モンテカルロシミュレーションを用いた95%信頼区間の被覆率の確認。"
pubDate: "2025-09-27"
heroImage: "/multiple-linear-regression-analysis/after.png"
badge: "Biostatistics"
tags: ["biostatistics", "linear-regression", "outlier", "simulation", "r"]
---

## 1点でどのくらい変わるか

9歳時の体重と18歳時の身長を説明変数とし、18歳時の体重を目的変数にして回帰式を当てはめました。診断図で目を引いたのは、134番の観測です。ほかのデータを固定して、この1点を入れた場合と外した場合の係数を比べました。

**English.** The fitted coefficient for weight at age nine fell from 0.8723 to 0.6738 when I left out observation 134. This is a sensitivity check on the fit. In a separate simulation I measured how often a 95% interval covered a known slope.

[コードと実行手順 / Code and instructions](https://github.com/Fengmc2001/portfolio-projects/tree/main/multiple-linear-regression-analysis) · [演習レポートの公開版 / Report in Japanese](/multiple-linear-regression-analysis/multiple-linear-regression-report.pdf)

## 回帰モデリングと外れ値の診断

まず、R の `alr4` パッケージに含まれる `BGSgirls` データセットを用いて、初期の重回帰モデルを構築しました。

```r
library(alr4)
data(BGSgirls)
BGSg <- subset(x = BGSgirls, select = c(HT9, WT9, HT18, WT18))

# 初期の重回帰モデル
mreg2 <- lm(WT18 ~ WT9 + HT18, data = BGSg)
summary(mreg2)
```

初期モデルでは、残差の標準誤差（Residual Standard Error）が $6.032$、調整済み決定係数（Adjusted $R^2$）が $0.5153$ でした。ここで、回帰の前提条件（線形性、正規性、等分散性）を確認するために回帰診断プロットを出力します。

![外れ値削除前の回帰診断プロット](/multiple-linear-regression-analysis/before.png)

診断プロット（特に右下の「Residuals vs Leverage」プロット）から、データ番号 `"134"` の観測値が極端な外れ値であり、回帰直線の推定に大きな影響（高い Cook の距離）を与えていることが視覚的に確認できました。

## 134番を外して同じ回帰式を当てはめる

特定された外れ値 `"134"` をデータセットから除外し、再度モデルを適合させました。

```r
# 外れ値の削除
BGSg2 <- BGSg[rownames(BGSg) != "134", ]

# 修正後の重回帰モデル
mreg2_new <- lm(WT18 ~ WT9 + HT18, data = BGSg2)
summary(mreg2_new)
```

![外れ値削除後の回帰診断プロット](/multiple-linear-regression-analysis/after.png)

### 結果の比較

| 指標 | 全70件 | 134番を除く69件 |
| --- | ---: | ---: |
| 9歳時の体重の係数 | 0.8723 | 0.6738 |
| 18歳時の身長の係数 | 0.3538 | 0.4843 |
| 残差標準誤差 | 6.032 | 4.614 |
| 調整済み決定係数 | 0.5153 | 0.6110 |

体重の係数は下がり、身長の係数は上がりました。2つのモデルは当てはめたデータ自体が違うので、残差標準誤差の低下だけで未知のデータに対する予測がよくなったとは言えません。134番を除外してよいかどうかも、元の測定記録を調べる必要があります。

## 信頼区間のシミュレーション検証

統計学において「95% 信頼区間」とは、「同じ母集団から無作為抽出を繰り返し、そのたびに信頼区間を計算した場合、そのうちの 95% の区間が真のパラメータ（母数）を含む」という頻度論的な性質を指します。これを実感として理解するために、R を用いて $M=10,000$ 回のシミュレーションを行いました。

既知の真のパラメータ $\beta = (1, 2, -0.5)$ を設定し、ノイズを含む仮想データを $10,000$ セット生成して毎回回帰分析を行い、$\beta_2$ の 95% 信頼区間が真の値 $2$ を含むかどうかを判定するプログラムを実装しました。

```r
M <- 10000
n <- 100
beta <- c(1, 2, -0.5)
set.seed(44)

count_in <- 0   # 真の値を含む回数
count_out <- 0  # 真の値を含まない回数

for (m in 1:M) {
  x1 <- runif(n, -3, 3)
  x2 <- runif(n, -3, 3)
  error <- rnorm(n, 0, sqrt(5))
  y <- beta[1] + beta[2]*x1 + beta[3]*x2 + error
  
  reg <- lm(y ~ x1 + x2)
  ci.beta1 <- confint(reg)[2,] # beta[2] (x1) の信頼区間
  
  if (ci.beta1[1] > beta[2] | ci.beta1[2] < beta[2]) {
    count_out <- count_out + 1
  } else {
    count_in <- count_in + 1
  }
}

cat("真の値を含む回数:", count_in, "\n")
cat("真の値を含まない回数:", count_out, "\n")
cat("被覆率:", count_in / M, "\n")
```

### シミュレーション結果

```text
真の値を含む回数: 9513 
真の値を含まない回数: 487 
被覆率: 0.9513 
```

$10,000$ 回の繰り返しの結果、真のパラメータを含む区間の割合（被覆率: Coverage Probability）は $0.9513$ となり、理論上の確率 $0.95$ と極めてよく一致しました。これにより、信頼区間の数理的な定義を計算機実験を通して数値的に確認することができました。

## この2つの計算の関係

最初の計算では、手元の標本で1点を外したときに係数がどの程度変わるかを調べました。後半で毎回生成した標本には、この除外操作を加えていません。したがって 0.9513 という被覆率から、外れ値を選んで除いた後の信頼区間について結論を出すことはできません。

## ソースコードとデータ

本解析で使用した R コードは、以下の GitHub リポジトリにて公開している：

<div class="not-prose my-10">
  <a
    href="https://github.com/Fengmc2001/portfolio-projects/tree/main/multiple-linear-regression-analysis"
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
        <p class="m-0 mt-1 text-lg font-semibold text-slate-900">multiple-linear-regression-analysis</p>
        <p class="m-0 mt-2 text-sm leading-relaxed text-slate-600">
          重回帰分析における外れ値の診断と、信頼区間被覆率のモンテカルロシミュレーションの R コード。
        </p>
      </div>
    </div>
  </a>
</div>