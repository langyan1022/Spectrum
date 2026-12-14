# 水月之灵 · 幽泉

用支持 WebGL 2 的浏览器打开 [独立离线网页](./web/index.html)，按空格播放《听泉》。[有声预览](https://github.com/langyan1022/Spectrum/releases/download/v1.0.0/WaterSpirit.mp4) 展示《逐电》整首的科目三。动画、舞姿、音乐与场景均已打包到网页中，可以只复制 HTML 文件。

1. 轻触水面或按回车，邀请另外两位水灵共舞。随音乐播放，舞者也会自行进场和退场。
2. 按右方向键播放《逐电》，从起势到收势连续跳约一分钟的科目三。也可以拖入本地音乐，音频分析在浏览器内完成。
3. 按 F 切换全屏，H 切换控件，M 切换静音。拖动画面旋转视角，滚轮或双指缩放，双击或按 R 恢复视角。

## 水流与舞姿

水滴、飞沫和星光沿舞姿轮廓和衣褶流动。手势决定水流的方向和初速度，脱离掌心的水珠按抛物线运动。双手与腰间的水带随动作翻卷，脚尖触水时带起飞沫。

WebGL 将投影在同一位置的水滴厚度相加，从厚度变化估计水面法线，绘制折射、反光和亮边。相机从水面下方的镜像位置获取倒影，水波扰动反射图像。水流采用动捕轨迹与粒子动力学，适合实时播放。旋转或换位时，能透过飞散的水珠看到背后的山水。

播放器将 4096 点 FFT 结果分成 64 个频段，连续跟踪低音重拍、音符起音密度和能量变化。内置配乐使用创作时的拍速，导入的音乐从连续鼓点间隔估计拍速。舒缓舞序共 164 拍，科目三共 134 拍。街舞可通过 `?dance=street` 单独打开。详见[舞序与素材](./MOTION.md)。

## 音乐与素材

[《听泉》](./music/spring.mp3) 是专为本版创作的 84 BPM 配乐。水滴声、拨弦、气鸣旋律和低鼓均由 [乐谱程序](./music/spring.py) 合成。其余三首为已有原创曲目《逐电》《流光引》《扶摇》。

保留的骨架动作测试采用 [CMU 动捕库](https://mocap.cs.cmu.edu/) 的 05_02、05_12、05_18、94_03、90_32、60_10。

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

## 原画与提示词

[幽谷背景](./src/valley.png) 使用内置 imagegen 生成，水灵、前景光点、湖面涟漪与倒影均实时绘制。

<details><summary>原画提示词</summary>

Create a beautiful high-end Chinese fantasy game cinematic matte painting BACKGROUND PLATE, a very wide 16:9 panoramic landscape (horizontal, 2048x1152). Empty tranquil dark jade lake on a moonless night in a secluded, enchanted mountain valley in ancient China. Carefully balanced and NORMAL EXPOSURE for a deep night scene, brilliant detail at the edges but a soft, quiet, dark center for later placement of a bright foreground subject. The viewer is 1 meter above water looking horizontally at the far shore, low mist, flat horizon at precisely 63% from top. Dark still water with subtle realistic tiny horizontal ripples and broken blurred reflections fills the entire bottom 37%, no foreground objects or shore. At LEFT margin a spectacular impossibly tall narrow silver-blue waterfall plunges hundreds of meters down black mossy crags between elegant twisted Chinese black pine silhouettes. Smaller ribbons of water cascading a long way down the RIGHT edge. Clouds of blue mist suspended low in the valley, distant mysterious layers of karst peaks. Very small beautiful warmly lit Chinese mountain sanctuary with raised eaves, glowing amber windows and small lanterns high in the cliffs on far right edge surrounded by ancient trees. A few wisteria or willow branches hang from top corners only. Faint ethereal deep blue starry open sky, sparse tiny stars showing through layers of haze. Visual center (middle 54% of the frame) must be a quiet, relatively empty deep petrol-blue misty expanse of depth with faint distant silhouettes, avoiding bright light in center. Romantic immortal realm, elegant and immersive. Rich sapphire midnight blues, petrol teal in shadow, restrained wisps of silver cyan, tiny hints of warm gold. Subtle volumetric light from upper left, magical realism, photorealistic scenery, highly detailed, painterly like a top-tier wuxia fantasy film. NO moon, NO sun, NO people, no silhouettes of people, no dancers, no animals, no boat, no statue, no lettering, no logos, no stage, no UI, no graphics, no foreground objects. Only scenery.

</details>

## 开发

使用 Node.js 24，依次运行 `npm ci` 和 `npm run dev`。运行 `npm test` 检查动作连续性、舞者间距和飞沫轨迹。运行 `npm run build` 更新离线网页。

合成《听泉》需要 Python、NumPy、SciPy 与 lameenc，运行 `python music/spring.py`。若要重新处理动捕，在项目的 `.review` 目录放入上述六份原始 C3D 文件，安装 ezc3d、NumPy 和 SciPy 后运行 `python motion/prepare.py`。日常播放和构建网页只需要已经准备好的音频和动作文件。
