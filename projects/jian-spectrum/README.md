# 万剑归宗

用支持 WebGL 2 的浏览器打开 [独立网页](web/index.html)，按空格播放《剑鸣云海》。页面包含两幅山景、全部着色器和两首配乐，可以断网播放。首曲约第 5 至 10 秒可以看到剑阵会合、掠过镜头和盘旋归位。[有声预览](https://github.com/langyan1022/Spectrum/releases/download/v1.0.0/Jian.mp4)

1. 点击右上方的文件夹或把音频文件拖入页面即可加入播放列表。导入的音乐由当前浏览器读取，关闭标签页即清空。
2. 轻触画面或按回车即可触发万剑齐发，暂停音乐时也能观看。主剑转向镜头，青金剑阵从两侧飞过。飞行结束后恢复原有视角。拖动改变视角，用滚轮或双指缩放。双击画面或按 R 恢复视角。
3. 按 H 隐藏或显示控件，按 F 进入或退出全屏。按 M 静音，左右方向键切歌。

## 画面与音乐

主剑的云纹、玉璧、缠线和朱穗均在三维空间中生成。36 道金色剑影和 28 道青色剑影分别显示 64 个频段的强度。万剑齐发时，每个频段还会带动后方多列剑影和光迹。Web Audio 每次分析 4096 个采样点，根据低音起伏、音乐持续时间和重拍强度触发会合。剑阵收拢后会短暂等候下一次重拍。导入歌曲的触发时间由音乐决定。启用系统的减少动态效果选项后，剑阵保留频谱变化并关闭近距离飞掠。

《剑鸣云海》为这版创作，合成脚本见 [compose.py](music/compose.py)，需要 NumPy、SciPy 和 lameenc。第二首《太初》沿用《太极玄音》的配乐。网页用 Three.js 和 Vite 构建。安装 Node.js 22 后，在项目目录运行 `npm ci`、`npm test` 和 `npm run build`。输出文件为 `web/index.html`。

## 山景原画

两幅山景由内置 imagegen 生成。竖版使用横版作为构图与色彩参考。

### [横版原画](src/shushan.png)

Create one ultra wide 2048x1152 background matte painting for an original cinematic Xianxia fantasy music visualizer. Environment plate only. An awe-inspiring, very dark nocturnal Chinese celestial mountain realm seen high above a boundless sea of billowing clouds, rich ink wash textures with film-quality realistic lighting. On the extreme left edge (x 0 to 14 percent), a massive jagged vertical peak, canted ancient pines, a tiny imposing cluster of elevated black-tiled Chinese palace roofs, subtle vermilion lanterns and hundreds of minute golden lit windows tucked into mist. On the extreme right (x 86 to 100 percent) steep serrated peaks crowned with distant tiny golden temples, a few narrow silver threads of waterfalls. Layers of smaller isolated peaks protrude from dense cloud banks far below. The middle 65 percent of the frame must be open negative space and extraordinarily dark calm blackish indigo teal sky, with a few pinprick stars, intricate wisps of streaked, backlit atmospheric storm clouds framing the upper corners. At the LOWER edge only, from y 76 percent down, a dramatic horizontal rolling sea of slate blue clouds catches a narrow blaze of warm amber sunrise light on the distant horizon. Golden rays grazing cloud tops, brilliant deep contrast, expensive epic Chinese fantasy film mood, sweeping sense of scale, painterly detail, delicate grain, exquisite deep blue blacks and touches of warm antique gold. No sun or moon visible. No object in the center, no foreground platform, people, swords, symbols, circles, calligraphy, writing, text, logos, or UI. 16:9 panoramic composition.

### [竖版原画](src/portrait.png)

Adapt the reference into a vertical 9:16 portrait 1152x2048 fantasy environment plate for the same scene. Match the original meticulously detailed cinematic Chinese black ink mountains, rich dark teal palette, glimmering amber clouds and lighting. Completely recompose the landscape to keep proportional scale. Move the faraway tiny palace perched on needle peaks into the lower left edge only, with scattered warmly glowing lanterns. Sweeping serrated mountains with mossy pines and a silver waterfall hugging the lower right edge. Layers of the sea of clouds under a thin, brilliant amber rim-lit horizon at 73 percent image height from the top, peaks emerging from cloud, bottom foreground turns very dark blue-black. Frame the sky with a few silver ink storm clouds along the top corners. The middle 75 percent of the picture should be deeply dark nearly black, subtly star-speckled open sky with ample breathing room. A quiet, magnificent night at altitude in a Chinese Xianxia world. No sun or moon visible. No swords, items, circles, characters, writing, text, UI, or watermark. Portrait, vertical 9:16.
