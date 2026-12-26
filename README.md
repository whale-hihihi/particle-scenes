# Particle Scenes · 粒子光影集

一组可以在浏览器里穿行的三维粒子作品。每个场景都有独立的源码和播放入口。

## 01　时空之树 · 生长与坠焰

[在线穿梭](https://whale-hihihi.github.io/particle-scenes/scenes/time-tree/)　·　[固定远景](https://whale-hihihi.github.io/particle-scenes/scenes/time-tree/?wide=1)　·　[下载离线网页](https://github.com/whale-hihihi/particle-scenes/releases/download/v1.1.0/time-tree.html)　·　[视频与源码包](https://github.com/whale-hihihi/particle-scenes/releases/tag/v1.1.0)　·　[查看实现](scenes/time-tree/)

[![时空之树的蓝绿色树冠下落着金色的火雨，点击进入实时场景](scenes/time-tree/cover.jpg)](https://whale-hihihi.github.io/particle-scenes/scenes/time-tree/)

一棵树从湖面上的微光中长出来。镜头绕过银色枝杈，进入蓝色树冠。第 16 秒，树心爆开，149 处枝头同时落下金色火雨。全程 32 秒，由 WebGL 2 和 GLSL 实时渲染。

**试试看**　拖到第 16 秒，按 `V` 切换到固定远景，用四分之一倍速跟着一簇火星看它离枝、下坠、变暗。按 `M` 开启声音。拖动可以环视，滚轮或双指可以缩放。

上一版 [穿越火雨 · v1.0.0](https://github.com/whale-hihihi/particle-scenes/releases/tag/v1.0.0) 保留了原来的镜头和配乐。

## 在本地运行

```sh
git clone https://github.com/whale-hihihi/particle-scenes.git
cd particle-scenes/scenes/time-tree
```

直接用浏览器打开 `index.html` 即可离线播放。修改 `src/` 后运行 `python build.py` 更新网页。构建只用 Python 标准库。逐帧导出和自动测试见[场景说明](scenes/time-tree/README.md)。

## 添加作品

1. 在 `scenes/` 下新增作品目录，放入自己的实现和运行说明。不同作品可以使用不同的技术栈。
2. 如果有网页版，在作品目录提供 `index.html` 和封面图，使用相对路径引用资源。
3. 在本页和[作品展厅](index.html)添加入口。大体积成片放在 [Releases](https://github.com/whale-hihihi/particle-scenes/releases)。

## 许可与致谢

项目采用 [MIT 许可](LICENSE)。各作品的参考资料和素材来源见对应目录。本仓库不包含参考视频、原片音乐或第三方圣诞树项目的源码。
