# 呉 子吟 / Ziyin Wu

[日本語のサイト](https://fengmc2001.github.io/ja/) · [English site](https://fengmc2001.github.io/) · [中文主页](https://fengmc2001.github.io/zh/)

## 日本語

呉 子吟の個人サイトです。卒業研究のほか、実装やデータ解析のプロジェクトを載せています。

- [ロボットアームの記録](https://fengmc2001.github.io/ja/physical-ai/)：「2個を B へ」を選ぶと、重ねたブロックを運ぶ場面から再生します。高さと水平距離の数値も映像に合わせて変わります。
- [手書き文字の組版](https://fengmc2001.github.io/ja/handwriting-layout/)：切り出した漢字を、字の線が重ならないように並べ直しました。
- [卒業研究の評価方法](https://fengmc2001.github.io/multilingual-vlm-unlearning-thesis-public/)：視覚言語モデルの忘却を評価する方法を、合成データで試せます。
- [Rotterdam の生存時間解析](https://fengmc2001.github.io/rotterdam-chemo-rfs/)：比べる集団と重み付けによって、推定値がどう変わるかを見られます。
- [面接の練習帳](https://fengmc2001.github.io/Interview-Practice-Graduate-public/)：日本語と英語で18問あり、それぞれに追加の質問があります。

## English

This is my personal site, with my undergraduate research, software projects and data analyses.

- [Robot arm recording](https://fengmc2001.github.io/physical-ai/): choose “Carry both” to watch the stacked blocks move. The height and gap readings follow the video.
- [Handwriting layout](https://fengmc2001.github.io/handwriting-layout/): new sentences set in handwritten characters, spaced so that the ink doesn't overlap.
- [How I evaluate unlearning](https://fengmc2001.github.io/multilingual-vlm-unlearning-thesis-public/?lang=en) in vision-language models, shown with synthetic data.
- [Rotterdam survival analysis](https://fengmc2001.github.io/rotterdam-chemo-rfs/?lang=en): switch the population and see how the estimate changes.
- [Interview practice](https://fengmc2001.github.io/Interview-Practice-Graduate-public/?lang=en): 18 questions with follow-ups, in Japanese and English.

## 中文

吴子吟的个人主页，收录毕业研究（视觉语言模型的机器遗忘）和其他项目：机械臂仿真、手写字排版、生存分析、面试练习工具等。网站有日、英、中三个版本，[从中文主页开始看](https://fengmc2001.github.io/zh/)。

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
