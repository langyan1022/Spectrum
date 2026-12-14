# 霓裳飞天

打开 [离线网页](web/index.html)，按空格播放《飞天引》。网页内有三首配乐和三组真人舞姿，单独复制 HTML 文件即可使用。也可以观看 [38 秒有声演示](https://github.com/langyan1022/Spectrum/releases/download/v1.0.0/Feitian.mp4)。

## 演奏与换舞

1. 拖入一首本地音乐，或点击右上方的“导入音乐”。解码和频谱分析都在浏览器内进行。
2. 轻触画面或按回车换舞。左右方向键切换音乐，M 键控制静音。暂停时，舞者以慢速继续舞动。
3. 用 H 键隐藏或显示控件，F 键切换全屏。拖动画面可以小幅改变视角，用滚轮或双指缩放，双击或按 R 键复位。

## 三段舞

| 舞段 | 动作与光效 | 真人影像来源 |
| --- | --- | --- |
| 双绸引月 | 双扇画弧，保留两条长绸真实的交叠和翻面 | [Mixkit · 彩绸扇舞](https://mixkit.co/free-stock-video/ballerina-dances-on-an-empty-stage-performing-movements-with-colorful-50887/) |
| 旋裳流霞 | 旋身、侧倾、舒展，金红光点沿着发梢和裙摆飞出 | [Mixkit · 长裙旋舞](https://mixkit.co/free-stock-video/ballerina-spinning-and-dancing-full-shot-43219/) |
| 凌空逐星 | 腾跃、展臂和回身，两道披帛跟随手腕旋转 | [Mixkit · 芭蕾腾跃](https://mixkit.co/free-stock-video/a-young-ballerina-dancing-in-a-white-room-956/) |

素材页标注为 [Mixkit Stock Video Free License](https://mixkit.co/license/#videoFree)。网页中保存了 1,421 帧轮廓距离、光流、低分辨率明暗与腕部、头部、腰部的轨迹。原始视频只用于离线提取动作。单机位拍摄保留了原舞者的动作视角，无法旋转到任意角度观察人物背面。

制作时依据每帧的肩胯方向调整衣身宽度，腰线收紧，袖口和裙摆保持舒展。手腕、头饰和衣褶使用同一组坐标，主舞与伴舞共用调整后的动作数据。

实时画面通过 WebGL 2 绘制。主舞的光点根据相邻帧的速度场移动，披帛沿着手腕轨迹伸展，飞散的星尘会延续离开衣料时的速度。换舞时，光点沿弧线汇入下一次起势。横屏播放时，音乐渐强会引来两位随舞的星影。

播放器分析 64 个频段。鼓点影响舞速和腾跃力度，中高频控制光点与披帛的亮度。快曲会增加旋舞的出现频率，舒缓曲目更常出现双绸舞。导入曲目的节拍由短时间内的鼓点间隔估算，舞序使用预先提取的动作片段。配乐沿用本地已有的《飞天引》《逐电》《听泉》。

## 开发与检查

使用支持 WebGL 2 和 DecompressionStream 的新版浏览器。安装依赖后，可在项目根目录执行以下命令。

```powershell
chcp 65001 > $null
$env:PYTHONUTF8 = '1'
$env:PYTHONIOENCODING = 'utf-8'
$env:PYTHONUNBUFFERED = '1'
[Console]::InputEncoding = [System.Text.UTF8Encoding]::new()
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new()
$OutputEncoding = [System.Text.UTF8Encoding]::new()
node .\node_modules\vite\bin\vite.js build
node --test tests\motion.test.js
python tests\browser.py
```

构建使用 package-lock.json，运行 npm ci 可安装前端依赖。浏览器测试使用 Python Playwright 和 Windows 版 Chrome，检查离线播放、本地文件、三段舞、切歌、全屏、触控与横竖屏布局。

### 重新提取舞姿

构建网页直接使用 motion 目录中的压缩数据。需要重新提取时，在 .review 文件夹中准备以下素材。

- 三个原始视频分别命名为 source-50887.mp4、source-43219.mp4、source-956.mp4。
- [Robust Video Matting](https://github.com/PeterL1n/RobustVideoMatting/releases/tag/v1.0.0) 的 MobileNetV3 FP32 ONNX 文件命名为 human.onnx。
- [MediaPipe Pose Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker) 的 Full 模型命名为 dance.task。

提取环境使用 NumPy、SciPy、OpenCV、ONNX Runtime 和 MediaPipe。依次执行 `python motion/track.py 50887 43219 956` 和 `python motion/bake.py`，然后重新构建网页。临时视频、模型和逐帧缓存保存在 .review 目录。

## 云海背景

使用 ImageGen 生成 [敦煌云海原画](src/sky.png)。原画提示词如下。

> Use case: stylized-concept artwork for a widescreen 16:9 music visualization. Make one cinematic wide 16:9 matte painting without characters. A breathtaking celestial night over a vast ocean of blue-lapis clouds above the ancient Buddhist cave temples of Dunhuang. Mid-air high viewpoint in a hidden realm. Broad OPEN dark NEGATIVE SPACE of deep blue-black with faint indigo and petrol blue nebula starlight over 65% of the entire center so that an animated performer can float there later. Frame the FAR LEFT and far right only with ornate, distant Chinese Tang dynasty temple towers and pagoda roofs, tiny swaying hanging golden bells and a few looped pearl strings right in the top outer corners, golden lamp-lit windows through the indigo mist. Glorious slowly rolling deep teal and indigo cloud banks along the BOTTOM QUARTER ONLY, thin intricate glowing golden contour lines on curling edges of stylized auspicious clouds in the style of ancient Chinese mineral pigment mural painting, specks of amber cinders in scattered clusters, hints of cinnabar and turquoise, delicate gilded strokes. Light gilding, graceful organic brushwork, luminous atmosphere and depth, dreamlike gorgeously detailed high budget historical fantasy concept art. Low key dark atmospheric exposure. The central sky must be clear, uncluttered, very dark, dense inky, no light source in center. No beam from above, no sun or moon, no silhouettes of people, no center object, no figure, no text, no typography, no symbols, no watermark, no frame or layout.
