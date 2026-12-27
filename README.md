<a href="https://whale-hihihi.github.io/particle-scenes/"><img src="gallery/cover.jpg" width="100%" alt="粒子光影集 · 浏阳烟花十景，点击进入互动展厅"></a>

<p align="center">
  <a href="https://whale-hihihi.github.io/particle-scenes/"><strong>打开在线展厅</strong></a>　·　
  <a href="https://github.com/whale-hihihi/particle-scenes/releases/download/v2.0.0/particle-scenes-web.zip">下载离线互动版</a>　·　
  <a href="https://github.com/whale-hihihi/particle-scenes/releases/download/v2.0.0/liuyang-films.zip">下载十支高清短片</a>　·　
  <a href="scenes/liuyang/REFERENCES.md">查看实拍参考</a>
</p>

看浏阳烟花的时候，我一直在想，要是能走到那棵树底下，抬头会看见什么？

于是有了《世界之树》。镜头从湖面出发，跟着枝条长高，一路钻进树冠。第 16 秒，树心亮起来，金色的火星开始往下落。你可以在这一刻按下空格，转过身，看看刚从身边掠过的那一簇火。

## 浏阳烟花十景

点一张图就能进入场景。十部作品分别取材于不同场次的浏阳焰火演出，总长 4 分 16 秒。每一幕都用 WebGL 2 实时绘制，镜头可以自由转动。

<table>
  <tr>
    <td width="20%" align="center"><a href="https://whale-hihihi.github.io/particle-scenes/#scene-01"><img src="scenes/liuyang/covers/01.jpg" alt="世界之树" width="100%"><br>世界之树</a></td>
    <td width="20%" align="center"><a href="https://whale-hihihi.github.io/particle-scenes/#scene-02"><img src="scenes/liuyang/covers/02.jpg" alt="天空之门的眼泪" width="100%"><br>天空之门的眼泪</a></td>
    <td width="20%" align="center"><a href="https://whale-hihihi.github.io/particle-scenes/#scene-03"><img src="scenes/liuyang/covers/03.jpg" alt="蓝色流星雨" width="100%"><br>蓝色流星雨</a></td>
    <td width="20%" align="center"><a href="https://whale-hihihi.github.io/particle-scenes/#scene-04"><img src="scenes/liuyang/covers/04.jpg" alt="七彩祥云" width="100%"><br>七彩祥云</a></td>
    <td width="20%" align="center"><a href="https://whale-hihihi.github.io/particle-scenes/#scene-05"><img src="scenes/liuyang/covers/05.jpg" alt="烟花光塔" width="100%"><br>烟花光塔</a></td>
  </tr>
  <tr>
    <td width="20%" align="center"><a href="https://whale-hihihi.github.io/particle-scenes/#scene-06"><img src="scenes/liuyang/covers/06.jpg" alt="一船星河梦" width="100%"><br>一船星河梦</a></td>
    <td width="20%" align="center"><a href="https://whale-hihihi.github.io/particle-scenes/#scene-07"><img src="scenes/liuyang/covers/07.jpg" alt="地球之心" width="100%"><br>地球之心</a></td>
    <td width="20%" align="center"><a href="https://whale-hihihi.github.io/particle-scenes/#scene-08"><img src="scenes/liuyang/covers/08.jpg" alt="伞雨烟桥" width="100%"><br>伞雨烟桥</a></td>
    <td width="20%" align="center"><a href="https://whale-hihihi.github.io/particle-scenes/#scene-09"><img src="scenes/liuyang/covers/09.jpg" alt="月光瀑布" width="100%"><br>月光瀑布</a></td>
    <td width="20%" align="center"><a href="https://whale-hihihi.github.io/particle-scenes/#scene-10"><img src="scenes/liuyang/covers/10.jpg" alt="万马奔腾" width="100%"><br>万马奔腾</a></td>
  </tr>
</table>

**怎么看**　打开作品后，按 `M` 开声，`V` 切换机位，空格暂停，`R` 重播。拖动画面环视，滚轮或双指缩放。想看清每一颗火星的轨迹，可以把速度调到 0.25 倍。

**离线观看**　[互动版](https://github.com/whale-hihihi/particle-scenes/releases/download/v2.0.0/particle-scenes-web.zip)解压后打开 `index.html`。如果设备无法运行 WebGL 2，可选[成片包](https://github.com/whale-hihihi/particle-scenes/releases/download/v2.0.0/liuyang-films.zip)，内含 10 支 1080p60 视频、24 秒先导片和离线播放器。

## 从哪段代码开始看

| 想做的效果 | 入口 |
| --- | --- |
| 树枝从同一个根节点生长，火星脱离枝头后继续下落 | [世界之树](scenes/time-tree/) · [树形](scenes/time-tree/src/tree.js) · [坠焰](scenes/time-tree/src/close.js) |
| 镜头跟着一滴星光穿过圆环，回身看龙 | [天空之门的眼泪](scenes/sky-gate/) · [运动积分](scenes/sky-gate/src/world.js) · [金龙](scenes/sky-gate/src/dragon.js) |
| 编排一场新的演出，调整焰火、烟雾、视角 | [其余八景](scenes/liuyang/) · [星火与光源](scenes/liuyang/src/ensemble.js) · [相机](scenes/liuyang/src/stage.js) |
| 添加作品、替换首页短片、测试并打包 | [展厅维护说明](gallery/README.md) · [片单](gallery/scenes.js) |

克隆后可以直接打开根目录的 `index.html`。页面、配乐和预览都能在本地运行，无需安装前端依赖。修改场景源码后，在对应目录运行 `python build.py` 生成独立网页。例如，只重建《蓝色流星雨》可以执行以下命令。

```sh
git clone https://github.com/whale-hihihi/particle-scenes.git
cd particle-scenes
python scenes/liuyang/build.py 03
```

**版本与许可**　[当前版本](https://github.com/whale-hihihi/particle-scenes/releases/tag/v2.0.0)使用《世界之树》这个名称。原有的 [time-tree 播放地址](https://whale-hihihi.github.io/particle-scenes/scenes/time-tree/) 和[历史版本](https://github.com/whale-hihihi/particle-scenes/releases/tag/v1.1.0)继续保留。代码按 [MIT](LICENSE) 开源。可查看[现场资料与镜头设计](scenes/liuyang/REFERENCES.md)以及[配乐与音效记录](scenes/liuyang/sound/README.md)。

---

<div align="center">
  <h3>支持我的创作</h3>
  <p>如果这份代码帮到了你，欢迎来抖音看看我的新作品。<br>要是你也做出了一场烟花，记得叫我去看。</p>
  <a href="gallery/douyin.jpg"><img src="gallery/douyin.jpg" width="230" alt="抖音扫一扫，关注 whale"></a>
  <p>抖音号　<code>whale1374679034</code></p>
</div>
