# 维护粒子光影集

根目录的 [index.html](../index.html) 同时是 GitHub Pages 首页和离线展厅。先显示封面，再按需播放当前短片。打开作品时只挂载一个互动页面，退出时释放它。系统开启「减少动态效果」或浏览器处于省流量模式时，首屏只展示静帧，依然可以手动播放。

## 加入一部作品

1. 把可独立运行的 HTML 放在 `scenes/` 的新目录中，并附上可编辑源文件、构建方法和参考资料。离线互动包默认只收录播放器 HTML，请把运行时需要的依赖内嵌进去。
2. 为它选择一个未用过的编号。例如第十一部使用 `11`。在 [scenes.js](scenes.js) 中增加一项。保留文件开头的变量声明，数组内使用双引号和标准 JSON 语法，便于离线打包脚本读取。

```json
{
  "id": "11",
  "title": "作品名",
  "duration": 24,
  "path": "scenes/your-scene/index.html",
  "lines": ["第一行短句。", "第二行短句。"],
  "moment": "00:08　写下值得暂停观察的动作。"
}
```

3. 准备一张 16∶9 封面 `scenes/liuyang/covers/11.jpg` 和几秒钟的无声横幅 `gallery/film/11.mp4`。推荐 720p、30 fps、H.264、yuv420p。尽量选主体完整、明暗变化不太大的片段。可在仓库根目录用以下命令从自己的影片中截取。

```sh
ffmpeg -ss 8 -i film.mp4 -frames:v 1 -q:v 2 scenes/liuyang/covers/11.jpg
ffmpeg -ss 6 -i film.mp4 -t 4 -an -vf "fps=30,scale=1280:720" -c:v libx264 -crf 23 -pix_fmt yuv420p -movflags +faststart gallery/film/11.mp4
```

4. 用 `index.html#scene-11` 测试直达和返回。编号属于作品，调整排序时保持不变。更新根目录的 README 和相关链接。如果更换了展览主题，同时更新首页标题、创作手记、分享信息和下载包。

## 本地检查

```sh
python scenes/time-tree/build.py
python scenes/sky-gate/build.py
python scenes/liuyang/build.py
python gallery/package.py
```

以上命令只用 Python 标准库。需要跑交互测试时，先安装 Chrome、Playwright 和 Pillow，再运行下列命令。

```sh
python -m pip install -r scenes/liuyang/requirements.txt
python scenes/liuyang/test_gallery.py --web
python scenes/time-tree/test_player.py
python scenes/sky-gate/test_player.py
node scenes/sky-gate/test_motion.cjs
```

[展厅测试](../scenes/liuyang/test_gallery.py)覆盖多种屏幕宽度、预览暂停、片单切换、场景直达、离线播放、机位切换与返回。也可以用 `--root` 指定解压出的 `particle-scenes` 目录检查离线包。

## 发布

`python gallery/package.py` 生成 `particle-scenes-web.zip`。将它和包含十景成片的 `liuyang-films.zip` 作为版本附件上传至 Releases。发布新版本前同步更新展厅和 README 中的版本号。主分支只保存短预览、网页和源码所需资源。

[世界之树](../scenes/time-tree/) 沿用原路径。链接到该作品时可以使用 [#scene-01](https://whale-hihihi.github.io/particle-scenes/#scene-01) 或直接打开独立页面。
