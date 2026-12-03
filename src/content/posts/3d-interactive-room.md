---
title: '把博客搬进 3D 小屋：从零改造一个 Three.js 房间'
slug: '3d-interactive-room'
published: 2026-12-03
description: '把开源项目 my-interactive-workspace 改造成自己的 3D 小屋：内容集中配置、界面汉化、两块屏幕换成博客内容、桌面纸张对齐点击热区，笔记本做成能联网播网易云歌单的播放器。附完整踩坑记录。'
image: api
category: 页面改造
tags: [Three.js, 3D, Vite, Meting]
draft: false
pinned: false
aiSummary: '基于 Snokke 的 my-interactive-workspace 改造出一个自己的 3D 房间：把姓名/链接/PDF 抽成单一配置、汉化 126 条控制面板文案、显示器与笔记本贴图换成博客截图（尺寸必须与模型面片一致）、用 pdfjs 量出原 PDF 坐标保证点击热区不错位、笔记本做成真能联网播放的网易云歌单播放器（Meting 接口 + Web Audio 解码 + 三格滑动窗口 + F7/F9 切歌）。踩坑：中文在零宽容器里会一字一行、图标 shader 丢掉 alpha 会变黑块、音频跨域要靠 CDN 回 CORS 头。'
---

刷到一个很喜欢的项目：有人用 Three.js 做了自己 3D 版的工作间，能拖椅子、开窗、开空调、翻书、放歌，还能玩一局小游戏。看完第一反应是“我也想有一个”，于是把它 fork 下来改成了自己的版本。

