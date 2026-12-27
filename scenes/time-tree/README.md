# 世界之树 · 生长与坠焰

[在线穿梭](https://whale-hihihi.github.io/particle-scenes/scenes/time-tree/)　·　[固定远景](https://whale-hihihi.github.io/particle-scenes/scenes/time-tree/?wide=1)　·　[下载当前离线网页](https://raw.githubusercontent.com/whale-hihihi/particle-scenes/main/scenes/time-tree/index.html)　·　[旧版 v1.1.0](https://github.com/whale-hihihi/particle-scenes/releases/download/v1.1.0/time-tree.html)　·　[返回作品集](../../README.md)

下载后用支持 WebGL 2 的浏览器打开 HTML 文件。按 M 开启声音，按 V 切换穿梭与固定远景。按空格暂停后仍可拖动视角，滚轮或双指可以缩放。用 0.25 倍速观察火星的离枝过程。用 R 重播。

![镜头顺序](storyboard.jpg)

## 32 秒的镜头

| 时间 | 动作 |
|---|---|
| 0–7.4 秒 | 从一个冷色光点长出盘根、树干和主枝。侧枝从各自的分叉处展开，蓝绿色树冠最后合拢。镜头从正面徐徐推近。 |
| 7.4–13.7 秒 | 从正面转到侧面，沿弯曲的树干进到树冠中心。 |
| 13.7–16 秒 | 蓝色光环收束。此前没有焰火声和落火。 |
| 16–16.25 秒 | 树心爆开，冲击波从枝杈中心扩散。 |
| 16.25–22.4 秒 | 149 处枝头同时开始落火。镜头后撤，穿过近处的金色火束。 |
| 22.4–32 秒 | 镜头在远处放缓。火簇接连下坠、冷却、散尽，树形重新露出来。 |

## 怎样让一簇火整体下落

[close.js](src/close.js) 把火簇和碎火星分成两级。每团亮芯先离开枝条，随后在运动途中脱落碎火星。每颗碎火星都从亮芯当时所在的位置出发，继承当时的速度，再加少量散开的速度。原位置只留下很短的点火光和缓慢上升的烟。

下落方向采用带二次阻力的运动模型。令向下为正，速度满足 `dv/dt = g (1 − v²/vₜ²)`。初速较小时，重力让火簇逐渐加速，速度接近终端速度 vₜ 后，加速减弱。横向单独计算相对于风的阻力，粒径较小的碎屑更快随风。取十米对应一个场景单位，重力加速度为每秒平方 0.981 个场景单位。这个比例用于调整观感，不能用来估算现场尺度。可参考 [NASA 对空气阻力下落运动的介绍](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/falling-object-with-air-resistance/)。

发光上将短暂的金橙色火焰与灼热颗粒分开。火焰发光采用经验色，热辐射用三个可见光波段的近似值，随着温度下降逐渐转成橙红色。余烬亮度和尺寸也随寿命衰减。参见 [ACS 关于焰色与炽热火星的说明](https://axial.acs.org/materials-science/sparking-interest-in-new-firework-colors)。色彩、空气扰动和烟雾按[参考视频](https://www.douyin.com/video/7562416761698635059)调整，未推断真实材料或实测温度。

## 重新导出

在仓库的 `scenes/time-tree/` 目录执行以下命令。构建只需 Python 3，脚本会把仓库根目录的许可、源文件和 MP3 音轨写入 `index.html`。

视频导出和自动测试需先运行 `python -m pip install -r requirements.txt`。浏览器可使用本机 Chrome、Edge，或通过 `python -m playwright install chromium` 安装 Chromium。导出 MP4 还需要带 libx264 的 FFmpeg。导出期间，脚本在本机回环地址启动临时服务，将画面逐帧交给 FFmpeg。

```sh
python build.py
python render.py --score --out film.mp4
python render.py --wide --start 16 --duration 16 --width 1280 --height 720 --fps 30 --score --out wide.mp4
python render.py --still 25.8 --out frame.png
python test_player.py
```

去掉 `--score` 即可导出无声画面。在剪映中将画面、[音乐](sound/music.wav)与[音效](sound/fx.wav)分别放在三条轨道的零秒位置。两条音轨已经混好相对音量，不要重复叠加总混。

## 创作参考

画面参考了[特昂的快门拍摄的浏阳焰火](https://www.douyin.com/video/7562416761698635059)。[星光圣诞树](https://github.com/scsunchen/particle-xmas-tree) 启发了粒子渲染和分段运镜的设计。配乐与音效由 Sound 生成后重新剪辑、混音。
