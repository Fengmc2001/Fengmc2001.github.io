---
title: "項目反応理論（IRT）に基づく動的e-Testingシステムの構築"
description: "同じ正解数でも推定値が異なるのはなぜか。項目反応理論の2PLモデルを使ったブラウザ上の実験と、固定順の英語テストを紹介する。"
pubDate: "2024-05-09"
heroImage: "/irt-etesting/1.jpg"
badge: "IRT / Web Sys"
tags: ["item-response-theory", "bayesian", "maximum-likelihood", "newtons-method", "ui-ux"]
---

[4問のデモを試す](https://fengmc2001.github.io/portfolio-projects/) · [Interactive demo](https://fengmc2001.github.io/portfolio-projects/?lang=en) · [English notes and source code](https://github.com/Fengmc2001/portfolio-projects/tree/main/irt-adaptive-testing-demo)

## 同じ2問正解でも推定値が違うのはなぜか

4問のうち、Aさんは前の2問、Bさんは後ろの2問に正解しました。どの問題も難しさは同じです。後半の問題の識別力を前半の2倍にすると、この例ではAさんの推定値は −0.20、Bさんは +0.20 になります。上のデモで「同じにする」を押すと、2本の曲線はぴったり重なります。

## 1. ブラウザ版で計算すること

授業で作ったのは、5問の英語テストです。出題順は固定し、解答のたびに能力値を更新します。4問のデモでは同じ計算を使い、識別力だけを変えたときの違いを見られるようにしました。

どちらも JavaScript で候補点を順に調べ、事後確率が最大の点を選びます。後半の C 言語の例は、連続値をニュートン法で求める別の計算です。

**English.** Both response patterns score two out of four. With double the discrimination on the last two items, the grid estimates are −0.20 and +0.20. Give all four items equal discrimination and the curves coincide. The five-question quiz uses the same model and a fixed item order. The C example below illustrates an alternative optimizer.

## 2. コアとなる理論 (Core Theory)

### 2.1 ベイズの定理と最尤推定
ここでは解答パターンを観測した後の能力値の分布を考えます。

$$
P(\theta \mid X) = \frac{P(\theta)}{P(X)} P(X \mid \theta)
\propto P(\theta)P(X \mid \theta)
$$

$X$ は解答パターン、$\theta$ は能力値です。最尤推定では尤度 $P(X\mid\theta)$ を最大にする値を探します。ここで採用するのは、標準正規分布の事前密度を掛けた事後密度が最大になる値（MAP 推定値）です。

### 2.2 2パラメータロジスティックモデル（2PLM）
本システムでは、項目 $i$ に対する受験者 $j$ の正答確率を以下の2パラメータロジスティックモデルで定義します。

$$
P_i(\theta_j) = \frac{1}{1 + \exp(-D a_i(\theta_j - b_i))}
$$

- $\theta_j$: 受験者 $j$ の能力値パラメータ
- $a_i$: 項目 $i$ の識別力パラメータ（曲線の傾き。能力の高低を区別する力）
- $b_i$: 項目 $i$ の困難度パラメータ（正答率が50%となる能力値）
- $D$: スケーリング定数（通常 $1.7$ を用い、正規累積分布に近似させる）

![2パラメータロジスティックモデルにおける項目特性曲線](/irt-etesting/1.jpg)

---

## 3. 数式の導出と展開 (Derivations & Expansions)

### 3.1 対数事後密度を使った推定

能力値を固定すれば各設問への解答は互いに独立だと仮定します。プログラムでは小さな確率を何度も掛ける代わりに対数を足し、正規化する前に最大値を引いています。

$$
\hat{\theta}
= \operatorname*{arg\,max}_{\theta}
\left[
\ln P(\theta)
+ \sum_{j=1}^{n_i}
\left\{
x_{ij}\ln P_i(\theta)
+ (1 - x_{ij})\ln\left(1 - P_i(\theta)\right)
\right\}
\right]
$$

### 3.2 フィッシャー情報量と標準誤差
推定された能力値 $\hat{\theta}$ の信頼性を評価するため、項目情報量関数 $I_i(\theta)$ と標準誤差 $se(\hat{\theta})$ を計算します。

$$
I_i(\theta) = D^2 a_i^2 P_i(\theta)(1 - P_i(\theta))
$$
$$
\operatorname{se}(\hat{\theta})
= \frac{1}{\sqrt{\sum_i I_i(\hat{\theta})}}
$$

### 3.3 ニュートン法による最適化アルゴリズム
連続値で解く場合は、対数事後密度を $f$ として、次の式で更新を繰り返すこともできます。

$$
\theta_{\mathrm{new}}
= \theta_{\mathrm{old}}
- \frac{f'(\theta_{\mathrm{old}})}{f''(\theta_{\mathrm{old}})}
$$

---

## 4. 数値計算とテスト画面

![システム全体の構成図](/irt-etesting/irt-system-overview.png)

### 4.1 連続値で解く例（C言語）

標準正規分布の事前分布を置くと、対数事後密度の一階微分には $-\theta$、二階微分には $-1$ が加わります。ここでもブラウザ版と同じ $D=1.7$ を使います。固定した4問で更新を確認する短い例です。

```c
#include <math.h>
#include <stdio.h>

static double estimate(const int x[4], const double a[4]) {
    double theta = 0;
    for (int step = 0; step < 40; ++step) {
        double grad = -theta;
        double hess = -1;
        for (int j = 0; j < 4; ++j) {
            const double slope = 1.7 * a[j];
            const double p = 1 / (1 + exp(-slope * theta));  // b = 0
            grad += slope * (x[j] - p);
            hess -= slope * slope * p * (1 - p);
        }
        const double change = grad / hess;
        theta -= change;
        if (fabs(change) < 1e-10) return theta;
    }
    return NAN;
}

int main(void) {
    const int a_first[] = {1, 1, 0, 0}, b_last[] = {0, 0, 1, 1};
    const double slopes[] = {1, 1, 2, 2};
    printf("%.4f %.4f\n", estimate(a_first, slopes), estimate(b_last, slopes));
    return 0;
}
```

このコードでは −0.2133 と +0.2133 を得ました。ブラウザの4問のデモでの値が −0.20 と +0.20 になるのは、候補点を 0.05 刻みにしているためです。5問のテストでは 0.1 刻みにしています。

### 4.2 未回答と解答のやり直し

英語テストでは「わからない」を選ぶと、記録上の値を `-1` とし、その問題を計算から外します。全問を飛ばした場合には推定値を表示しません。解答済みの設問だけを使うため、どの設問が抜けたかによって結果が変わる点には注意が必要です。

```javascript
const scored = exam.x.filter(value => value >= 0);
exam.theta = estimation(scored, exam.bank, -3, 3, 0.1);
```

「前の問題へ」を押すと、解答直前の記録を `exam.history` から取り出します。問題番号と能力値に加えて、使った項目、回答、所要時間も復元します。[実装はこちらです。](https://github.com/Fengmc2001/portfolio-projects/blob/main/irt-adaptive-testing-demo/src/3_functions.js)

以下は演習当時の画面です。現在の結果表では、未回答と誤答を別に表示しています。

![解答画面のインタフェース例](/irt-etesting/samplegraph2.png)

![項目提示中の画面例](/irt-etesting/irt-answering.png)

![試験終了後の結果表示画面](/irt-etesting/irt-result.png)

### 4.3 自信度と能力値

演習時の記録では、5段階の自己評価 $C_i$ と能力の推定値 $\theta_i$ について、次の標本相関を得ました。

$$
r
= \frac{
\sum_i (C_i - \bar{C})(\theta_i - \bar{\theta})
}{
\sqrt{
\sum_i (C_i - \bar{C})^2
\sum_i (\theta_i - \bar{\theta})^2
}
}
\approx -0.039
$$

今回の標本では、自信度と能力の推定値の間に強い直線的な関係は見られませんでした。参加者が少なく、相関の原因や他の集団にも当てはまるかは分かりません。公開デモの2人は架空の例で、この集計には含まれていません。

## 5. 次に調べたいこと

「わからない」を選ぶ人ほど難しい設問を飛ばすなら、回答した項目だけで推定したときに偏りが出るかもしれません。次に試すなら、同じ能力値から解答を生成し、無作為に欠測させた場合と、難しい問題ほど欠測しやすくした場合で推定誤差を比較します。

## 関連リポジトリ

<div class="not-prose my-10">
  <a
    href="https://github.com/Fengmc2001/portfolio-projects/tree/main/irt-adaptive-testing-demo"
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
        <p class="m-0 mt-1 text-lg font-semibold text-slate-900">irt-adaptive-testing-demo</p>
        <p class="m-0 mt-2 text-sm leading-relaxed text-slate-600">
          5問の英語テストと、2PL モデルを使った推定のコード。
        </p>
      </div>
    </div>
  </a>
</div>
