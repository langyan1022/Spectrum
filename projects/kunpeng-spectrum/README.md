# 北冥 · 鲲鹏九天

使用支持 WebGL 2 的浏览器打开 [独立网页](web/index.html)，按空格播放《扶摇》。第 5 秒左右巨鲲开始迎面游来，约第 8 秒展开双翼，约第 20 秒潜回海中。[25 秒有声预览](https://github.com/langyan1022/Spectrum/releases/download/v1.0.0/Kunpeng.mp4)

## 操作

1. 点击右上方的文件夹或将本地音乐拖入页面。音乐和场景都在浏览器里处理，关闭网页即清空导入的曲目。
2. 轻触画面或按回车可提前破海或回潜。转身期间会保持动作连贯。拖动画面旋转视角，滚轮或双指缩放。双击或按 R 恢复视角。
3. 按 F 切换全屏，H 切换控件，M 切换静音。左右方向键切歌。全屏静置三秒，控件自动隐去。

## 从鳞到羽

鲲的身体、胸鳍、尾鳍和鹏的翅膀使用同一组三维曲面。摆动沿脊线传到尾端。两侧的 64 片发光鳞纹展开为左右各 32 根主翎，分别读取 Web Audio 的 64 个频段。另有肩羽、颈羽和尾羽随姿态摆动。低音加快摆尾或振翅，中音让纹饰明亮，高音带动鱼群和星尘。

破海时，星尘从两翼向外散开，羽脉透出云海。鹏先向左侧滑翔，再从镜头前横穿，转身飞向远山，沿弧线回到近景。每根主翎都记录途中的位置、振翅角度和频段强度，转弯时可以看见光丝沿原来的航线逐渐消散。

网页依据乐声持续时间、低音重拍和强度变化选择破海时机。平缓的音乐也能经过蓄势化鹏。音乐变轻或飞行约 13 秒后，鹏俯冲回海。开启系统的减少动态效果选项可以减缓摆动并缩短近景移动距离。

## 配乐与构建

《扶摇》是为这幅场景编写的 84 秒原创合成曲。箫声、鲸歌、鼓声和海浪均由 [compose.py](music/compose.py) 合成，需要 NumPy、SciPy 与 lameenc。第二首《剑鸣云海》来自《万剑归宗》。配乐、四张场景原画、Three.js 和着色器都嵌入单个 HTML，可直接离线使用。

使用 Node.js 22，在项目目录依次运行 `npm ci`、`npm test`、`npm run build`。入口为 `web/index.html`，开发预览可用 `npm run dev`。

## 场景原画

四张远景通过内置 imagegen 生成。两张竖版分别以对应的横版为参考。以下为各图的完整生成提示词。

### [北冥深海横版](src/deep.png)

One majestic cinematic underwater matte environment for an original ancient Chinese fantasy, ultra-wide 16:9 landscape. Immersed in an impossibly deep sapphire blue ocean, looking horizontally through a vast dark empty canyon just beneath the water surface. At the very top edge, a breathtaking luminous liquid-silver turquoise ocean ceiling with rippling caustics, a sun hidden behind the water, and long delicate shafts of light streaming diagonally down from the upper left. The entire CENTRAL 70 percent is very dark open clean negative space fading from inky ultramarine to blackened petrol blue for a luminous 3D creature that will be added later. At both far edges only, shadowy submerged monumental needle-like karst mountains evoking ancient Chinese shan shui painting, one tiny, abandoned underwater multi-tiered pagoda on a ledge at far left, ruined roofs, tiny gold glimmers, silhouettes of swaying kelp, fine glimmering sparse bioluminescent warm gold coral fans at the lower corners. Gorgeous intricate detailed photorealistic concept art, volumetric perspective, tranquil, black dark bottom, deep tonal contrast. No animals, no whale, no fish, no people, no central subject, no text, no typography, no calligraphy, no UI. Single environment, horizontal frame, 2048x1152.

### [日出云海横版](src/wind.png)

Widescreen cinematic 16:9 environment matte painting 2048x1152, spectacular ancient Chinese celestial realm seen from far above an infinitely rich rolling sea of clouds at sunrise. Sky is ink indigo, teal blue and a gorgeous orange gold on the distant eastern horizon. Inspired by classical Chinese landscape ink paintings and the most intricately detailed xianxia film production art. A thin blaze of golden sunlight at 69 percent frame height on the distant horizon, just right of center, light on rippling cloud tops below. Dark silhouette layers of very elegant soaring sharp mountain peaks ONLY on far left and right edges, bristlecone pine silhouettes, a few tiny Chinese rooftops and narrow silver waterfalls tumbling into the clouds. Very distant mountains dissolve into mist. Black peacock blue sweeping clouds at upper corners touched by delicate coral-colored warm edges. The entire center upper 60 percent of the picture must be unoccupied spacious and mostly dark teal blue twilight sky, faint distant stars. Rich atmospheric film lighting, radiant details, dynamic huge sense of scale, spectacular sweeping brush strokes. Rich dark foreground, subtle. No objects in the center. No birds, whale, animals, people, lettering, calligraphy, characters, writing, borders or logo. Environment only.

### [北冥深海竖版](src/deep-tall.png)

Recompose the reference environment as a cinematic tall 9:16 portrait smartphone wallpaper. Faithful to the same xianxia ink Chinese karst rock canyon, underwater light and deep dark rich colors, with majestic turquoise rippling caustics on the water ceiling, long cyan sunlight shafts. Frame this picture with the tiny ancient Chinese pagoda and steep vertical eroded rocks and softly glowing gold branching coral at the lower left from 64% down, and kelp and dark karst peaks at the right edge below 65% height. The middle 40% height of this vertical picture MUST be clean very dark open navy blue water, immense sense of scale. Let that dark blue be the focus, with fine swirling trails of luminescent plankton in the distance only in the top and bottom third, fading to dark at bottom. No animals of any kind, no whale, no fish, no people, no text, no interface. 1152x2048 vertical full bleed.

### [日出云海竖版](src/wind-tall.png)

Recompose this image as a tall portrait 9:16 cinematic background plate. A heavenly ancient China at sunrise. Match the image's tones and lush rich painterly realism. Concentrate the sharp spiky mountain peaks and golden orange sunrise over the sea of clouds at the bottom third of this very tall composition. A tiny black temple on a lonely lower right peak. Upper third dark teal with huge dramatic clouds kissed by dawn orange along the two upper edges, sweeping inwards as graceful wisps, but reserve the ENTIRE middle third as open dark cyan twilight sky with faint stars, plenty of space, no distractions. Bottom edge deep ink black. No animals, birds, text, people or logo. 1152x2048 full bleed vertically oriented.
