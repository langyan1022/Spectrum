# 四境天音

用启用 WebGL 2 的浏览器打开[四境天音](web/index.html)，按空格播放，按 F 全屏。可以单独复制 web 目录里的任意一个 HTML 文件到其他电脑离线播放。五个文件都有四个主题和四首音乐，区别在于打开时的画面与曲目。

[观看四境连续演示](https://github.com/langyan1022/Spectrum/releases/download/v1.0.0/Siyu.mp4)

| 数字键 | 独立入口 | 配乐 | 点击画面或按回车 | 录制片段 |
| --- | --- | --- | --- | --- |
| 1 | [扶桑神树](web/fusang.html) | [日出东溟](music/dawn.mp3) · 88 BPM | 万枝化蝶 | [播放](https://github.com/langyan1022/Spectrum/releases/download/v1.0.0/fusang.mp4) |
| 2 | [时空奇点](web/void.html) | [临界](music/horizon.mp3) · 126 BPM | 双极喷流 | [播放](https://github.com/langyan1022/Spectrum/releases/download/v1.0.0/void.mp4) |
| 3 | [敦煌 · 九天玄乐](web/dunhuang.html) | [飞天引](music/silk.mp3) · 108 BPM | 千瓣盛放 | [播放](https://github.com/langyan1022/Spectrum/releases/download/v1.0.0/dunhuang.mp4) |
| 4 | [天机仪 · 浑天星斗](web/huntian.html) | [星汉无垠](music/orbit.mp3) · 98 BPM | 星宿合璧 | [播放](https://github.com/langyan1022/Spectrum/releases/download/v1.0.0/huntian.mp4) |

## 播放和视角

1. 第一次播放之前，选择主题会配好对应的音乐。开始播放后，点击顶部图标或按数字键切换场景会保留曲目和进度。使用左右方向键切歌，或在右下方的列表里点选曲目。
2. 点击「导入音乐」或拖入本地音频。文件由浏览器读取，关闭网页后播放列表随之清空。按 M 静音，按 H 隐藏或显示操作栏。全屏播放时静置约三秒，操作栏会自动隐藏。
3. 拖动画面改变视角，滚轮或双指缩放。双击或按 R 复位。启用系统的「减少动态效果」后，场景保留频谱响应，暂停持续转动和自动高潮。仍可以手动触发。

## 音乐和画面

[播放器](src/audio.js)在浏览器里通过 Web Audio 分析每组 4096 个采样点。64 个频段分别记录能量和近期峰值。鼓点、起音和持续能量共同影响[高潮出现的时机](src/drive.js)。鼓点很少的歌曲可以按回车触发。

- 扶桑的[树身](src/tree.js)由弯曲的树干、分叉和根须连成。64 组树枝分别带动枝叶、花簇和垂下的光点。鼓点形成的亮光沿树根传到树梢，点亮枝杈间的[晨曦](src/dawn.frag)。转动视角可以看到枝条遮住日光。高潮时，128 只星蝶从树冠飞向近景。
- 奇点用[光路数值积分](src/lens.js)计算光线经过[吸积盘](src/void.frag)的位置。观察角度会改变前后盘面的可见范围。不同频段改变盘上各圈的发光强度，低音影响光环和星空弯曲。星空、亮度、喷流和色彩属于艺术设计。
- 敦煌的[四层莲瓣](src/petal.vert)分别有 24、18、14 和 8 瓣。每瓣沿金色花纹显示一个频段的能量。高潮时，莲花向镜头舒展，1024 片花瓣分批飞出，背景壁画逐渐明亮。
- 浑天的[五道内环](src/huntian.js)带着星体沿不同方向运动，外环显示二十八宿和 64 组刻度。星宿名称及分组参考[《甘石星经》与古代星空观测](https://www.sdxc.gov.cn/sy/xcdt/202509/t20250908_16440814.htm)。星点位置、连线和内环轨道为音乐演出设计，不能据此观测天体。

## 画稿与配乐

扶桑的[横幅云海](src/grove.png)和[竖幅云海](src/grove-tall.png)、敦煌的[横幅壁画](src/mural.png)和[竖幅壁画](src/mural-tall.png)由 imagegen 生成。四幅画只用作背景。枝叶、光流、星蝶、莲花、飘带、星空、黑洞和浑天仪均为实时绘制。

四首配乐均由[乐谱与合成程序](music/score.py)创作，使用合成音色。重新生成需要 Python、NumPy、SciPy 和 lameenc。运行 `python music/score.py` 后再构建网页。

## 构建

在项目目录中使用 Node.js 22 或 24。运行 `npm ci` 安装依赖，`npm test` 运行测试，`npm run build` 生成离线文件。开发服务器使用 `npm run dev`。

## 原画提示词

以下四幅原画使用内置 imagegen 制作。两个竖幅场景均以同主题的横幅画稿作为参考。

### [扶桑横幅](src/grove.png)

> Use case: stylized-concept. A single extra-wide 16:9 landscape cinematic painting, gorgeous premium East Asian mythology game environmental background. A forgotten heaven at midnight above jade-green and indigo layers of sea of clouds. The broad middle seventy percent of this frame is deep dark open spatial negative space, blackened cold petrol starlit night with a delicate dusting of pinpoint stars, because a luminous floating tree will be rendered there separately. ONLY at the very left and right edges towering steep otherworldly Chinese mountains and small floating islands coming out of tumbling blue-green silver lit mist, on the right cliff delicate silhouettes of an ancient Chinese temple with just a few warm pinprick amber windows and one impossibly tall slender waterfall glinting. Deep valleys of clouds below. The outer cliff silhouettes frame a V shape and the lower fifth is billowing rolling translucent cloud. Sparse, elegant thin streaks of old gold, like lines of eastern silk landscape art tracing currents in the clouds. Immense scale and majestic atmosphere, breathtaking, incredibly intricate and precise. Organic brushwork and realistic cinematic lighting, inspired by Tang blue-and-green landscapes. Teal and deep forest night tones and blue-black, very low-key, subtle. No tree in the center, no centerpiece, no sun, no moon, no bright central glow, no people or figures, no characters, no text, no seals, no UI, no borders, no typography. Wide establishing shot.

### [扶桑竖幅](src/grove-tall.png)

> Create an alternate TALL PORTRAIT wallpaper composition of this painting, 9:16 vertical, full bleed. Recompose and outpaint naturally for a very tall smartphone frame. The middle 75% across the frame, especially at the center height, must be a very dark empty atmospheric midnight blue / petrol sky over a valley with stars, for placing a golden tree later (do NOT include any tree in the middle!). Miniature floating Chinese temple silhouette on a peak in the bottom right third, a moonlit waterfall falling down, small distant silhouetted mountains at bottom, golden threads threading through dense blue-green jade billowing clouds at the bottom fifth, streaks of stars overhead. Keep open negative space at mid-height for a separately rendered subject. Preserve the sublime painterly lighting, intricate textures, and colors and do not stretch the landscape. No lettering, no border, no sun, no moon, no logo, no humans. Format must be tall vertical.

### [敦煌横幅](src/mural.png)

> Use case: stylized-concept. 16:9 wide full bleed artwork. A sumptuous exquisite ancient Dunhuang Mogao caves mural, authentic Tang dynasty Chinese flying celestial musicians with very long curling fine silk scarves, adult women in flowing ancient costumes playing pipa and flute, floating horizontally like the Chinese feitian in a pair, one towards upper left and one upper right, elegant hands and classical faces, warm ivory skin, ornate jeweled headdresses. Dark indigo lapis lazuli temple wall. Extremely fine ornate gold contour linework. Patinated mineral pigments of peacock blue, turquoise, coral vermilion and cinnabar. Subtle weathered texture, small hints of gold leaf. A large intricate circular radial golden Buddhist ornamental ceiling pattern of flowers and scalloped concentric arcs behind as a giant halo DEAD CENTER. The circular halo almost as tall as image and behind them. keep large central disk mostly empty midnight blue unlit space for a separately rendered floating flower. Swirling intricate gold-lined clouds across the low edge. Distinct dark corners. Spacious, elegant composition as seen straight-on, no perspective, magical otherworldly, graceful. Decorated sides. Very detailed and tasteful, sophisticated artwork for an animated immersive music spectacle. No Buddha, no deity in center, no central subject, no text, no border, no letters, no calligraphy, no stamps, no shapes like writing, no interface. 

### [敦煌竖幅](src/mural-tall.png)

> Recompose the same mural for a PORTRAIT vertical 9:16 mobile phone wallpaper. Extend the Dunhuang mural above and below, arrange the two beautiful flying apsaras to the top third, one above the other, at the upper left and right, wearing traditional flowing robes playing their instruments, long flowing silk streams, golden mineral pigment and elaborate ochre gold linework and painted teal and cinnabar clouds on deep dark indigo. An exquisite circular floral mandala ceiling ring centered in the exact middle of the image. Keep center disk empty with deep dark navy space for an interactive lotus (do not paint a central flower). Swirling auspicious Chinese clouds and ornate bands of filigree and flower patterns in lower quarter. Gorgeous and detailed fine lines, harmonious, spacious, lavish. Entire image covered. Preserve color palette. No text, no borders, no inscriptions. Tall vertical 9:16.
