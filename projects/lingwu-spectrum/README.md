# 流光三叠

[在线体验](https://langyan1022.github.io/Spectrum/#lingwu/auto) · [打开离线版](../../index.html#lingwu/auto)。使用支持 WebGL 2 和 H.264 的 Chrome 或 Edge 打开，按空格播放。将自己的音乐拖入页面即可重新编舞。

| 舞段 | 原片帧率 | 画面帧数 | 动作 |
| --- | --- | --- | --- |
| 白狐引 | 24 | 362 | 白狐起舞、回身、展袖 |
| 三姝行 | 24 | 361 | 三人同舞，分别追踪衣摆和水面接触点 |
| 紫罗扇 | 30 | 6,572 | 独舞、持扇、俯身、举扇收势 |

## 随乐

默认使用《紫罗扇》的整首配乐，约 3 分 38 秒。播放器会在本地分析旋律走向、鼓点、音色和强弱变化，为各个乐段选择舞蹈。进度条上，粉金代表白狐引，青蓝代表三姝行，紫色代表紫罗扇。按 O 或拖入自己的音乐，可以按新曲目重新编排。曲调平缓时，同一支舞可以贯穿全曲。

白狐引和三姝行会根据乐段长度略微调整速度，尽量从起势跳到收势。紫罗扇再次出场时接着上次的动作继续。

换舞时，裙摆和水袖散成漫天光点，沿着金、青、紫三股光流汇入下一支舞。光点按乐句前后的重音分批聚散，脚下的水纹随舞者归来。播放默认配乐，点击进度条跳到第 52 秒，就能看到扇舞变成三人舞。播放中手动选舞也有这段过渡，暂停时选舞可以直接查看新舞姿。

## 在万象声境中播放

打开 [万象声境 · 流光三叠](../../index.html#lingwu/auto)，也可以在万象中按 T 选择「新作」的第一项。播放音乐后再切换主题，万象会保持当前曲目和进度，在相应的乐段接续舞姿。点击舞台或按回车触发花雨。

万象的主题设置可切换「随乐」「白狐引」「三姝行」「紫罗扇」，也可单独播放配乐《紫罗扇》。按 L 打开万象的播放列表，左右方向键选择上一首或下一首。

在 Spectrum 根目录运行 `node build.mjs lingwu` 更新离线版的舞台、配乐和播放器。运行 `node build.mjs --pages` 构建网站。两者都使用 `media/stage` 中的静音纹理、动作坐标和 `media/theme.m4a` 配乐。纹理记录剪影、简化衣纹和光流，头部使用剪影亮度。原始视频和带有各自音轨的中间文件保存在制作端。

## 制作端独立版

备有原片时可以在本机生成独立版 `流光三叠.html`。点击「原舞连播」可按原速依次欣赏三支舞及各自的原声，一轮约 4 分 9 秒。第三段的舞姿持续到第 6,491 帧，原片余下 81 帧是平台片尾。这里在原声上保留末帧舞姿，随后散成星尘。

- 按空格播放或暂停，左右方向键切换乐段，拖动进度条可查看对应的舞姿。
- 按数字 1、2、3 手动选舞，按 A 回到随乐。使用自己导入的音乐时，手动选舞保留配乐和播放进度。点击「恢复原声」可还原配乐。
- 在随乐模式按 L 开始原舞连播。手动模式下，按 L 切换三舞连播和单舞循环，左右方向键切换舞蹈。
- 按回车或轻点画面触发花雨。滚轮缩放，双击复位。F 切换全屏，H 隐藏或显示控件，M 静音。

## 本地构建

在本目录运行 `node build.mjs`，复用相邻 yue-spectrum 项目的 Vite 和 vite-plugin-singlefile。开发预览使用 `node build.mjs --dev`，仅在 `.review/build` 生成测试文件使用 `node build.mjs --check`。

重新提取舞姿时，按文件名排序读取 `originals/跳舞video` 中的三个 MP4，使用相邻 feitian-spectrum 项目已有的 Python 环境和本地模型。依次运行以下命令。

```powershell
chcp 65001 > $null
$env:PYTHONUTF8 = '1'
$env:PYTHONIOENCODING = 'utf-8'
$env:PYTHONUNBUFFERED = '1'
[Console]::InputEncoding = [System.Text.UTF8Encoding]::new()
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new()
$OutputEncoding = [System.Text.UTF8Encoding]::new()
$python = '../feitian-spectrum/.review/env/Scripts/python.exe'
& $python motion/mattes.py 6 0 1 2
& $python motion/bake.py 0 1 2
& $python motion/heads.py 0 1 2
& $python motion/outline.py
& $python motion/contacts.py
& $python motion/stage.py
node build.mjs
```

每帧以透明度、衣纹和光流驱动 WebGL 粒子。头部只显示剪影和星尘，衣纹仅在头部以外取样。画面数据和原声用同一媒体时间线播放。
