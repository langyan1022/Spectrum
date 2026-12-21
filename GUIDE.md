# 万象声境使用指南

[返回动态画廊](./README.md) · [在线体验](https://langyan1022.github.io/Spectrum/) · [直达天门洞开](https://langyan1022.github.io/Spectrum/#heaven) · [下载最新版](https://github.com/langyan1022/Spectrum/archive/refs/heads/main.zip) · [浏览全部配乐演示](https://github.com/langyan1022/Spectrum/releases/tag/v1.0.0)

下文的 HTML 链接供下载项目后在本地使用。在线选景请点击[动态画廊](./README.md)中的预览图。

在线版按需加载音乐和场景。按空格播放，按 T 选择主题。把本地音乐拖入页面即可播放，音频只在浏览器中分析。

离线版解压后用 Chrome 或 Edge 打开 `Spectrum-main/index.html`。两种版本都需要 WebGL 2，请开启浏览器图形加速。

已经克隆仓库时，可以直接打开根目录的 [index.html](./index.html)。复制播放器到别处时，请将 `index.html` 和整个 `assets` 文件夹放在一起。

共 43 个主题、18 首内置配乐。[观看《飞天引》66 秒八景实录](https://github.com/langyan1022/Spectrum/releases/download/v1.0.0/Spirits.mp4) · [查看全部主题](./README.md)

## 星际远征

![星际远征十个主题的播放器选景画面](./previews/星际远征.jpg)

打开 [文明远征](./文明远征.html)，按空格播放《星汉无垠》，按 H 隐藏控件。按 T 查看十个主题，或用 `[` 和 `]` 在这一组里切换，音乐会继续播放。按回车或轻点画面可以主动触发一次场景动作。想回到其他主题，按 T 选「全部」。

| 主题 | 画面随音乐的变化 |
| --- | --- |
| [文明远征](./index.html#odyssey) | 地表亮灯，引擎点火。乘电梯冲出云海，掠过空间站，穿过月球碎屑，随地球驶入银河。 |
| [J-20C · 长空破晓](./J20C.html) | 双发尾焰随低音拉长。迎面掠镜后，翼尖涡流在云海上方画出桶滚、倒转和跃升的轨迹。 |
| [万座引擎 · 地球启航](./index.html#engines) | 七组支腿依次亮起，24 道副喷流汇向主束，镜头拉远时万座引擎同时点火 |
| [木星引潮 · 引力深渊](./index.html#jupiter) | 蓝色粒子流从地球卷入木星大红斑，强拍在风眼激起一圈金色冲击波 |
| [领航员 · 星环交响](./index.html#navigator) | 雷达转向，信号从馈源扫过反射面。两对环舱反向旋转，64 组舷灯逐段点亮 |
| [冰封纪元 · 地脉觉醒](./index.html#frost) | 低音照亮脚下的冰缝，发动机顶开冰层，掀起一圈碎冰 |
| [太空电梯 · 直抵苍穹](./index.html#elevator) | 九厢沿缆索错身而过，频谱从四角升起。穿越中段，探看顶端配重，最后在方舟船坞锁定。 |
| [月球危机 · 星陨天倾](./index.html#luna) | 月面发动机点火，震波沿月壳扩散。碎石掠过镜头，绕地球成环 |
| [数字生命 · 意识重构](./index.html#memory) | 64 对碱基随频谱闪烁。强拍拆开双螺旋，光点在空中织成一枚指纹 |
| [全球重启 · 文明脉冲](./index.html#relay) | 64 条海缆接入中继站，信号升入轨道，卫星和城市接力亮起 |

《文明远征》把一首歌分成一段连续航程。三次转场优先对准乐曲的强段，其次在附近找明显起音。拖动进度条能直接定位到相应章节。缺少清晰的起音或文件大于 48 MiB 时，转场按歌曲时长分配，粒子仍跟随实时频谱。

打开 [太空电梯](./太空电梯.html)，按空格播放《扶摇》。全程约 84 秒。约 8 秒点火，26 秒可见多厢交会，38 秒穿越中段，58 秒沿天缆望向配重。约 69 秒靠近船坞，四角锁定后绿灯亮起，镜头拉远看方舟全景。按 H 可隐藏控件，拖动彩色波形可以回到任意一段。换曲后各段时长会随曲长和重音重新安排。

主轿厢四个抱索器各显示 16 段频谱。其余八部轿厢各取八段，频段能量影响交会时的相对速度、导向灯和喷流。入坞时喷流收束，环形船坞接替轿厢显示频谱。

打开 [J-20C](./J20C.html)，按空格播放《逐电》。约 13、27、42、52 秒依次是迎面掠镜、穿云桶滚、半滚倒转、跃升回转。按回车也可以依次触发这些动作。彩色波形标出四段动作，播放或暂停时都可以拖入其中一段查看。机身从前向后读取 64 个频段，左右机翼各有 32 道光迹，声音越强，光迹从前缘向后伸得越远。翼尖涡流保留刚刚飞过的路径。

想近看机械结构，可以直接打开 [万座引擎](./万座引擎.html)、[太空电梯](./太空电梯.html) 或 [领航员](./领航员.html)。拖动画面环视，滚轮或双指缩放，双击复位。试着从上方看引擎，按回车观察 21 枚喷口外瓣打开。

十个主题共用一个按需加载的 WebGL 2 场景包。《文明远征》在入场时提前编译后续镜头的着色器，减少转场停顿。地球表面的经纬坐标同时决定岸线、夜灯、线路和引擎位置。地球和月球使用静态纹理，云层、气辉、喷流和碎石由程序绘制。[素材来源与处理方式](./projects/wonders-spectrum/CREDITS.md)

## 新作

![八个灵兽主题预览](./previews/Spirits.jpg)

打开 [四象归元](./四象归元.html)，按空格播放《万里风雷》。开场二十八宿点亮，光点从四组星宿中飞出，聚成四象。月面自转，月轮沿弧线移动。按 H 隐藏控件，拖动画面，可以从侧面看白虎展翼、收腰和落爪时的水花。

白虎的步态取自[迈布里奇的连续摄影](https://commons.wikimedia.org/wiki/File:Tigress_walking_1884~1886.gif)和国际爱护动物基金会（IFAW）的[东北虎放归影像](https://commons.wikimedia.org/wiki/File:Tiger_Release_in_Far_East_Russia.webm)（[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)）。从中量取轮廓与前掌伸展幅度，简化成关键帧。白虎的体态与虎纹来自 Amil 的 [Running Tiger](https://sketchfab.com/3d-models/running-tiger-fc2c7fd74dd04e39935803b884c77258)（[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)）。程序按落爪的位置反推肩、肘和腕，带动躯干上的星尘、银翼与水面倒影。

留意水面上的两道身影。白虎由银色光丝和星点勾出，从收腹、蹬水到腾跃，前后爪依次落水。玄武划动四鳍，蛇身沿甲缘绕起，与白虎交错时会一同潜入水下。拖动视角，还能看清龙须、虎鬃、冠羽和甲纹在转向时留下的光丝。

月心是北极和四辅，四周按[四象与二十八宿的对应关系](https://gj.scu.edu.cn/info/1028/1402.htm)绘制示意星图。每组七宿分享 16 个频段，每宿读取其中两到三个频段。图中星位经过艺术化编排。白虎卷尾展翼的造型参考了西安秦砖汉瓦博物馆的[汉代四神瓦当](https://www.qzhwbwg.com/sswd)。

| 画面方位 | 神兽 | 七宿 | 频段（从低到高） |
| --- | --- | --- | --- |
| 上方 · 北 | 玄武 | 斗、牛、女、虚、危、室、壁 | 1–16 |
| 右方 · 西 | 白虎 | 奎、娄、胃、昴、毕、觜、参 | 17–32 |
| 左方 · 东 | 青龙 | 角、亢、氐、房、心、尾、箕 | 33–48 |
| 下方 · 南 | 朱雀 | 井、鬼、柳、星、张、翼、轸 | 49–64 |

约在 14.2 秒、23.6 秒和 37.7 秒，四象身上散出的星尘汇入月心，随重拍向外迸发。换曲后，播放器会重新分析乐曲的强弱变化。按回车或轻点画面也能触发归元。

按 T 打开「新作」，选择 [流光三叠](./index.html#lingwu/auto)，也可以直接[在线体验](https://langyan1022.github.io/Spectrum/#lingwu/auto)。默认播放《紫罗扇》配乐。拖入自己的歌曲或从其他主题切换过来，舞蹈会跟随当前音乐。粉金、青蓝、紫色波形分别代表白狐引、三姝行、紫罗扇。在主题设置里可以固定一支舞，按回车触发花雨。

打开 [天门洞开](./index.html#heaven)，按空格播放《日出东溟》。南天门平时紧闭，双门随乐句逐渐开启，约在 16.4 秒、38.3 秒和 60.1 秒完全打开。镜头沿御道穿过云海，跟随仙鹤升至凌霄宝殿前。飞行时按空格可以停下来查看殿群。按回车或轻点画面可以主动登天。[观看 30 秒配乐实录](https://github.com/langyan1022/Spectrum/releases/download/v1.0.0/Heaven.mp4) · [观看穿门动图](./previews/HeavenFlight.webp)

打开 [青丘九尾](./index.html#fox)，按空格播放《流光引》。灵狐在云海间疾跑，脚掌触云时带起火星。约在 9.7 秒和 28.9 秒，两次追月分别从不同方向掠过镜头。按回车或轻点画面也能触发追月。[观看 34 秒配乐实录](https://github.com/langyan1022/Spectrum/releases/download/v1.0.0/Fox.mp4) · [观看追月动图](./previews/FoxLeap.webp) · [查看连续画面](./previews/FoxFlight.jpg)

打开 [孔雀明王](./index.html#peacock)，按空格播放《飞天引》。平时尾羽收拢，节拍渐强时逐步抬起，约在 13.4 秒、31.2 秒和 49 秒时快速开屏。换曲后会根据新曲的强弱变化重新安排。也可以直接观看 [22 秒自动开屏实录](https://github.com/langyan1022/Spectrum/releases/download/v1.0.0/Peacock.mp4)。

按 T 选择「新作」，用方括号键在分组内循环。按 F 全屏，按 H 隐藏控件。回到「全部」可浏览完整列表。

| 主题 | 随音乐变化的画面 | 按回车或轻点画面 |
| --- | --- | --- |
| [四象归元](./index.html#sixiang) | 青龙绕月、白虎振翼、朱雀凌云、玄武分浪，二十八宿与月蚀金边响应 64 个频段 | 星尘汇入月心，白虎跃出水面 |
| [孔雀明王](./index.html#peacock) | 五层共 218 根翎羽，羽眼按 64 个频段错开响应。持续音改变大小和颜色，起音点亮外圈 | 快速开屏，羽眼向外释放星光 |
| [青丘九尾](./index.html#fox) | 九条尾巴分别响应九组频段，疾跑时向后收拢，腾跃时舒展。火星沿着尾尖的轨迹飘散 | 纵身逐月，月光渐隐，九尾依次燃起金色狐火 |
| [天门洞开](./index.html#heaven) | 频谱点亮云阶与门柱，金印随双门分开，强拍时天门大开，殿宇灯火依次点亮 | 穿过南天门，飞越云海，俯瞰天宫 |
| [天河倒悬](./index.html#falls) | 星尘从天际汇入深蓝色的浪潮 | 浪峰从镜头上方卷过 |
| [水墨江山](./index.html#ink) | 墨点在宣纸上聚成山峦、松林与飞鸟，红帆沿江而行 | 贴着江面穿过山峡 |
| [九天编钟](./index.html#bells) | 三层编钟分别响应 64 个频段，钟身摇动，光晕渐弱 | 金色钟波由中央传向两侧 |
| [天地棋局](./index.html#weiqi) | 蓝金星子在十九路棋盘上交锋，随乐声提子 | 棋盘化为旋转的双星 |
| [风暴之眼](./index.html#vortex) | 云墙、闪电与火星随低音卷成漏斗 | 进入风眼，中央星光短暂停留后向外迸发 |

这些场景的主体由空间中的粒子和光丝组成。播放器分析音乐的强弱变化，提前开始蓄势，让动作最明显的时刻尽量跟上重拍。系统开启「减少动态效果」后，可以按回车主动触发。四象归元和风暴之眼包含闪光。录制演示时，部分动作通过互动按钮触发。

## 奇观

按 T 选择「奇观 8」。[观看《万马踏云》24 秒实录](https://github.com/langyan1022/Spectrum/releases/download/v1.0.0/Stampede.mp4) · [观看《天劫与星尘》四个主题的演示](https://github.com/langyan1022/Spectrum/releases/download/v1.0.0/Tempest.mp4) · [观看 65 秒配乐预览](https://github.com/langyan1022/Spectrum/releases/download/v1.0.0/Wonders.mp4) · [查看八个主题](./previews/Wonders.jpg)

| 主题 | 随音乐变化的画面 | 按回车或轻点画面 |
| --- | --- | --- |
| [天劫 · 雷海开天](./index.html#storm) | 雷云随鼓点向中心聚集，高潮时主雷与两侧雷幕同时放电，余波穿过河谷 | 加速聚云，万雷齐发 |
| [万马踏云](./index.html#herd) | 蓝金色马群踏着云海由远及近，随鼓点加速，高潮时分向两侧冲过镜头 | 发起奔袭，再按一次加快冲锋 |
| [长安 · 万家灯火](./index.html#changan) | 沿河穿桥，灯火、飞灯和烟花映入随低音起伏的水面 | 三组焰火依次升空 |
| [深海鲸歌](./index.html#abyss) | 鲸身和尾鳍摆动，鱼群环游，水母随水流起伏 | 鲸鱼转身跃起，鱼群向外让开 |
| [庄周梦蝶](./index.html#dream) | 蝶群在巨蝶、花朵、树与星河之间飞舞 | 切换到下一种队形 |
| [佛光 · 万法归一](./index.html#lotus) | 金色光点沿衣纹升起，五层莲瓣以透光脉络描出轮廓 | 莲瓣从内向外依次绽放 |
| [机械神域](./index.html#forge) | 光点勾出齿轮和轮辐，64 个频段驱动外圈，核心的粒子沿交错的轨道流动 | 机械花张开，能量核心加速 |
| [地心脉动](./index.html#magma) | 地表随低音震动，熔岩沿山脊流动，火星随高频飞散 | 火山喷发，镜头推近火山口 |

拖动画面改变视角，滚轮或双指缩放，双击或按 R 复位。打开右上角设置可调节频谱响应与运动速度。播放器比较当前音量与最近几秒的起伏，强拍可以自动引发大动作。两次大动作之间留出缓冲时间。梦蝶随音乐强弱与节奏连续变换，轻点可提前换形。

在「天劫」打开《临界》，播放约 11.5 秒可看到第一轮群雷。按回车可加速聚云，蓄势期间再次按回车可以立即引雷。系统开启「减少动态效果」时，自动群雷和镜头震动会关闭。雷电效果亮度较高。

在「万马踏云」播放《剑鸣云海》，约 17.9 秒时两匹领马分别从镜头左右经过。各排马匹靠近时，风声向相应一侧移动。可在主题设置中单独调节「掠风声」，调至零只播放原曲。系统开启「减少动态效果」时，可按回车手动发起奔袭。

播放器在本机计算波形时，同时分析低频、总体音量、瞬态与前后乐句的强弱变化，估计适合群雷和奔袭的时间。超过 48 MiB 的本地文件采用实时频谱和强拍触发。音乐的情绪高潮与响度峰值可能有差异。

八个场景按需载入，复用已有的内置配乐。场景源码在 [wonders-spectrum](./projects/wonders-spectrum/src/)，马匹的奔跑动画和佛像扫描见 [素材说明](./projects/wonders-spectrum/CREDITS.md)。长安采用唐风楼阁和灯会意象。

## 操作

1. 点击顶部主题名或按 T 选景。首次播放前，切换主题会选中对应配乐。开始播放或拖动进度条后，切换主题会保留曲目、进度和播放状态。
2. 向页面拖入音乐，或点击底部文件夹按钮。导入的音乐仅在本机播放，关闭页面后清空。点曲名或按 L 打开播放列表。
3. 点击右上角调节按钮查看当前主题的配色、舞种、核心和配乐。点星光按钮或按回车触发互动。按 R 恢复视角。

| 操作 | 按键 |
| --- | --- |
| 切换主题 | [ 和 ] |
| 播放或暂停 | 空格 |
| 切换曲目 | ← 和 → |
| 单独静音 | M |
| 全屏 | F |
| 隐藏或显示控件 | H |
| 关闭选项、取消卦象选择 | Esc |

## 主题和原版网页

| 主题 | 在合并页体验 | 原版文件 |
| --- | --- | --- |
| [银河 · 星系漩涡](./index.html#galaxy) | 日冕、冰潮、绛紫，穿过黑洞周围的星尘 | [Orbitone](./projects/galaxy-spectrum/index.html) |
| [星团潮汐](./index.html#tides) | 主星系和两侧伴星系，暮光、冰潮、余烬 | [星团潮汐](./projects/galaxy-spectrum/.review/refactor/original.html) |
| [正无穷 · 灵气](./index.html#aura/binary)、[正无穷 · 光束](./index.html#beam/binary) | 双星、太极、交织、棱晶、大脑，按 O 环绕 | [灵气](./projects/infinity-spectrum/web/aura.html) · [光束](./projects/infinity-spectrum/web/beam.html) |
| [龙凤和鸣](./index.html#dragon) | 龙凤追逐、五爪金龙、浴火凤凰，可调龙吟凤鸣音量 | [龙凤](./projects/dragon-phoenix/web/index.html) |
| [太极玄音](./index.html#taiji) | 选择八卦和六十四卦，按上下方向键逐卦查看 | [太极](./projects/taiji-spectrum/web/index.html) |
| [万剑归宗](./index.html#jian) | 万剑齐发 | [剑阵](./projects/jian-spectrum/web/index.html) |
| [北冥鲲鹏](./index.html#kunpeng) | 破海与回潜 | [鲲鹏](./projects/kunpeng-spectrum/web/index.html) |
| [扶桑神树](./index.html#fusang)、[时空奇点](./index.html#void)、[九天玄乐](./index.html#dunhuang)、[浑天星斗](./index.html#huntian) | 万枝化蝶、双极喷流、千瓣盛放、星宿合璧 | [四境天音](./projects/siyu-spectrum/web/index.html) |
| [霓裳飞天](./index.html#feitian) | 按回车换舞 | [飞天](./projects/feitian-spectrum/web/index.html) |
| [月下霓裳](./index.html#yue)、[水月之灵](./index.html#shui) | 跟随音乐、科目三、街舞，按回车邀请共舞 | [月下](./projects/yue-spectrum/web/index.html) · [水月](./projects/shui-spectrum/web/index.html) |

直接打开 [月下霓裳 · 科目三](./index.html#yue/modern) 或 [水月之灵 · 科目三](./index.html#shui/modern)，按空格播放《逐电》。也可以在主题设置里选中「科目三」，点击「播放《逐电》」。进度条对应整支舞的动作。

## 文件

- `projects` 包含各主题工程、配乐、动作数据和测试。银河的两版源码、星点数据和内置配乐位于 `projects/galaxy-spectrum/.review`。流光三叠位于 `projects/lingwu-spectrum`。
- `originals` 保存 19 张原画。`previews` 保存银河预览、合并页截图和动图。MP4 配乐演示可从 [GitHub Release](https://github.com/langyan1022/Spectrum/releases/tag/v1.0.0) 单独下载。
- `src` 是合并页源码。`assets` 包含播放器、按需载入的场景、缩略图和样式。合并页共用一个音频播放器。切换后会释放上一场景的图形资源。

## 重新构建

网页版通过 [GitHub Pages 工作流](./.github/workflows/pages.yml) 自动发布。使用 Node.js 24 在根目录执行 `npm ci --prefix projects/yue-spectrum` 和 `node build.mjs --pages`，再运行 `python -m http.server 8734 --bind 127.0.0.1 --directory dist`，访问 [网页版预览](http://127.0.0.1:8734/Spectrum/)。网页只使用 `dist/Spectrum` 内的文件。

重新构建离线合并页需要 Node.js 24 和 npm。首次克隆后，在仓库根目录用 PowerShell 安装各项目的依赖并构建。

```powershell
foreach ($lock in Get-ChildItem -File -Path projects/*/package-lock.json) {
    npm ci --prefix $lock.Directory.FullName
    if ($LASTEXITCODE) { throw $lock.Directory.Name }
}
node build.mjs
```

单独构建可以运行 `node build.mjs galaxy tides player`。原项目已发布的独立 HTML 保持原样。

更新「星际远征」时运行 `node build.mjs expedition player`。十个主题共用 `assets/expedition.js`。播放器只在进入这组场景时载入它。

更新「流光三叠」时运行 `node build.mjs lingwu`。舞台根据音乐拍点安排舞段，从[动作曲线](./projects/lingwu-spectrum/README.md)实时绘制舞姿和衣纹，再经 WebGL 化成星尘。更新「四象归元」等其余「新作」主题时运行 `node build.mjs player`，封面、场景和共用的 Three.js 会一起打包到 `assets/player.js`。

更新「奇观」时运行 `node build.mjs storm herd changan abyss dream lotus forge magma player`。这些场景共用四境天音的 Three.js 和渲染模块。第一次构建或增加独立场景文件后，请重新启动本机预览服务。

运行 `node serve.mjs` 可以通过 [本机预览](http://127.0.0.1:8733/) 访问。需要同时提供早期独立网页的本机地址时，使用 `node serve.mjs --legacy`。所有地址仅监听本机。
