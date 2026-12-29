---
title: "Confounding and Overlap Weighting in the Rotterdam Breast Cancer Data"
description: "How the five-year difference changed with the population and the weights, and what I can't conclude from it."
pubDate: "2026-09-05"
locale: "en"
translationGroup: "rotterdam-chemo-rfs"
heroImage: "/biostatistics/rotterdam-chemo-rfs/presentation-plot-04.png"
badge: "Biostatistics"
tags: ["biostatistics", "survival-analysis", "causal-inference", "overlap-weighting", "r"]
---

[日本語](/ja/blog/rotterdam-chemo-rfs) · [中文](/zh/blog/rotterdam-chemo-rfs-zh) · [English](/blog/rotterdam-chemo-rfs-en)

**[Compare the two populations](https://fengmc2001.github.io/rotterdam-chemo-rfs/?lang=en)** · **[Slides in Japanese](https://fengmc2001.github.io/rotterdam-chemo-rfs/slides/)** · **[Code](https://github.com/Fengmc2001/rotterdam-chemo-rfs)**

I did this analysis on my own as coursework and presented it on August 18, 2026. I used AI assistance to organize and translate the public documentation. The analysis has not been peer reviewed and is not medical advice.

## Data and results

R's `survival::rotterdam` dataset has records for 2,982 people with primary breast cancer. I compared the 580 who had chemotherapy with the 2,402 who did not, counting the time from initial surgery to recurrence or death (recurrence-free survival, or RFS).

Every difference below is chemotherapy minus no chemotherapy, with 95% confidence intervals in brackets.

| Measure at five years | No chemotherapy | Chemotherapy | Difference |
|---|---:|---:|---:|
| RFS, everyone, unadjusted | 57.5% [55.5, 59.5] | 53.7% [49.5, 57.7] | −3.8 points [−8.4, +0.7] |
| RFS, node-positive, weighted | 37.4% [32.4, 42.8] | 47.4% [42.4, 52.7] | +10.0 points [+2.4, +17.7] |
| RMST, node-positive, weighted | 3.00 years [2.80, 3.20] | 3.53 years [3.36, 3.70] | +194 days [+98, +289] |

RMST is restricted mean survival time. The +194 days is the average difference in time lived without recurrence or death during the first five years, so it shouldn't be read as 194 extra days of life or as a forecast for any one patient.

![Unadjusted Kaplan–Meier curves](/biostatistics/rotterdam-chemo-rfs/presentation-plot-02.png)

The log-rank test over the full follow-up gave p = 0.4078. The test found no significant difference, but that doesn't show the groups are the same.

## Why the sign changed

All 580 people who had chemotherapy were node-positive. Positive nodes also raise the risk of recurrence, so comparing the whole cohort mixes the effect of treatment with how ill people were to begin with.

Weighting can't make up for the missing comparison among the 1,436 node-negative patients. For the second analysis I kept the 1,546 node-positive patients (966 without chemotherapy, 580 with) and gave the most weight to those whose backgrounds overlap.

The two analyses therefore differ in who is included as well as in adjustment, and I can't credit the change of sign to removing confounding alone.

## How I ran the analysis

1. **RFS.** The event is recurrence or death, whichever came first. If neither happened, I censored at the longer of the two recorded follow-up times, as the assignment defined it. That gives 1,713 events and 1,269 censored records.
2. **Unadjusted comparison.** I used Kaplan–Meier estimates, with Greenwood standard errors for the interval around the five-year difference.
3. **Propensity score.** The logistic regression has spline terms for age, number of positive nodes, ER and PgR, plus menopausal status, tumor size and grade. I left out year of surgery and hormone treatment, and either could still be a confounder.
4. **Overlap weights.** With propensity score e, patients who had chemotherapy get weight 1 − e and the others get e. Patients who could plausibly have gone either way count the most.
5. **Balance.** After weighting, the largest absolute standardized mean difference was about 0.0126. The effective sample sizes were 277.81 without chemotherapy and 328.31 with it.
6. **Adjusted curves and RMST.** I used 500 patient-level bootstrap samples and refitted the propensity score and weights in each one.

![Covariate balance before and after weighting](/biostatistics/rotterdam-chemo-rfs/presentation-plot-03.png)

![Overlap-weighted survival curves](/biostatistics/rotterdam-chemo-rfs/presentation-plot-04.png)

## Run it again

Install the R packages, then run the script from the repository root.

```r
install.packages(c("survival", "ggplot2", "survminer", "WeightIt",
                  "cobalt", "adjustedCurves", "pammtools"))
```

```sh
Rscript analysis/run.R > results/run.log 2>&1
```

`analysis/survival.R` is the script I used for the presentation. `run.R` keeps its formulas as they are and writes the figures, CSV files and [session details](https://github.com/Fengmc2001/rotterdam-chemo-rfs/blob/main/results/sessionInfo.txt) to `results/`. The random seed is `20260717`. Other package versions may shift the numbers slightly.

The plots ask for Hiragino Sans, which comes with macOS. On other systems you'll need to substitute a Japanese font.

## Limits

- These are historical observational data, so unmeasured confounding can't be ruled out. Differences in treatment and the assumptions about censoring matter too.
- The clock starts at surgery, but the data don't say when chemotherapy began. Patients had to survive until treatment to be counted as treated, which may favor that group (immortal-time bias).
- Reading the result as a causal effect would require consistency, exchangeability, positivity and suitable censoring assumptions. I can't check all of these from this dataset.
- The bootstrap raised 23 warnings about separation in the propensity model, a sign that some fits may have been unstable. The [full list](https://github.com/Fengmc2001/rotterdam-chemo-rfs/blob/main/results/bootstrap-warnings.txt) is in the results folder.
- The Cox diagnostics and ATE weights mentioned in the presentation's appendix are not part of `survival.R`.

## References

- R `survival` package: [Rotterdam dataset documentation](https://stat.ethz.ch/R-manual/R-devel/library/survival/html/rotterdam.html)
- Royston P, Altman DG. External validation of a Cox prognostic model: principles and methods. *BMC Med Res Methodol*. 2013;13:33. https://doi.org/10.1186/1471-2288-13-33
- Elkin EB et al. Adjuvant chemotherapy and survival in older women with hormone receptor-negative breast cancer. *J Clin Oncol*. 2006;24:2757–2764. https://doi.org/10.1200/JCO.2005.03.6053
- Du XL et al. Effectiveness of adjuvant chemotherapy for node-positive operable breast cancer in older women. *J Gerontol A*. 2005;60:1137–1144. https://doi.org/10.1093/gerona/60.9.1137
- Li F, Morgan KL, Zaslavsky AM. Balancing covariates via propensity score weighting. *JASA*. 2018;113:390–400. https://doi.org/10.1080/01621459.2016.1260466
- Li F, Thomas LE, Li F. Addressing extreme propensity scores via the overlap weights. *Am J Epidemiol*. 2019;188:250–257. https://doi.org/10.1093/aje/kwy201
- Denz R, Klaaßen-Mielke R, Timmesfeld N. A comparison of different methods to adjust survival curves for confounders. *Stat Med*. 2023;42:1461–1479. https://doi.org/10.1002/sim.9681
- Royston P, Parmar MKB. Restricted mean survival time: an alternative to the hazard ratio. *BMC Med Res Methodol*. 2013;13:152. https://doi.org/10.1186/1471-2288-13-152
- Hernán MA, Robins JM. [Causal Inference: What If](https://www.hsph.harvard.edu/miguel-hernan/causal-inference-book/).

Please don’t submit this as your own coursework. I hold the rights to the code and text. The dataset and cited papers belong to their owners.
