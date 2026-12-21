# 三维素材

- [Horse](https://poly.pizza/m/qvTrSG9pZF)，Quaternius，CC0。原文件保存在 `art/steed.glb`。万马踏云采样了 Gallop 动画、网格位置和鬃毛分区。
- [Seated Buddha, date unknown](https://zenodo.org/records/10337923)，Minneapolis Institute of Art / artsmia，CC0，源自 Objaverse 1.0。原文件保存在 `art/seated.glb`。万法归一使用其三维表面和法线。

模型已经随场景打包，离线播放时不需要访问素材网站。

## 四象归元

- Amil（francescolima74），[Running Tiger](https://sketchfab.com/3d-models/running-tiger-fc2c7fd74dd04e39935803b884c77258)，[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。用 [baihu.mjs](./tools/baihu.mjs) 提取中立体态、关节位置、蒙皮权重与纹理坐标，将毛纹压成四级明暗，生成 [feline.txt](./src/guardians/feline.txt)。重新编排步态和腾跃，改用星尘、银翼和水面倒影绘制。没有使用原作的动画片段。

- Eadweard Muybridge，[Tigress walking](https://commons.wikimedia.org/wiki/File:Tigress_walking_1884~1886.gif)，公有领域。以地面为基准，采样 12 帧的肩、背、腰腹轮廓，换算成相对高度。
- International Fund for Animal Welfare（IFAW），[Tiger Release in Far East Russia](https://commons.wikimedia.org/wiki/File:Tiger_Release_in_Far_East_Russia.webm)，[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)。取约 51.15 至 52.72 秒的跳跃作为参考，量取前掌相对肩部的前伸幅度，简化、归一化后在 [stride.js](./src/guardians/stride.js) 里插值。遮挡处、转弯、踏水和翼展由程序补全。播放器不包含原视频。

## 星际远征

- 《J-20C · 长空破晓》的几何来自作者提供的 `J20C_Editable_20261024_Eevee_Final_v03.blend`。在 Blender 中用 [extract-eevee.py](./tools/extract-eevee.py) 提取外形和分件，再由 [pack-eevee.py](./tools/pack-eevee.py) 过滤内构、合并顶点，导出[网页模型](./src/expedition/eevee.txt)。机型名称沿用原工程，舵面偏转和飞行轨迹按音乐编排。
- 《太空电梯》根据机核的[美术设定](https://www.gcores.com/articles/161691)和[分镜设计](https://www.gcores.com/articles/164591)采用九厢、216 根缆绳。程序按每厢四角、每角六股组织缆索。轿厢比例由图稿估算，三组车位、镜头路径、频谱映射和距离压缩为本作编排。顶端配重位于空间站上方，轿厢在方舟船坞停靠。
- 《数字生命》的指纹由程序合成。双螺旋上的 64 对碱基和中继站的 64 个接头对应播放器的 64 个频段。

- 机械线稿采用项目作者提供的 `wandering-earth-2-fui-design` 技能中的非官方工程习作。用 [orbit-lines.mjs](./tools/orbit-lines.mjs) 从 `engine`、`elevator`、`navigator`、`dish` 和 `lunarEngine` 导出参与演出的分件棱线、遮挡面与喷孔位置。四角外置走行箱、隔热瓦、供能管线、太阳翼、环舱舷灯及音频响应在本项目中绘制。播放器和常规构建均无需安装该技能。
- 造型参考机核刊载的[太空电梯设定](https://www.gcores.com/articles/161691)与[月球、空间站设定](https://www.gcores.com/articles/161729)。地面发动机保留向上喷射的布局。机位、运行时序和尺度服务于音乐演出，未使用电影片段或嵌入设定图。

- [Natural Earth 1:50m 陆地轮廓](https://www.naturalearthdata.com/downloads/50m-physical-vectors/50m-land/)，[公有领域](https://www.naturalearthdata.com/about/terms-of-use/)。用 [coast.mjs](./tools/coast.mjs) 量化坐标并差分编码成 `coast.txt`。城市连线与引擎布点为艺术化示意。
- 地球、月球的静态纹理 `earth_atmos_2048.jpg` 和 `moon_1024.jpg` 沿用项目作者提供的 earth3d 工程。根据该工程记录，原图来自 [Three.js r166 行星示例资源](https://github.com/mrdoob/three.js/tree/r166/examples/textures/planets)，保留原文件。
