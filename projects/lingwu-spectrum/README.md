# 流光三叠

[打开万象声境](../../index.html#lingwu/auto) · [查看动态预览](../../previews/gallery/lingwu.webp)

按空格播放《紫罗扇》。拖入一首歌，浏览器会分析和声、起音和强弱变化，安排三个舞段。乐句交替时，舞者化作星河，光点再沿衣纹聚拢。可在主题设置中选定一支舞。

| 舞段 | 编舞和画面 |
| --- | --- |
| 白狐引 | 粉金色独舞，点步、提膝、回身，绷脚时光带沿袖口散开 |
| 三姝行 | 青蓝领舞，左右两人以金色和紫色错拍呼应，各自落脚激起水纹 |
| 紫罗扇 | 以腕带扇，裙摆和纱袖在转身后回落 |

## 实时绘制

- `music.mjs` 在工作线程里分析音频，按乐段生成连续的拍点。音乐是唯一的播放时钟，跳转进度时可以直接算出当前舞姿。
- `motion.js` 从原舞提取的动作曲线读取头、肩、胯、手腕以及双足位置。重心先移向承重脚，胯部随之倾斜，肩部略晚回转。脚踝被挡住时参考裙边与前后步态。原声独舞按原表演时间播放，随乐模式结合乐段长度和拍点调整速度。
- `streamers.js` 沿每个控制点的速度推进上一姿势、回推下一姿势，实时用 Canvas 的 `Path2D` 绘制轮廓、纱袖和衣褶。腰部的金线随脊柱移动，裙角跟随前一刻的胯位。脸部只保留剪影。WebGL 2 生成粒子、足底水纹、倒影和转场。
- 浏览器无法解压动作数据时，`phrases.js` 和 `kinematics.js` 提供备用编舞。

播放时仅需 `motion/*.gz` 里的矢量控制点、速度与身体轨迹，默认配乐 `media/theme.m4a` 和舞台底图 `src/palace.png`。网页无需播放视频或加载逐像素蒙版。

## 重新提取动作

通常直接构建即可。若需重新提取，在仓库的 `originals/跳舞video` 放入按文件名顺序排列的三段原片。它们是制作参考，其中部分素材带有 AI 生成标识。单机位拍摄和衣裙遮挡会限制脚部定位精度。

制作环境使用 Python 3.12、NumPy、SciPy、OpenCV、MediaPipe 和 ONNX Runtime。复用相邻飞天工程 `.review` 中的 `dance.task` 与 `human.onnx`。在本目录运行 `python motion/trace.py` 追踪舞位和衣料，再运行 `python motion/curves.py` 生成三份压缩曲线。两条命令都可在末尾加 `trio`、`fox` 或 `fan` 单独处理一支舞。要换原片，请先移走对应的 `.review` 分割缓存。

## 构建与操作

在 Spectrum 根目录运行 `node build.mjs lingwu` 更新万象声境，运行 `node build.mjs --pages` 构建网站。

在本目录运行 `node build.mjs` 生成独立版 `流光三叠.html`，复用相邻 yue-spectrum 工程的 Vite 和 vite-plugin-singlefile。开发时可用 `node build.mjs --dev` 预览，运行 `node --test tests/*.test.js` 检查步法、拍点和转场。独立版可选用本机的 `media/fox.m4a` 与 `media/trio.m4a` 作为单舞配乐，缺省时沿用主题配乐。

独立版按 1、2、3 选舞，按 A 回到随乐。导入音乐后手动选舞会保留当前进度。按 L 切换原声连播和单舞循环，左右键切换乐段或舞蹈。按回车洒下花雨，H 隐藏控件，F 全屏，M 静音。
