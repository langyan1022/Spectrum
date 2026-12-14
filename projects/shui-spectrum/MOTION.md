# 舞序与素材

按右方向键播放《逐电》，或者打开网址时附加 `?dance=modern` 再按空格。按 H 可收起播放器，按回车可让两位伴舞入场。整套动作均为女性舞姿。网页只播放所选音乐。

## 科目三 · 134 拍

《逐电》约 60 秒，从起势到收势使用同一位粒子舞者。进度条与姿态同步，暂停时停在当前舞姿。从 `?dance=modern` 入口导入本地歌曲，也会保持科目三，较长的歌曲在一轮结束后从头续跳。

舞序以数位成年女性表演的动作轨迹为基础进行编排。时间线包含连续原动作、换向、不同手势与脚步的组合，以及连接它们的过渡。网页只使用随姿态运动的粒子轮廓。曲子是本地原创的《逐电》。

| 在《逐电》中的位置 | 主要动作 | 参考来源 |
| --- | --- | --- |
| 0 至 11 秒 | 起步、翻腕、摆膝 | [澎湃新闻 · 广西科目三，开始“统治”全世界](https://www.thepaper.cn/newsDetail_forward_25651613) 和 [海底捞“科目三”大火](https://www.thepaper.cn/newsDetail_forward_25510466) 中的女性舞者 |
| 11 至 16 秒 | 低重心换脚、提手 | 同上第一篇的户外群舞，跟踪中间的女舞者 |
| 16 至 25 秒 | 交叉步、开臂、侧身、抬腿 | [极目新闻 · 武昌理工学院教师版《一笑江湖》](https://www.ctdsb.net/c1673_202411/2295984.html) 中前排女舞者连续 264 帧，按顺序映射至 20 拍 |
| 25 秒至结尾 | 交替花手、双侧摆膝、变向和收势 | 用上述动作和同组另一位女舞者的轨迹重新组合，具体拍点见 [sequence.py](./motion/sequence.py) |

生成科目三只需保留 [steps.npz](./motion/steps.npz) 中的姿态数据，安装 NumPy、SciPy 和 OpenCV 后运行 `python motion/kemusan.py`。每拍采样 10 次，由躯干、手腕、踝部和脚尖推算轮廓、光流和纵深。发束和裙摆跟随重心变化。

## 街舞 · 164 拍

街舞单独使用 `?dance=street` 入口。在 134 BPM 下，一轮约 73 秒。

| 开始时间 | 舞步 | 数据名 | 动作参考 |
| --- | --- | --- | --- |
| 0 秒 | 交叉步 | cross | [Mixkit 51314](https://mixkit.co/free-stock-video/talented-urban-woman-dancing-at-night-on-a-basketball-court-51314/) |
| 9 秒 | 摇肩 | bounce | [Mixkit 51304](https://mixkit.co/free-stock-video/dynamic-choreography-by-a-girl-on-the-street-at-night-51304/) |
| 25 秒 | 侧步变向 | street | [Mixkit 51323](https://mixkit.co/free-stock-video/a-young-woman-wearing-urban-trendy-clothes-dances-on-the-51323/) |
| 47 秒 | 街舞 | studio | [Mixkit 415](https://mixkit.co/free-stock-video/woman-dancing-hip-hop-415/) |

## 慢舞 · 164 拍

100 BPM 时一轮约 98 秒，84 BPM 时约 117 秒。开场和收尾取自同一次水袖表演中两段不同的动作。

| 节拍数 | 舞步 | 数据名 | 动作参考 |
| --- | --- | --- | --- |
| 32 | 水袖 | sleeve | [Sandi Yudha · 汉服舞](https://www.pexels.com/video/elegant-hanfu-dance-in-traditional-setting-39895464/) |
| 20 | 旋裙 | skirt | [Mixkit 43210](https://mixkit.co/free-stock-video/woman-dancing-in-an-old-abandoned-place-43210/) |
| 40 | 双扇 | fan | [Mixkit 50887](https://mixkit.co/free-stock-video/ballerina-dances-on-an-empty-stage-performing-movements-with-colorful-50887/) |
| 32 | 回旋 | spin | [Mixkit 43219](https://mixkit.co/free-stock-video/ballerina-spinning-and-dancing-full-shot-43219/) |
| 28 | 腾跃 | leap | [Mixkit 956](https://mixkit.co/free-stock-video/a-young-ballerina-dancing-in-a-white-room-956/) |
| 12 | 水袖收势 | sleeve | 同开场 |

## 观看参考

下列演出只供欣赏，网页中使用的动作来源见上表。

1. 科目三可看[真猪蕾蕾和小芸的海底捞版](https://www.bilibili.com/video/BV1kw41187VQ/)与[日越韩女舞者合集](https://www.bilibili.com/video/BV11g4y1o7gV/)。
2. 古装舞可看[唐诗逸《霓裳羽衣舞》全景版](https://www.bilibili.com/video/BV1jp4y1c7W1/)和[刘浩存《千年一顾》](https://www.bilibili.com/video/BV1TRZCBmEzq/)。
3. 水下舞可看[河南卫视《端午奇妙游》中的《祈》](https://www.bilibili.com/video/BV1e44y1677z/)。

## 动作处理

1. 播放和打包只用到本目录的 `motion/*.bin.gz`。重新提取慢舞和街舞时需要本地飞天项目的 `motion/track.py` 和 `motion/bake.py`、对应的前景分割和姿态模型，以及按来源条款取得的素材。各段编号、裁切范围与参考尺寸见 [record.py](./motion/record.py) 的 clips。studio 采样为每秒 20 帧。
2. 在飞天项目的 `.review` 中以 `source-编号.mp4` 命名素材，运行 `python motion/track.py 编号` 获取逐帧前景和关节。回到本项目运行 `python motion/record.py ../feitian-spectrum`，也可在路径后指定表中数据名来更新某一段。
3. [reel.js](./src/reel.js) 用换脚、屈膝与扬袖的时刻对齐拍点，保留动作内部的快慢变化。在同一首本地音乐里，两种舞序各自记录播放进度。[fields.js](./src/fields.js) 通过后台线程提前读取并解压下一段数据。播放时用相邻轮廓、光流和估算的纵深重建粒子。原素材为单视角，因此只允许小角度转动镜头。
