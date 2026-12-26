# 时空之树 · 穿越火雨

[在线播放](https://whale-hihihi.github.io/particle-scenes/scenes/time-tree/)　·　[下载单文件网页](https://github.com/whale-hihihi/particle-scenes/releases/download/v1.0.0/time-tree.html)　·　[返回作品集](../../README.md)

下载后双击 HTML 文件，点右上角扬声器开启音乐和立体声烟花音效。单个网页包含全部画面和音频，无需联网。浏览器需要支持 WebGL 2。

![穿越火雨的镜头](storyboard.jpg)

## 看哪几秒

- **3.91 秒**，整片树冠同时点亮。同一簇火星的速度和寿命有差别，第一束落下后，细小的余火接着落。
- **8.25 秒**，一簇金色火星从左上方散开，镜头从旁边加速穿过。
- **9.95–11.7 秒**，右前方的火星向镜头散开，飞近镜头时能看到拖尾和虚焦，随后露出后方的银色树干。
- **16–20 秒**，轨道在树冠中心交汇，收束成一点。
- **21.80 秒**，整片树冠再一次同时落火，镜头逐渐拉回全景。

可拖动环视，滚轮或双指缩放。切换「远景」观察火雨的整体节奏，切回「穿梭」恢复运镜。倍速键可切换半速和四分之一速。空格暂停，M 开关声音，R 重播，V 切换镜头，F 全屏，H 隐藏控制条，0 复位。暂停后仍可拖动观察。

## 实现

- [tree.js](src/tree.js) 构造树、夜景和 158 个落火位置。[particles.js](src/particles.js) 中的 `sinceCue` 让所有枝头共用时间起点，后续各束火星的节奏独立于横坐标。
- [close.js](src/close.js) 生成六组近景火星。较大的火星沿弧线散开，小火星继承它们的一部分速度，逐渐减速、冷却。绘制拖尾时同时计算粒子运动和相机运动。远景观看时近景特效自动淡出。
- [stage.js](src/stage.js) 控制镜头的推进、转向、焦距和倾角。动态镜头导出时每帧做四次时间采样。
- [pulse.js](src/pulse.js) 和 [sky.js](src/sky.js) 分别负责树心轨道和天空、湖面、泛光。[player.js](src/player.js) 负责交互播放。音效和音乐使用 Sound 生成的原创素材，近景突出左右掠过的火星声。

## 离线构建与导出

以下命令均在仓库的 `scenes/time-tree/` 目录执行。修改源码后运行 `python build.py`，脚本会将源码、仓库根目录的 MIT 许可与客户端音轨合成单个 HTML 文件。构建只需要 Python 3。

如果需要导出或运行测试，先执行 `python -m pip install -r requirements.txt`。脚本优先使用本机 Chrome 或 Edge，也可通过 `python -m playwright install chromium` 安装 Chromium。导出视频还需将带 libx264 的 FFmpeg 加入 PATH。

```sh
python build.py
python render.py --score --out film.mp4
python render.py --still 10.44 --out poster.png
python render.py --samples 3.9,4.5,8.32,8.7,10.25,10.5 --sheet preview.jpg
python test_player.py
```

导出默认使用 1920 × 1080、60 帧/秒。带 `--score` 时使用 32 秒的 WAV 混音，移除这个选项即可导出无声视频。网页内嵌 MP3 版本。两份成品音轨均包含本作的原创配乐及音效，可直接用于构建与导出。

## 参考

视觉参考为[特昂的快门拍摄的浏阳烟花](https://www.douyin.com/video/7562416761698635059)。[星光圣诞树](https://github.com/scsunchen/particle-xmas-tree) 启发了粒子渲染和相机运动的设计。树形、烟花、运镜、树冠中的星轨和播放器均由本项目的代码生成。
