# 月下霓裳

用支持 WebGL 2 的浏览器打开 [离线网页](./web/index.html)，按空格开始。音乐、舞姿和月夜背景都在同一个网页文件里。拖入本地音乐即可播放，音频分析在浏览器内完成。[有声预览](https://github.com/langyan1022/Spectrum/releases/download/v1.0.0/Moonlight.mp4) 展示《逐电》整首的科目三。

1. 想看独舞到群舞的变化，播放《流光引》，约五秒后两位舞者依次进场。在画面上轻点或按回车也可以邀请她们共舞。
2. 按右方向键播放《逐电》，从起势到收势连续跳约一分钟的科目三。拖动进度条可直接定位舞姿。
3. 按 H 隐藏或显示控件，F 切换全屏，M 切换静音。拖动画面旋转视角，用滚轮或双指缩放。双击或按 R 恢复视角。

## 音乐和动作

《流光引》《逐电》《扶摇》的速度依次为 100、134、96 BPM。前两首的合成乐谱在 [compose.py](./music/compose.py) 和 [pulse.py](./music/pulse.py) 中。《扶摇》沿用本地鲲鹏主题的原创配乐。

浏览器用 4096 点 FFT 计算 64 个频段的变化。低音重拍牵动重心和水面，中高频沿披帛和裙摆传播。舞步由连续几秒内的拍速、低音间隔、音符起音密度与强度共同决定。内置音乐采用创作时的拍速，本地文件依据实际鼓点估计。在无鼓声和节拍自由的音乐中，舞者会更多使用长袖和回旋。舞步名称描述动作风格，无法据此判断歌曲所属的流派。

星尘与光丝沿逐帧的舞姿轮廓和衣褶运动，披帛跟随手腕绕身。群舞采用错拍和换位。舒缓舞序共 164 拍，科目三共 134 拍。街舞可通过 `?dance=street` 单独打开。详见[舞序与素材](./MOTION.md)。

## 动捕资料存档

The data used in this project was obtained from [the CMU Graphics Lab Motion Capture Database](https://mocap.cs.cmu.edu/). The database was created with funding from NSF EIA-0196217.

保留的骨架动作测试采用 [CMU 各组动作资料](https://mocap.cs.cmu.edu/subjects.php) 中的 05_02、05_12、05_18、94_03、90_32、60_10。

如需重新处理动捕，请将上述六份 C3D 文件保留原文件名，放进本目录的 `.review` 文件夹。安装 ezc3d、NumPy 与 SciPy，运行 `python motion/prepare.py`。脚本读取三维标记点，平滑轨迹，每秒保留 30 帧，生成 [phrases.json](./motion/phrases.json)。重新合成配乐还需要 lameenc。

## 本地开发

使用 Node.js 24，在本目录执行 `npm ci`。运行 `npm run dev` 开发预览，`npm test` 检查舞序、光流、轨迹和队形，`npm run build` 重新生成单文件网页。

## 原画与提示词

[镜湖月夜](./src/lake.png) 由内置 imagegen 绘制，用作场景远景。舞者和水中倒影均由 WebGL 实时绘制。

<details><summary>背景提示词</summary>

Create a widescreen 16:9 panoramic cinematic background matte painting, an original poetic, breathtaking dark Chinese xianxia fantasy world at night. Landscape 2048x1152. A vast serene ink-blue mirror lake beneath an ENORMOUS detailed, softly luminescent pale jade full moon, perfectly centered on the vertical axis, the moon center at x=50%, y=30% from the TOP, its diameter 44% of the height, entire disk visible. The moon has intricate storm swirls, smoky smoky-blue craters, wisps of mist, delicate bright edges, softened by fine horizontal thin ink clouds. The disk is medium brightness with a cool dusky teal center to contrast with a dancer that will be added later. Tiny glints of stars. A deep blue night palette with hints of petrol teal, smoky mauve, gold. Layered jagged Chinese karst silhouettes fading into atmospheric blue haze along the horizon at 64% from the top. At extreme left and right edges (outermost 13%) intricate tiny ancient Chinese palace pavilions with dark flying eaves, minuscule warm amber lanterns, pine trees, pale wisps of wisteria, quiet slumbering mountains; empty open water in the middle. Dark tranquil water fills the bottom 36%, reflects the distant amber lantern lights and an understated vertical moonbeam in broken dark silver ripples, darkening toward the bottom edge. Quiet negative space, ethereal, beautiful moody light, an exquisite realistic digital painting, breathtaking detail, exquisite Chinese fine brushwork meets dark film concept art, polished game cinematic. Only scenery, no people, no stage, no boats, no silhouette in the middle, no decorations, no giant flowers, no foreground objects, no text, no writing, no calligraphy, no layout, no borders.

</details>

<details><summary>独立的造型研究资料</summary>

[人物造型参考](../../originals/exec-11079def-7422-49b5-80d6-c69e6e050686.png) 保存在原画目录，未载入网页。内置 imagegen 使用了以下提示词。

Generate one SQUARE professional 3D character look-development facial reference map. A single original extremely beautiful ethereal adult Chinese woman, age 28, an elegant classical Chinese Tang court celestial dancer, in the sophisticated painterly semi-realistic style of a high-budget Chinese fantasy cinematic animation. Very symmetrical, EXACT straight-on front view, neutral head angle, graceful long delicately tapered almond eyes with dark lashes and delicate dark eyeliner, slightly lowered eyelids, silky elegant long eyebrows, dark brown irises, a speck of warm gold reflected in both eyes, serene expression with the slightest smile, small rose vermilion lips, slender defined straight nose, porcelain luminous pale peach complexion, pale blush and a tiny exquisite red and gold three-petal huadian ornament painted in the middle of her forehead. Shining raven black hair completely pulled back away from the face, both temples exposed, no stray hair on face, small gold earrings. Head fills the whole square image, tightly cropped just above the hairline and just below the tip of the chin. Ears visible both sides. Entire oval face unobstructed, face centered exactly. Even neutral diffuse ambient frontal lighting, soft sculpted skin and delicate cinematic details, no strong directional light, flat black backdrop. No head tilt, no model sheet, no line art, no guide lines, no grids, no text, no border, no logos, no shoulders or body. A single frontal face.

</details>
