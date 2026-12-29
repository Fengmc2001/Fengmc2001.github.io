---
title: "数理最適化の基礎：テイラー展開とMax-Plus代数の実装"
description: "正弦・逆正接関数のテイラー展開近似と、Max-Plus代数に基づく行列演算の MATLAB 実装。入力と期待値を固定した例で、各成分の計算を確認します。"
pubDate: "2024-10-18"
heroImage: "/mathematical-optimization-algorithms/taylor1.jpg"
badge: "Academic"
tags: ["optimization", "taylor-series", "max-plus-algebra", "matlab"]
---

## MATLAB で確かめた2つのこと

$\sin x$ と $\arctan x$ のテイラー展開を同じ項数で打ち切ると、どこまで元の曲線と重なるでしょうか。前半では原点から離れたときの近似誤差を見ます。後半では、行列の積で使う掛け算と足し算を、それぞれ和と最大値に置き換えた場合を考えます。

**English.** I compared Taylor approximations to sine and arctangent, then implemented a max-plus matrix product in MATLAB. The examples at the end include the inputs and expected outputs, so you can check the calculation without a random seed.

演習には Apple M1 搭載の Mac（メモリ8 GB）と MATLAB を使用しました。

## 関数の近似とテイラー展開の評価
最適化において関数の局所的な振る舞いを理解することは重要である。そこで、正弦関数と逆正接関数についてテイラー展開による近似アルゴリズムを実装し、近似の精度と収束性を評価した。

正の整数 $n$ に対して関数 $f_n(x)$ と $g_n(x)$ をそれぞれ以下のように定義した。

$$
f_n(x) = \sum_{k=0}^{n-1} \frac{(-1)^k}{(2k+1)!} x^{2k+1}
$$

$$
g_n(x) = \sum_{k=0}^{n-1} \frac{(-1)^k}{2k+1} x^{2k+1}
$$

### 正弦関数の近似結果
適当な座標軸を設定し、$f_n(x)$ の挙動を $n$ を変化させながらプロットした。

![f_n(x)とsin xの図](/mathematical-optimization-algorithms/taylor1.jpg)

グラフから、$[-2\pi, 2\pi]$ の範囲において $n$ の値が大きくなるにつれて関数 $f_n(x)$ が $\sin(x)$ をより正確に近似する様子が確認できる。$n$ が小さい場合は $x$ の絶対値が大きい領域で誤差が顕著になるが、$x=0$ を中心とした展開であるため、中心付近での近似精度は常に高い。

実装したMATLABコードは以下の通りである。

```matlab
function [output] = fx(x,n)
% sinxテイラー展開
output=0;
for k=0 : n-1
    output = output+(((-1)^k)/factorial(2*k+1))*power(x,(2*k+1));
end
end
```

### 逆正接関数の近似結果
同様に、$g_n(x)$ についてもプロットによる評価を行った。

![g_n(x)とarctan xの図](/mathematical-optimization-algorithms/taylor2.jpg)

逆正接関数の場合も、$n$ の増加に伴って近似精度が向上する。ただし、$f_n(x)$ の収束範囲が広いのに対し、$g_n(x)$ は $[-1, 1]$ の範囲で良好な近似を示すことがわかる。この比較から、展開する関数によって収束半径が異なる性質を持つことが視覚的に確認できた。

```matlab
function [output] = gx(x,n)
% テイラー展開
output=0;
for k=0 : n-1
    output = output+(((-1)^k)/(2*k+1))*power(x,(2*k+1));
end
end
```

## Max-Plus代数に基づく行列演算の実装
数理最適化の応用例として、Max-Plus代数的な行列演算を行う関数を実装した。$(m, l)$ 型の行列 $A = (a_{ij})$ と $(l, n)$ 型の行列 $B = (b_{ij})$ に対して、新しい $(m, n)$ 型行列を計算するアルゴリズムである。

各成分は以下のように計算される。
$$
\text{tMP}(A, B) \text{ の } i \text{ 行 } j \text{ 列成分は } \max(a_{i1} + b_{1j}, a_{i2} + b_{2j}, \dots, a_{il} + b_{lj})
$$

### アルゴリズムの実装
三重ループ構造を用いて各組み合わせの和を計算し、最大値を更新していくアプローチを採用した。

```matlab
function [output1] = tMP(A,B)
assert(size(A,2) == size(B,1), 'Inner dimensions must agree');
output1=zeros(size(A,1),size(B,2));
for i=1:size(A,1)
    for j=1:size(B,2)
        max_val=-Inf;
        for k=1:size(A,2)
            tem_val=A(i,k)+B(k,j);
            if tem_val>max_val
                max_val=tem_val;
            end
        end
        output1(i,j)=max_val;
    end
end
end
```

### 1成分ずつ確かめる

最初の例で左上の成分は $\max(-2 + 2, 1 + 3) = 4$ です。行数と列数を変えたときの結果も確認できるよう、演習で使った2組の行列をそのまま載せます。

```matlab
A = [-2 1; 0 2; -3 1];
B = [2 -3 0; 3 5 1];
expected = [4 6 2; 5 7 3; 4 6 2];
assert(isequal(tMP(A,B), expected));

A = [2 1 2 1; 6 2 3 5; 10 9 10 9; 4 9 1 9];
B = [4 7 2 2; 8 6 8 7; 2 4 7 10; 10 5 8 6];
expected = [11 9 9 12; 15 13 13 13; 19 17 17 20; 19 15 17 16];
assert(isequal(tMP(A,B), expected));
```

和がすべて負になる場合もあります。最大値の初期値を0にすると、例えば $(-2)+(-3)$ しか候補がないときに0が残ります。そこで各成分の計算を `-Inf` から始めています。

```matlab
assert(tMP(-2,-3) == -5);
```
