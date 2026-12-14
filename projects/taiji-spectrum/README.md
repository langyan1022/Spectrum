# 太极玄音

打开[单文件网页](./web/index.html)，按空格播放《太初》。太极、八卦和六十四卦共用同一个星盘。支持 WebGL 2 的浏览器可以直接离线运行，导入的音乐只在当前页面播放。也可以观看[《太初》有声预览](https://github.com/langyan1022/Spectrum/releases/download/v1.0.0/TaijiSpectrum.mp4)。

1. 轻触阴阳鱼或按回车，观察点亮八卦、六十四卦和光流回到中心的过程。音乐暂停时也能体验。
2. 悬停查看经过指针的卦象，点击锁定。内圈会同时点亮下卦相同的八个重卦。外圈可以查看卦序和上下卦。放大的卦象跟随音乐填充。上下方向键在当前圈逐卦浏览，Esc 取消选择。
3. 拖动改变角度，滚轮或双指缩放，双击或按 R 复位。
4. 按 H 隐藏或显示控件，按 F 切换全屏。左右方向键切换曲目，M 控制静音。

## 卦位与声音

内圈采用先天八卦。起始位置正南朝上，乾在上方、坤在下方，参照[《周易析疑·先天八卦》](https://www.shidianguji.com/zh/mid-page/7534563636280492070)。外圈按下卦分成八组，每组按乾、兑、离、震、巽、坎、艮、坤的上卦顺序顺时针排列。爻从圆心向外读，卦序编号和上下卦组合参照[《周易》六十四卦速查表](https://zh.wikisource.org/zh-hant/%E6%98%93%E7%B6%93#六十四卦速查表)。

太极顺时针旋转，八卦逆时针旋转，外圈六十四卦顺时针旋转。安静时三层缓慢运行，强拍让双鱼、内圈和外圈依次舒展。金蓝两股星尘穿过卦象，沿外缘卷起，随后回到鱼眼。

Web Audio 实时分析 64 个频段。外圈从乾为天开始，按顺时针方向分别接收由低到高的频段。每卦六爻从内向外填充，音量减小时从外向内退回空心线框，阴爻始终保留断口。内圈每卦三爻汇集对应的八个频段。低音和鼓点还会带动双鱼加速旋转。

《太初》由[本地合成程序](./music/compose.py)创作，使用编钟、琴、鼓和弦乐音色。《云海清音》沿用[龙凤主题的原创曲目](../dragon-phoenix/music/compose.py)。两首音乐和山景都已打包进网页。

## 本地生成网页

使用 Node.js 安装依赖，运行测试和构建命令。构建结果在 web/index.html。

```powershell
npm ci
npm test
npm run build
```

## 山景原画

[武当夜景](./src/wudang.png)使用内置 imagegen 工具生成。以下为生成时的提示词。

Create a new original ultra wide 2:1 digital matte painting, high end, atmospheric, nocturnal Daoist xianxia film landscape. A quiet high-altitude forbidden realm above a sea of ethereal volumetric clouds. Cinematic Chinese ink landscape brought to life, extremely refined detail, premium realistic textures and restrained ink-blue and muted petrol-blue palette, moonlit silver edges on the mist with a few warm amber pinpricks. Blue-black calm vast sky with very sparse minute stars. The center of the composition from x=26% to 74%, y=0 to 80% MUST be empty very dark open sky and open atmosphere with subtle tonal variation, for an animated object to be added later. No object there. On the far LEFT, narrow towering Wudang mountain spires and pines in layers, an intricate small ancient Chinese Daoist sanctuary with multiple traditional tiled roofs, dim gold window lanterns, perched on the edge of the nearest cliff at x=14%,y=53%, a long thin pale waterfall descending into the mist. On the far RIGHT edge, jagged stone crags and a sculptural old wind-bent pine with exquisitely silhouetted needles and branches extending inward, and a few distant pinnacles lower down in fog. The lower fifth of frame is layered gliding ribbons of dark silver-blue clouds with tiny distant mountains receding into infinity; at the bottom darker. Close side silhouettes dark, atmospheric depth, softly radiant silver mist behind the distant rocks for legibility. Majestic, solitary, spiritual, immortal. Subdued lighting, a trace of cyan among the mist. Single panorama fills the whole edge to edge frame. No moon, no sun, no circles, no symbols, no text, no calligraphy, no border, no person, no creatures or birds, no interface, no bright lamps in the center.