成品在这儿：**[3droom.muyudada.dpdns.org](https://3droom.muyudada.dpdns.org/)**

![3D 小屋的开场页](/assets/images/posts/3droom/01-intro.jpg)

这篇文章记录整个改造过程：哪些是改代码能解决的，哪些必须动素材，以及几个不看源码根本想不到的坑。

## 一、这个壳子是什么

原项目 [Snokke/my-interactive-workspace](https://github.com/Snokke/my-interactive-workspace)，MIT 协议，纯前端：

| 项 | 值 |
| --- | --- |
| 构建 | Vite 4，`npm run build` → `dist` |
| 3D | Three.js 0.150 |
| 2D 游戏 | Blacksmith 2D |
| 物理 | cannon-es |
| 面板 | Tweakpane 3 |
| 体积 | 约 94 MB（15 MB 视频 + 6 MB 音频 + 模型贴图） |

`vite.config.js` 里已经写了 `base: './'`，所以放根域名还是子目录都不会白屏，这点很省心。

## 二、跑起来，以及部署时踩的坑

本地就三条命令：

```bash
git clone <你的 fork>
cd my-interactive-workspace
npm install && npm start   # 5173
```

部署到 Vercel 只要确认三项，其余留默认：Framework `Vite`、Build `npm run build`、Output `dist`。建议把 Node 固定到 20.x，仓库快 100 MB，第一次构建会等挺久。

> [!WARNING] 两个真实坑
> **1. `git clone` 可能被墙到怀疑人生。** 我这边代理放行了 `codeload.github.com` 却拦掉了 `github.com` 的 git 端点，报 `CONNECT tunnel failed, response 502`。绕法是直接下 tarball：
>
> ```bash
> curl -L -o mw.tar.gz https://codeload.github.com/<owner>/<repo>/tar.gz/refs/heads/main
> ```
>
> **2. 批量删除会卡住构建。** 某些环境里 `vite build` 清理旧 `dist` 时被安全策略拦下，先手动删掉 `dist` 再构建即可。

## 三、内容替换：把散落的个人信息收成一个文件

原项目的名字、邮箱、社交链接散在五六个文件里。第一件事是把它们抽出来，新建 `src/core/configs/profile-config.js`：

```js
const BLOG = 'https://muyudada.dpdns.org';

const PROFILE = {
  nameIntro: '牧屿',
  occupation: '前端开发者',
  blog: `${BLOG}/`,
  blogArchive: `${BLOG}/archive/`,
  github: 'https://github.com/MuyuDada',
  email: 'muyu_dada@qq.com',
  cv: '/pdf/muyudada-about.pdf',
};
```

然后让开场动画、桌面纸张、社交立体图标、显示器入口全部读它。改完以后再想换名字，只动一处。

## 四、汉化：126 条文案，和中文换行的坑

控制面板是 Tweakpane 生成的，文案全在 `title:` / `label:` 里，一共 126 条。**不能全局字符串替换**——同一个 `'Chair'` 既是面板标题，也是模型里 `meshName` 的查找键，改了 3D 就找不到物体。

正确做法是只替换属性前缀：

```js
for (const prop of ['title', 'label', 'debugFolderLabel']) {
  src = src.split(`${prop}: '${en}'`).join(`${prop}: '${zh}'`);
}
```

整个项目里**只有一处**按名字查找面板项（`GUIHelper.getFolder('Active objects')`），把它同步成中文就行，其余都是直接引用对象。

> [!TIP] 中文一字一行的原因
> 开场按钮的父容器宽度是 0（子元素全是绝对定位），英文原本靠 `&nbsp;` 当作一个不可断词才保持单行。换成“播放开场”后，每个汉字都是断行点，于是竖着排成四行。加一行 `white-space: nowrap` 就解决了。

## 五、桌面那张纸：先量坐标，再做 PDF

书桌上有一张 PDF，点上去会放大。它有三个隐形热区（邮箱、链接、打开原文），位置是写死在 3D 坐标里的——**直接换 PDF，热区就会对不上文字**。

我的做法是先拿 pdfjs 把原 PDF 的文字坐标量出来：

```js
const tc = await page.getTextContent();
for (const item of tc.items) {
  const nx = item.transform[4] / vp.width;        // 横向占比
  const nyTop = 1 - item.transform[5] / vp.height; // 距顶部占比
  console.log(nx.toFixed(3), nyTop.toFixed(3), item.str);
}
```

拿到邮箱在 `14.6%`、链接在 `16.3%` 的位置后，用 Chrome 无头模式把一份 HTML 打成 PDF，把这两行**排到同样的百分比高度**。这样热区还是刚好盖在文字上。

```bash
chrome --headless --no-pdf-header-footer \
  --print-to-pdf=public/pdf/muyudada-about.pdf docs/about-page.html
```

## 六、两块屏幕：贴图尺寸不能随便改

显示器和笔记本屏幕上的内容，本质是**贴图**。改的时候发现两个反直觉的点：

**1. 配置里的尺寸是死代码。** `monitor-config.js` 里那些 `area: { position, size }` 写了半天，实际上没有任何代码在用——面片大小是建模时就定死在 `room.glb` 里的。所以换贴图只要**保持原分辨率**就不会变形：显示器 `922×518`、图标 `128×128`、笔记本 `518×324`、歌单行 `300×47`。

**2. 图标材质的 shader 会吃掉 alpha。** 图标叠了一层闪光扫光的 shader，里面写死了 `vec4(uColor, 1.0)`，带透明的 PNG 会被渲染成黑块。改成保留贴图 alpha 即可，不透明贴图行为完全不变：

```glsl
vec4 texel = texture2D(uTexture, vUv);
gl_FragColor = mix(vec4(texel.rgb * uColor, texel.a),
                   vec4(uSparkleColor, texel.a), line);
```

显示器最终做成“博客桌面”：壁纸是博客首页横幅（清晰主图 + 底部渐隐进模糊同图），六个图标是博客各页面的缩略图，点击直接跳到归档 / 项目 / 相册 / 关于。

![换了博客内容的显示器](/assets/images/posts/3droom/02-monitor.jpg)

## 七、笔记本：做成真能联网的播放器

这是花时间最多的一块。一开始只是把界面画得像播放器，但“看起来像”和“真的能播”是两回事。

### 拿到歌单

博客的音乐页用的是 Meting 接口，直接复用同一个服务：

```js
const API = 'https://api.qijieya.cn/meting/?server=netease&type=playlist&id=3778678';
const list = await (await fetch(API)).json();
// [{ name, artist, url, pic, lrc }, ...] 共 200 首
```

接口带 `Access-Control-Allow-Origin: *`；音频地址会 302 到网易云 CDN，**带 `Origin` 请求头时 CDN 也会回 CORS 头**——这是能不能用 Web Audio 解码的关键。确认这一点后，就能沿用项目原有的 `PositionalAudio`，连音箱的频谱可视化都保留下来：

```js
const buffer = await new Promise((resolve) => {
  new THREE.AudioLoader().load(url, resolve, undefined, () => resolve(null));
});
```

### 只有三个格子怎么办

模型里就三个歌单面片（`laptop_screen_music_01/02/03`），加不了第四行。于是做成**三格滑动窗口**：窗口在整张歌单上移动，播完自动 +1，F7 / F9 手动前后切换，已经解码过的会缓存。

三行歌的贴图也不是静态图了，而是运行时用 canvas 画好再写回资源表——这样原有的“切歌换图”逻辑一行都不用改：

```js
Loader.assets[`screens/laptop/laptop-music-0${i}-playing`] = canvasTexture;
```

屏幕本身同理：静态贴图只保留播放器外壳，封面、歌名、歌手、进度条全部实时绘制。

![笔记本上的在线音乐播放器](/assets/images/posts/3droom/03-laptop.jpg)

> [!TIP] 一个容易忽略的状态问题
> 滑窗之后会出现“同一格换了另一首歌”的情况。原来的播放逻辑会把它当成“同一首歌的暂停/继续”，点了没反应。加一个「这次载入的是哪个 url」的判断，变了就重新载入 buffer，问题才解决。

## 八、日历：它是画出来的，不是贴图

墙上那本日历其实是 `canvas` 实时绘制的——`_drawCalendar()` 里取当前日期，用 `fillText` 把月份、日期、年份画上去。所以汉化就是改代码：

```js
context.fillText(`${month} 月`, width * 0.5, height * 0.14);
context.fillText(weekday, width * 0.5, height * 0.68);  // 新增星期
context.fillText(`${year} 年`, width * 0.5, height * 0.885);
```

顺手把画布分辨率从 `0.2` 提到 `0.5`（字号按基准倍率等比换算），墙上的字清楚了不少。

![中文日历](/assets/images/posts/3droom/04-calendar.jpg)

## 九、收尾：挂到导航栏

最后把它加进博客导航的「链接」菜单。排序时纠结了一下——按字数排，`GitHub`（6 字符）会排在「个人主页」（4 字）后面，看着很别扭；中文一个字约等于两个字母宽。最后用 canvas 量了实际渲染宽度再排：

| 名称 | 实测宽度 |
| --- | --- |
| Gitee | 40 px |
| GitHub | 55 px |
| 个人主页 / 个人网盘 / 个人图床 / 交互小屋 / 站点检测 | 64 px |
| Folia播放器 | 84 px |

按观感排，`GitHub` 自然落在前面，顺眼多了。

## 踩坑清单

| 现象 | 原因 | 解法 |
| --- | --- | --- |
| `git clone` 502 / 握手失败 | 代理只放行 codeload | 下 tarball 解压 |
| 构建时删不掉 `dist` | 批量删除被安全策略拦 | 手动删目录再构建 |
| 中文按钮竖排 | 父容器宽度 0 + 汉字可断行 | `white-space: nowrap` |
| 透明贴图变黑块 | shader 写死 alpha=1 | 输出贴图 alpha |
| 换 PDF 后热区错位 | 热区坐标写死在 3D 里 | 先量原 PDF 文字坐标 |
| 点歌没反应 | 同格换歌被当成暂停/继续 | 比对已载入的音频 url |
| 贴图变形 | 改了分辨率 | 与模型面片尺寸保持一致 |

## 最后

这类“拿来改”的项目，大部分时间其实花在两件事上：**搞清楚哪些是数据、哪些是写死的**，以及**别在动素材的时候把交互弄坏**。真正写新功能的时间反而不多。

如果要接着折腾，下一步大概是把储物柜里那张照片换掉——不过它是烘焙进贴图的，得回 Blender 重渲，属于另一个量级的工作了。
