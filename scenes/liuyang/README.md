# 浏阳烟花十景

[进入展厅](https://whale-hihihi.github.io/particle-scenes/)　·　[十景海报](十景.jpg)　·　[演出资料与镜头取舍](REFERENCES.md)　·　[配乐与音效](sound/README.md)

这些短片从浏阳不同场次的演出里取景。站在河岸上看，火星只有一小点。镜头到了伞沿下面，才能看见亮头先落下去，一些碎火星还停在身旁。

[世界之树源码](../time-tree/)　·　[天空之门源码](../sky-gate/)　·　[返回粒子光影集](../../README.md)

## 观看

源码包的展厅直接进入互动版，每个网页可独立离线运行。建议使用开启硬件加速的 Chrome 或 Edge，支持 WebGL 2。

| 作品 | 片长 | 值得停下来看的一刻 |
| --- | ---: | --- |
| [世界之树](../time-tree/index.html) | 32 秒 | 第 16 秒，树心一亮，枝头的火簇同时脱落。 |
| [天空之门的眼泪](../sky-gate/index.html) | 32 秒 | 第 18 秒，跟一颗星从圆心穿过去。 |
| [蓝色流星雨](players/03.html) | 24 秒 | 第 7 秒，鲸鱼仰头游向星幕，第一批星子落下。 |
| [七彩祥云](players/04.html) | 24 秒 | 第 19 秒，银尾从彩烟里垂下来。 |
| [烟花光塔](players/05.html) | 24 秒 | 第 7 秒，金色羽状光束沿塔身张开。 |
| [一船星河梦](players/06.html) | 24 秒 | 第 13 秒，近处的船帆鼓起，下面是白浪。 |
| [地球之心](players/07.html) | 24 秒 | 第 14 秒，在球壳里面看红色的心跳。 |
| [伞雨烟桥](players/08.html) | 24 秒 | 第 15 秒，镜头从伞下掠过一簇金雨。 |
| [月光瀑布](players/09.html) | 24 秒 | 第 9 秒，水帘有明有暗，月牙依然悬在原地。 |
| [万马奔腾](players/10.html) | 24 秒 | 第 19 秒，低空金红火束和高空金冠同时铺开。 |

互动版默认静音，按 `M` 开声。按空格暂停，拖动环视，滚轮或双指缩放。按 `V` 换机位，`R` 重播，`F` 全屏。新增八景提供飞行、看台、俯瞰三个机位，支持 0.5 倍与 0.25 倍播放。

## 动画实现

- 每景各有一份时间表、相机轨迹和造型脚本。修改 [src/03.js](src/03.js) 到 [src/10.js](src/10.js) 中的 `show()` 编排一场，`path` 设置运镜。鲸鱼沿可弯曲的脊柱建模，船帆、伞骨和球壳由三维点阵构成。
- [ensemble.js](src/ensemble.js) 和 [fire.js](src/fire.js) 用恒定重力、局部恒定风和线性阻力的解析解计算新八景的运动。每个碎屑从亮头当前的位置出发，继承一部分速度，受更强的阻力。亮头先下坠，碎屑滞后，再逐渐暗掉。重力、速度、显色和冷却的数值按视觉节奏设定，不能据此推断真实尺寸、温度或配方。
- [optics.js](src/optics.js) 使烟团上浮、漂移和膨胀，跟踪附近亮点为烟层照明。[stage.js](src/stage.js) 负责相机、分段绘制和多级泛光。时间轴可向后拖动，随机种子固定，同一镜头可以重复渲染。
- 01、02 保留原项目的时长和运动模型。03 至 10 采用同一套新引擎，页面内嵌了各自的音轨。所有节目均为三维动画演绎，现场素材仅作观察参考。

## 从源码制作新八景

在本目录执行。创建网页只需要 Python 标准库。视频导出另外需要 FFmpeg、Playwright 和 Chrome。可将最后一行的场次改为其他编号，或在一次命令中依次给出多个编号。

```sh
python build.py
python -m pip install -r requirements.txt
python render.py --scene 03 --samples 4,7,13,18 --sheet preview.jpg
python render.py --scene 08 --wide --score --out umbrella.mp4
python encode.py 03 04 05 06 07 08 09 10
```

`encode.py` 用 Chrome WebCodecs 导出 1080p60，优先使用硬件编码。若设备不支持 H.264 编码，可用 `render.py` 通过 FFmpeg 软件编码，支持 `--start`、`--duration`、`--wide` 和 `--air`。仓库内附 MP3，若同名 WAV 位于音频目录则优先使用 WAV。导出过程仅使用本机回环连接。

从 [v2.0.0](https://github.com/whale-hihihi/particle-scenes/releases/tag/v2.0.0) 下载成片包，将其中的 `films` 文件夹放在本目录。运行 `python verify.py` 可完整解码十支 MP4 并重建封面，运行 `python reel.py` 可剪出 24 秒先导片。用 `python test_gallery.py --web` 检查展厅与十部互动版。代码沿用 [MIT 许可](LICENSE)。请保留参考资料的署名和来源链接。
