---
title: "Rotterdam 乳腺癌数据：混杂与重叠加权"
description: "换了患者范围和权重，五年无复发生存率的差值从 −3.8 变成 +10.0 个百分点。记录分析过程和结论的局限。"
pubDate: "2026-09-05"
locale: "zh"
translationGroup: "rotterdam-chemo-rfs"
heroImage: "/biostatistics/rotterdam-chemo-rfs/presentation-plot-04.png"
badge: "Biostatistics"
tags: ["biostatistics", "survival-analysis", "causal-inference", "overlap-weighting", "r"]
---

[日本語](/ja/blog/rotterdam-chemo-rfs) · [中文](/zh/blog/rotterdam-chemo-rfs-zh) · [English](/blog/rotterdam-chemo-rfs-en)

**[切换患者范围对比（日文）](https://fengmc2001.github.io/rotterdam-chemo-rfs/)** · **[汇报幻灯片（日文）](https://fengmc2001.github.io/rotterdam-chemo-rfs/slides/)** · **[代码](https://github.com/Fengmc2001/rotterdam-chemo-rfs)**

这是我独立完成的课程作业，2026 年 8 月 18 日做过汇报。公开文档的整理和翻译用了 AI 辅助。内容未经同行评审，不能当作医疗建议。

## 数据与结果

R 自带的 `survival::rotterdam` 收录了 2,982 名原发性乳腺癌患者。其中 580 人接受过化疗，2,402 人没有。我比较了两组从初次手术到复发或死亡的时间，也就是无复发生存（RFS）。

表中的差值都是“化疗 − 未化疗”，方括号内是 95% 置信区间。

| 五年指标 | 未化疗 | 化疗 | 差值 |
|---|---:|---:|---:|
| RFS，全部患者，未调整 | 57.5% [55.5, 59.5] | 53.7% [49.5, 57.7] | −3.8 个百分点 [−8.4, +0.7] |
| RFS，淋巴结阳性，加权后 | 37.4% [32.4, 42.8] | 47.4% [42.4, 52.7] | +10.0 个百分点 [+2.4, +17.7] |
| RMST，淋巴结阳性，加权后 | 3.00 年 [2.80, 3.20] | 3.53 年 [3.36, 3.70] | +194 天 [+98, +289] |

RMST 是限制平均生存时间。+194 天指前五年里两组既没复发也没死亡的平均时间之差，不能理解成多活 194 天，也不能拿来预测某个病人的疗效。

![未调整的 Kaplan–Meier 曲线](/biostatistics/rotterdam-chemo-rfs/presentation-plot-02.png)

全随访期的 log-rank 检验 p = 0.4078。没查出显著差异，不等于两组的无复发生存相同。

## 差值为什么变了方向

接受化疗的 580 人全部是淋巴结阳性，而淋巴结转移本身就会提高复发风险。直接拿全部患者来比，治疗的差别和病情的差别会混在一起。

淋巴结阴性的 1,436 人里没有人化疗，加权也补不出这组对照。所以第二次分析只保留淋巴结阳性的 1,546 人（未化疗 966 人，化疗 580 人），并给两组背景重叠较多的患者更大的权重。

两次分析除了是否调整，纳入的患者也不一样。差值变号，不能全算在“去掉了混杂”头上。

## 分析步骤

1. **计算 RFS。** 复发和死亡以先发生的为准。两者都没有发生时，按课程作业给的定义，以两个随访时间中较长的一个作为删失时间。共 1,713 例事件，1,269 例删失。
2. **未调整比较。** 用 Kaplan–Meier 法估计生存率，五年差值的置信区间由 Greenwood 标准误算出。
3. **倾向评分。** 逻辑回归里放了年龄、阳性淋巴结数、ER、PgR 的样条项，以及绝经状态、肿瘤大小和组织学分级。手术年份和激素治疗没有放进去，它们仍可能是混杂因素。
4. **重叠加权。** 设倾向评分为 e，化疗患者的权重是 1 − e，未化疗患者是 e。和原来的人群相比，倾向评分接近 0.5 的患者在加权后占的比重更大。
5. **检查平衡。** 加权后，标准化均值差的绝对值最大约 0.0126。有效样本量为未化疗 277.81、化疗 328.31。
6. **调整后的生存曲线和 RMST。** 以患者为单位做 500 次自助重采样，每次都重新估计倾向评分和权重。

![加权前后的协变量平衡](/biostatistics/rotterdam-chemo-rfs/presentation-plot-03.png)

![重叠加权后的生存曲线](/biostatistics/rotterdam-chemo-rfs/presentation-plot-04.png)

## 重新运行

先在 R 里装好依赖包，再到仓库根目录运行脚本。

```r
install.packages(c("survival", "ggplot2", "survminer", "WeightIt",
                  "cobalt", "adjustedCurves", "pammtools"))
```

```sh
Rscript analysis/run.R > results/run.log 2>&1
```

`analysis/survival.R` 是汇报时用的脚本。`run.R` 没有改动其中的公式，只负责把图、CSV 和[运行环境](https://github.com/Fengmc2001/rotterdam-chemo-rfs/blob/main/results/sessionInfo.txt)写进 `results/`。随机种子是 `20260717`。包的版本不同，数值可能略有出入。

作图指定了 macOS 自带的 Hiragino Sans，其他系统需要换一种日文字体。

## 局限

- 这是没有随机分组的观察性数据，没有测量到的混杂无法调整。治疗方案的差异和删失假设也会影响结果。
- 时间从手术算起，但数据里没有化疗开始的日期。患者要先活到化疗开始才会算进化疗组，这可能让化疗组显得更好（永生时间偏倚）。
- 要把结果当成因果效应，需要一致性、可交换性、正值性以及合适的删失假设，光靠这份数据没法全部验证。
- 自助重采样过程中出现了 23 条倾向评分分离警告，说明有些拟合可能不稳定。[完整警告](https://github.com/Fengmc2001/rotterdam-chemo-rfs/blob/main/results/bootstrap-warnings.txt)保存在结果目录里。
- 汇报附录提到的 Cox 模型诊断和 ATE 逆概率加权不在 `survival.R` 里。

## 参考文献

- R `survival` 包：[Rotterdam 数据集说明](https://stat.ethz.ch/R-manual/R-devel/library/survival/html/rotterdam.html)
- Royston P, Altman DG. External validation of a Cox prognostic model: principles and methods. *BMC Med Res Methodol*. 2013;13:33. https://doi.org/10.1186/1471-2288-13-33
- Elkin EB et al. Adjuvant chemotherapy and survival in older women with hormone receptor-negative breast cancer. *J Clin Oncol*. 2006;24:2757–2764. https://doi.org/10.1200/JCO.2005.03.6053
- Du XL et al. Effectiveness of adjuvant chemotherapy for node-positive operable breast cancer in older women. *J Gerontol A*. 2005;60:1137–1144. https://doi.org/10.1093/gerona/60.9.1137
- Li F, Morgan KL, Zaslavsky AM. Balancing covariates via propensity score weighting. *JASA*. 2018;113:390–400. https://doi.org/10.1080/01621459.2016.1260466
- Li F, Thomas LE, Li F. Addressing extreme propensity scores via the overlap weights. *Am J Epidemiol*. 2019;188:250–257. https://doi.org/10.1093/aje/kwy201
- Denz R, Klaaßen-Mielke R, Timmesfeld N. A comparison of different methods to adjust survival curves for confounders. *Stat Med*. 2023;42:1461–1479. https://doi.org/10.1002/sim.9681
- Royston P, Parmar MKB. Restricted mean survival time: an alternative to the hazard ratio. *BMC Med Res Methodol*. 2013;13:152. https://doi.org/10.1186/1471-2288-13-152
- Hernán MA, Robins JM. [Causal Inference: What If](https://www.hsph.harvard.edu/miguel-hernan/causal-inference-book/).

本文供学习参考，请不要直接当作自己的作业提交。代码和文章的著作权归作者，数据集和参考文献的权利归原权利人。
