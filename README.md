# 呉 子吟 / Ziyin Wu

[日本語のサイト](https://fengmc2001.github.io/ja/) · [English site](https://fengmc2001.github.io/) · [中文主页](https://fengmc2001.github.io/zh/)

## 日本語

東京理科大学での卒業研究と、個人で取り組んだ実装や解析をまとめています。ロボットの動きを見るところから始めるなら、[シミュレーションの再生ページ](https://fengmc2001.github.io/ja/physical-ai/)で「2 個を B へ」を選んでください。搬送中のブロックの高さと水平距離が映像に合わせて変わります。

- [卒業研究の評価方法](https://fengmc2001.github.io/multilingual-vlm-unlearning-thesis-public/)は、合成データで試せます。
- [Rotterdam の生存時間解析](https://fengmc2001.github.io/rotterdam-chemo-rfs/)では、比較する集団と推定する量を整理しました。
- [面接の練習帳](https://fengmc2001.github.io/Interview-Practice-Graduate-public/)には、日英で 18 問と追問を用意しました。

## English

This is my portfolio and notebook. To see the robot arm at work, open [the recording](https://fengmc2001.github.io/physical-ai/) and choose “Carry both”. The readout follows the height of each block and the horizontal gap between their centers.

- [Explore the evaluation design for my undergraduate research](https://fengmc2001.github.io/multilingual-vlm-unlearning-thesis-public/?lang=en) with synthetic data.
- [Explore the Rotterdam survival analysis](https://fengmc2001.github.io/rotterdam-chemo-rfs/?lang=en) and see how the target population affects the comparison.
- [Practice an interview](https://fengmc2001.github.io/Interview-Practice-Graduate-public/?lang=en) with 18 bilingual questions and follow-ups.

## ローカルでの確認 / Local build

```sh
npm ci
npm run build
node --test tests/*.test.mjs
python3 -m unittest discover -s tests
npm run preview
```

[Astrofy](https://github.com/manuelernestog/astrofy) をもとにした Astro サイトです。動画と数値は [Physical AI の公開記録](https://github.com/Fengmc2001/vla-trial-physical-ai-2026/tree/main/examples/validated_multistep_run)から読み込みます。下のコマンドは更新時のみ必要です。

Built with Astro and adapted from Astrofy. The playback data comes from the public simulation recording. To refresh it, put a checkout of the robotics repository next to this one and run the following with FFmpeg installed.

```sh
python3 tools/import_recording.py ../vla-trial-physical-ai-2026
```

## 写真・映像・レポート / Media and coursework

短編の静止画は[制作記録](https://github.com/Fengmc2001/ai-video-workflow/blob/main/ASSETS_LICENSE.md)からの引用です。サイトのテンプレートに付属するライセンスは、個人の写真、映像、授業のレポートには適用されません。

The film still comes from [my animation project](https://github.com/Fengmc2001/ai-video-workflow/blob/main/ASSETS_LICENSE.md). Personal photos, footage and course reports are separate from the site template’s code license.
