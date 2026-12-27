# 天空之门的眼泪 · 落星

三圈灯光悬在夜空里。第一颗星坠下时，亮头在最下方，细碎的金尾留在后面。镜头绕到光环上方，跟着其中一颗星穿门，再从另一边抬头看金龙。

[打开交互版](index.html)　·　[蓝夜固定机位](index.html?wide=1)　·　[直接看金龙](index.html?dragon=1)

![十二个镜头时刻](storyboard.jpg)

## 观看与操作

用支持 WebGL 2 的浏览器打开 `index.html`。网页包含配乐和画面，双击即可离线观看。点击右上角扬声器开声。

| 视角 | 建议看哪里 |
|---|---|
| 穿门 | 第 4.2 秒钟音与第一颗星相遇。约第 13 秒，看光环从一条细线变成圆面。第 17 至 21 秒锁定一颗星，跟它穿过光环和烟层。 |
| 蓝夜 | 固定机位保留冷蓝氛围，完整播放时没有龙。第 8 至 12 秒能看清前一颗的金色余烬如何留在下一颗的亮头上方。 |
| 金龙 | 以较大的仰角看暖色光环。首次选择会跳到约第 22.4 秒，便于直接看龙。拖回前半段或按 R，可从头看暖色版。 |

按 V 循环切换视角。按空格暂停或继续，R 重播，M 开关声音，F 全屏，H 隐藏工具栏，0 复位。拖动可环视，滚轮或双指可缩放。点击倍速切到 0.5× 或 0.25×，暂停后也可转动相机。

## 参考画面与创作取舍

[浏阳日报](https://lyrb.com.cn/content/646945/66/14649804.html)记录了无人机组成同心圆、光圈内有泪滴落下的画面。[三湘都市报](https://m.voc.com.cn/xhn/news/202412/21458862.html)和[长沙晚报](https://www.icswb.com/h/105704/20250102/906944.html)介绍了 2024 年 12 月 7 日庆泰花炮的节目及其纪念亲人的主题。动画聚焦空中段落，保留了悬停的光环和先后坠落的光点。

| 实拍 | 观察到的细节 |
|---|---|
| [戒指瘦了](https://www.douyin.com/video/7445914810996297017) | 冷色薄雾横在空中。几颗亮头穿出烟层，尾部逐渐断开。 |
| [秀长沙，2024 年 12 月 7 日](https://www.douyin.com/video/7445665207550037308) | 低处仰视，橙红点阵在厚烟中依然清晰。 |
| [新闻片段](https://www.douyin.com/video/7446208768494325030) | 从剧院下方观察环形灯阵与落星的相对位置。 |
| [烟花大玩家，约 2 分 10 秒至 2 分 37 秒](https://www.douyin.com/video/7446387141648665893) | 观众移动时，环面透视与舞台之间的距离随视角变化。 |
| [在浏阳打开星际之门，30 秒](https://www.douyin.com/video/7445716743500090636) | 同心圆长时间保持形状，环内逐批出现亮点，旧的烟迹仍在飘动。 |
| [秀长沙，2025 年 11 月 16 日发布](https://www.douyin.com/video/7572993706077888635) | 龙身在光环下游动，头部朝右上方抬起。这个画面单独作为暖色尾声的参考。 |

现有资料没覆盖当晚完整节目。32 秒的点亮节奏、穿门路线、蓝转金、湖面环境及金龙登场的衔接为本作编排。没有将 2025 年发布的龙影当作 2024 年演出的已证实环节。实际设备数量、现场尺度、初速度、风速及温度无法从这些视频中精确测定。

## 模拟方法

- [world.js](src/world.js) 在水平圆面布置 312 个灯点。全片有 95 颗先后出现的亮头。每个亮头按 1/120 秒的时间步长积分，重力向下，阻力与相对空气速度的平方成正比。气流随位置和时间缓慢变化。参考 [NASA 的空气阻力与下落运动说明](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/falling-object-with-air-resistance/)。
- [rain.js](src/rain.js) 让碎屑在亮头运动途中脱落，继承部分速度。小颗粒减速更快，亮头越过它们，形成上方断续的金色尾迹。对碎屑采用分方向阻力近似，颜色用三个波段的热辐射近似与经验发光颜色叠加。所有数值服务于画面表现。
- [optics.js](src/optics.js) 将烟迹留在经过的位置。它们随风漂移、上浮和扩散，再由当前附近的亮头照亮。[sky.js](src/sky.js) 绘制山影、湖面反射、雾层及泛光。
- [dragon.js](src/dragon.js) 用沿脊柱排列的局部坐标系驱动头、角、须、爪和尾部的灯点，形体可从不同角度观看。[stage.js](src/stage.js) 负责三维相机与渲染。相同时间下的亮头和碎屑轨迹在各个视角一致。
- 配乐使用 Sound 为本作生成的器乐，轻微风声与远处的烟花声来自同系列原创素材重新混音。网页使用 MP3，视频导出使用 WAV 总混。需要单独剪辑时可把 [音乐](sound/music.wav) 和 [环境音效](sound/fx.wav) 与无声画面从零秒对齐。

## 本地重建和导出

`python build.py` 只用 Python 标准库，将源码、许可和 MP3 嵌入单个页面。视频导出需要 FFmpeg、Playwright 和 Chrome、Edge 或 Chromium。渲染时脚本会在本机回环地址传输帧，不需要外网。没有安装浏览器时可运行 `python -m playwright install chromium`。

```sh
python build.py
python -m pip install -r requirements.txt
python render.py --score --out sky-gate.mp4
python render.py --wide --width 1280 --height 720 --fps 30 --score --out blue.mp4
python render.py --dragon --width 1280 --height 720 --fps 30 --score --out gold.mp4
python render.py --still 26.4 --out frame.png
python test_player.py
node test_motion.cjs
```

去掉 `--score` 可导出无声画面。可用 `--start 17 --duration 5` 单独导出穿门片段。最后一项可选检查需要 Node.js，验证下落距离、数值稳定性和零阻力情形。
