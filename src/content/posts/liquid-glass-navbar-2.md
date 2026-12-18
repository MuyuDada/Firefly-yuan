---
title: "给博客导航栏复刻 Apple 液态玻璃 2.0：Q 弹胶囊与下拉液态展开"
published: 2026-12-18
draft: false
pinned: false
description: "在 1.0 的毛玻璃 + SVG 折射基础上，2.0 把导航栏从静态玻璃推进到会呼吸的交互层：玻璃底板与折射层分离、胶囊 Q 弹膨胀、药丸果冻回弹、下拉菜单从触发器中心液态鼓胀展开；同时解决 blur=0 失去折射、Lightning CSS 吞掉无前缀 backdrop-filter、will-change: opacity 制造 backdrop root 等生产环境暗坑。"
image: "api"
tags:
  - CSS
  - SVG
  - 液态玻璃
  - 动效
category: "页面改造"
series: "Firefly 魔改实录"
aiSummary: "本文是 Liquid Glass 导航栏 2.0 升级教程：在 1.0 的毛玻璃 + SVG 折射基础上，把玻璃拆成独立底板与 ::before 折射层，让导航岛悬停/按下时只膨胀玻璃、不缩放内容；加入按钮回弹、指示药丸果冻动画，以及从触发器中心鼓胀展开的下拉玻璃菜单（含 --dd-origin-x 原点和选项逐项上浮）。同时把 data-glass 与模糊度解耦，blur=0 仍保留折射；并记录 Lightning CSS 吞掉无前缀 backdrop-filter、will-change: opacity 制造 backdrop root、旧浮层规则叠成双层玻璃、:has() 守卫导致中间岛只有边缘膨胀等生产踩坑与调试方法。"
---

上一篇[《给博客导航栏复刻 Apple 液态玻璃（Liquid Glass）》](/posts/liquid-glass-navbar/)解决的是"像不像"：用 `backdrop-filter` 做磨砂，再用 `feTurbulence` + `feDisplacementMap` 把磨砂后的背景扭曲一下，让三段岛式导航栏有了液态玻璃的质感。

但那套玻璃是**静态**的。鼠标移上去，只是按钮变个色；点开下拉菜单，面板按普通浮层淡入；把模糊度拉到 0，折射也跟着一起没了。

2.0 解决的是"活不活"：

- 导航岛悬停时，**只有玻璃在膨胀回弹**，文字和下拉面板保持原尺寸；
- 菜单和工具按钮有轻微的按压回弹，主题图标会弹簧旋转；
- 指示药丸切换目标时，除了平滑位移，还会做一次果冻式的挤压拉伸；
- 下拉菜单的玻璃底板从触发器底部鼓胀展开，选项再逐项上浮；
- 模糊度归零只关掉霜化模糊，**液态折射仍然保留**；
- 顺手修掉了几个只在生产构建或特定浏览器里才暴露的坑。

这篇 2.0 教程假设你已经了解 1.0 的基本原理。SVG 滤镜的逐行拆解、最小单文件示例和设置面板滑块的完整实现，可以回上一篇看；本文把重点放在 2.0 新增的结构、动效和踩坑上，代码片段都来自当前仓库的真实实现。

## 一、2.0 改了什么

先给一张总表，方便对照自己 1.0 的版本要不要升级。

| 能力 | 1.0 | 2.0 |
| --- | --- | --- |
| 玻璃结构 | 岛本体负责底色/阴影，`::before` 负责滤镜 | 底色/描边/投影拆到独立 `.navbar-island-plate`，`::before` 只留模糊和折射 |
| 悬停反馈 | 按钮变色，玻璃本身不动 | 玻璃板与折射层一起 `scale` 到 1.07，按下 1.11，沿过冲曲线回弹 |
| 按钮手感 | `active:scale` 硬切 | 按钮悬停微鼓、按下压扁，松手弹簧复位 |
| 指示药丸 | 平滑位移 + 宽高过渡 | 位移之外再加一次 `navbar-highlight-jelly` 果冻动画 |
| 下拉菜单 | 面板整体淡入/位移 | 玻璃底板从触发器中心鼓胀到整块面板，内容不缩放 |
| 下拉选项 | 一起出现 | 逐项上浮，延迟按 `130ms + i * 38ms` 递增 |
| 模糊度 = 0 | `data-glass=off`，折射一起关闭 | 只关霜化模糊，保留液态折射 |
| 生产构建 | 可用 | 修复前缀合并、`will-change` backdrop root、旧面板规则叠加等暗坑 |

如果只看一句总结：**1.0 做的是"一块玻璃"，2.0 做的是"一块会动、而且动起来不会把内容带歪的玻璃"。**

## 二、底层没变：blur + displacement 的套娃

不管动效怎么加，玻璃的底层公式还是那两句：

```css
backdrop-filter: blur(3px) saturate(1.6);  /* 先糊掉元素背后的内容 */
filter: url(#navbar-glass-distortion);      /* 再把糊掉的结果扭曲 */
```

SVG 滤镜本体也和 1.0 一样，躺在 DOM 里宽高为 0，不占布局：

```html
<svg aria-hidden="true" focusable="false" width="0" height="0" style="position:absolute">
  <defs>
    <filter id="navbar-glass-distortion" x="0%" y="0%" width="100%" height="100%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.01 0.01" numOctaves="1" seed="5" result="noise" />
      <feGaussianBlur in="noise" stdDeviation="3" result="soft-noise" />
      <feComponentTransfer in="soft-noise" result="displacement-map">
        <feFuncR type="linear" slope="3.5" intercept="-1.25" />
        <feFuncG type="linear" slope="3.5" intercept="-1.25" />
      </feComponentTransfer>
      <feDisplacementMap in="SourceGraphic" in2="displacement-map" scale="150" xChannelSelector="R" yChannelSelector="G" />
    </filter>
  </defs>
</svg>
```

几个关键点再强调一次：

- `feTurbulence` 造噪声，`baseFrequency` 控制波纹密度；
- `feGaussianBlur` 把噪声磨平，否则位移会像碎玻璃渣；
- `feComponentTransfer` 把挤在 0.5 附近的噪声值拉满量程，少了这一步折射会非常弱；
- `feDisplacementMap` 的 `scale` 控制位移幅度，`xChannelSelector="R"`、`yChannelSelector="G"` 决定用噪声的哪两个通道挪像素。

以及那条贯穿全文的结构原则：**滤镜只挂在 `::before` 上，元素本体不碰 `backdrop-filter`；不要让玻璃层成为后代玻璃的 backdrop root。**

1.0 里已经踩过"面板本体带 `backdrop-filter`，导致面板里的搜索框/主题面板玻璃失效"的坑。2.0 把这条原则又往前推了一步：**连玻璃自己的底色和描边，也要和折射层分开。**

## 三、结构升级：把玻璃拆成"底板"和"折射层"

### 为什么 1.0 的结构不够用了

1.0 的岛是这样的：

```css
.navbar-island {
    background: var(--navbar-island-bg, ...);
    box-shadow: inset 0 0 0 1.5px ... , 0 2px 8px ...;
}
.navbar-island::before {
    backdrop-filter: blur(...) saturate(1.6);
    filter: url(#navbar-glass-distortion);
}
```

静态看没问题，但要做"胶囊膨胀"就会遇到两个麻烦：

1. 直接 `scale` 整个 `.navbar-island`，岛里的按钮文字、下拉面板会跟着一起放大，文字被拉糊，面板位置也会漂；
2. 把底色/阴影和滤镜都塞在 `::before` 上，SVG 位移会把描边和阴影一起扭，边缘容易出现黑色撕裂或脏边。

所以 2.0 把岛拆成三层。

### 三层结构

```html
<div class="navbar-island navbar-island--glass navbar-menu-island">
    <!-- 第 1 层：底板，只负责底色、白圈、投影，以及 Q 弹缩放 -->
    <span class="navbar-island-plate" aria-hidden="true"></span>
    <!-- 第 2 层：指示药丸 -->
    <span class="navbar-menu-highlight" aria-hidden="true"></span>
    <!-- 第 3 层：真正的内容 -->
    <a class="btn-plain">主页</a>
    <button class="dropdown-trigger">文章</button>
    ...
</div>
```

对应 CSS：

```css
/* 岛本体退成纯容器：不再自己画背景和阴影 */
html[data-ui-theme="firefly"] .navbar-island,
html:not([data-ui-theme]) .navbar-island {
    background: transparent;
    box-shadow: none;
    isolation: isolate;
}

/* 底板：底色 + 白圈内衬 + 轻投影 */
html[data-ui-theme="firefly"] .navbar-island-plate,
html:not([data-ui-theme]) .navbar-island-plate {
    display: block;
    position: absolute;
    inset: 0;
    z-index: -2;
    border-radius: 9999px;
    pointer-events: none;
    background: var(--navbar-island-bg, color-mix(in oklch, var(--card-bg) 26%, transparent));
    box-shadow:
        inset 0 0 0 1.5px var(--navbar-island-ring, rgba(255, 255, 255, 0.4)),
        0 2px 8px rgba(0, 0, 0, 0.22);
    transform-origin: center;
    transition:
        background-color 0.36s cubic-bezier(0.22, 1, 0.36, 1),
        box-shadow 0.36s cubic-bezier(0.22, 1, 0.36, 1),
        scale 0.46s cubic-bezier(0.22, 1.9, 0.36, 1);
}

/* 折射层：只负责模糊 + 扭曲，不画底色 */
.navbar-island::before {
    content: "";
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: inherit;
    pointer-events: none;
    backdrop-filter: blur(var(--navbar-glass-blur, 18px)) saturate(1.6);
    clip-path: inset(0 round 9999px);
    will-change: backdrop-filter;
    transform-origin: center;
    transition: scale 0.46s cubic-bezier(0.22, 1.9, 0.36, 1);
}

html[data-glass-distortion="on"] #navbar[data-glass="on"] .navbar-island::before {
    filter: url(#navbar-glass-distortion);
}
```

层级刚好是：

```text
.navbar-island（isolation: isolate）
  ├─ .navbar-island-plate   z-index: -2  ← 底色/描边/投影
  ├─ ::before               z-index: -1  ← 模糊 + 折射
  └─ 内容 / 药丸             z-index: 0+  ← 文字永远锐利
```

`isolation: isolate` 把这三层关在同一个层叠上下文里，负 `z-index` 不会跑到页面其他元素后面去。

### 为什么底板不直接用 `::before` 画背景

这是 2.0 里最值得记住的一个取舍：**带 SVG 滤镜的伪元素不要同时承担底色和描边。**

`filter: url(#...)` 处理的是元素最终画出来的整张图。如果 `::before` 自己带 `background` 和 `box-shadow`，位移滤镜会把白圈和投影一起扭曲，圆角边缘会出现黑色撕裂或模糊的脏边；把底色移到独立的 `.navbar-island-plate` 后，`::before` 里只有 `backdrop-filter` 的输出，滤镜扭的就是纯粹被模糊的背景，边缘干净很多。

另外，底板只对原生主题（`data-ui-theme="firefly"` 或没有设置 UI 主题）显示。动物岛、春节主题这些不需要玻璃的主题仍然走自己的样式，不会被这块底板影响。

## 四、Q 弹胶囊：只让玻璃动，不让内容动

结构拆好之后，悬停膨胀就很简单了：**只对底板和 `::before` 做 `scale`，内容完全不动。**

```css
@media (hover: hover) {
    html[data-ui-theme="firefly"] .navbar-island:hover > .navbar-island-plate,
    html[data-ui-theme="firefly"] .navbar-island:hover::before,
    html:not([data-ui-theme]) .navbar-island:hover > .navbar-island-plate,
    html:not([data-ui-theme]) .navbar-island:hover::before {
        scale: 1.07;
    }
}

html[data-ui-theme="firefly"] .navbar-island:active > .navbar-island-plate,
html[data-ui-theme="firefly"] .navbar-island:active::before,
html:not([data-ui-theme]) .navbar-island:active > .navbar-island-plate,
html:not([data-ui-theme]) .navbar-island:active::before {
    scale: 1.11;
}
```

几个细节：

- 用独立的 `scale` 属性，而不是 `transform: scale()`。Tailwind v4 里 `translate`、`rotate`、`scale` 都是独立属性，用 `scale` 可以单独过渡，也不会覆盖元素上已有的 `translate` / `transform`。
- 过冲曲线用 `cubic-bezier(0.22, 1.9, 0.36, 1)`：后半段的控制点大于 1，会先冲过目标值再回弹，比普通的 `ease-out` 更有"Q 弹"感。
- `@media (hover: hover)` 是给触屏设备准备的。手机上没有真正的悬停，不加这个判断，点一下按钮后岛可能一直停在放大状态。
- 底板和 `::before` 必须一起 `scale`，否则会出现"底色变大了、折射层还是原尺寸"的错位。

### 按钮也要有手感

岛本身会弹，按钮不能还是硬切。按钮的缩放曲线换成了回弹更明显的 `cubic-bezier(0.34, 1.56, 0.64, 1)`：

```css
.navbar-island .btn-plain {
    transition:
        color 0.18s ease,
        background-color 0.22s ease,
        box-shadow 0.22s ease,
        scale 0.36s cubic-bezier(0.34, 1.56, 0.64, 1);
}

/* 菜单项：悬停微鼓，按下轻压 */
.navbar-menu-island .dropdown-container > .btn-plain:hover {
    scale: 1.03;
}
.navbar-menu-island .dropdown-container > .btn-plain:active {
    scale: 0.96;
}

/* 工具岛按钮：悬停微鼓，按下压扁 */
:is(
    .navbar-island > button.btn-plain,
    .navbar-island #scheme-switch,
    .navbar-island #search-switch
):hover {
    scale: 1.05;
}
:is(
    .navbar-island > button.btn-plain,
    .navbar-island #scheme-switch,
    .navbar-island #search-switch
):active {
    scale: 0.93;
}

/* 主题切换图标：悬停时弹簧旋转 30° */
.navbar-island #scheme-switch svg {
    transition: transform 0.42s cubic-bezier(0.22, 1.4, 0.36, 1);
}
.navbar-island #scheme-switch:hover svg {
    transform: rotate(30deg);
}

/* 下拉箭头翻转也带一点过冲 */
.navbar-menu-island .dropdown-arrow {
    transition:
        rotate 0.36s cubic-bezier(0.34, 1.56, 0.64, 1),
        transform 0.36s cubic-bezier(0.34, 1.56, 0.64, 1);
}
```

按钮的缩放幅度都很克制：菜单项悬停只放大 3%，工具按钮 5%，按下压到 0.93–0.96。幅度太大反而会显得廉价，微小的过冲加上合适的曲线就足够"弹"了。

## 五、指示药丸：位移之外再加一次果冻

菜单岛的指示药丸和两侧岛的侧边高亮，1.0 里已经有平滑位移和宽高过渡了。2.0 在切换目标时额外加了一次果冻动画：

```css
@keyframes navbar-highlight-jelly {
    0%   { scale: 1 1; }
    28%  { scale: 1.08 0.88; }
    52%  { scale: 0.96 1.07; }
    74%  { scale: 1.025 0.98; }
    100% { scale: 1 1; }
}

.navbar-menu-highlight.is-jelly,
.navbar-side-highlight.is-jelly,
.navbar-dropdown-highlight.is-jelly {
    animation: navbar-highlight-jelly 560ms cubic-bezier(0.25, 0.8, 0.3, 1);
}
```

它和位移叠加在一起：药丸先滑向新目标，同时在 560ms 内做一次"压扁 → 拉长 → 回弹"的挤压拉伸，视觉上就像一颗有弹性的果冻被甩过去。

JS 侧要控制触发时机，不能每次 `pointerover` 都重播：

```ts
/** 指示药丸切换目标时触发一次果冻回弹动画 */
function pulseNavbarHighlight(element: HTMLElement) {
    element.classList.remove("is-jelly");
    // 强制回流，保证连续切换时动画能重新开始
    void element.offsetWidth;
    element.classList.add("is-jelly");
    element.addEventListener("animationend", () => element.classList.remove("is-jelly"), { once: true });
}
```

在 `moveHighlight` 里用 `lastTarget` 记录上一次的目标：

```ts
const changed = target !== lastTarget;
lastTarget = target;

if (!initialized) {
    initialized = true;
    requestAnimationFrame(() => highlight.dataset.ready = "true");
} else if (changed) {
    pulseNavbarHighlight(highlight);
}
```

这里有两个容易忽略的点：

1. **只在目标变化时触发。** 鼠标在同一个按钮内部移动也会不断触发 `pointerover`，如果不比较 `target`，果冻动画会一直重播，看起来像在抽搐。
2. **强制回流。** 连续快速切换时，如果只是 `classList.add`，浏览器可能把两次动画合并；`void element.offsetWidth` 读一次布局，让动画能重新开始。

`prefers-reduced-motion` 下，果冻动画和药丸的过渡都会被关闭：

```css
@media (prefers-reduced-motion: reduce) {
    .navbar-menu-highlight[data-ready="true"],
    .navbar-side-highlight[data-ready="true"],
    .navbar-dropdown-highlight[data-ready="true"] {
        transition: none;
    }
    .navbar-menu-highlight.is-jelly,
    .navbar-side-highlight.is-jelly,
    .navbar-dropdown-highlight.is-jelly {
        animation: none;
    }
}
```

## 六、下拉菜单：GlassSelect 式液态展开

这是 2.0 改动最大的部分。

1.0 的下拉面板是整块 `.dropdown-content` 做淡入 + 位移；2.0 想要的是"从触发器底部鼓出来"的液态效果，类似 GlassSelect：**闭合时缩成触发器底边中心的一小颗玻璃，展开时鼓胀到整块面板，并带过冲回弹。**

### 1. 只缩放玻璃，不缩放文字

第一版我把 `transform: scale()` 直接加在 `.navbar-dropdown-content` 上，结果整个面板连同文字一起被压扁再拉长，选项文字在动画过程中明显变形。后来改成和导航岛一样的思路：**面板本体只负责布局，玻璃视觉全部交给内部的 `.dropdown-glass` 底板。**

DOM 结构：

```html
<div class="dropdown-menu" data-dropdown-menu>
    <DropdownPanel class="dropdown-content navbar-dropdown-content">
        <span class="dropdown-glass" aria-hidden="true"></span>
        <span class="navbar-dropdown-highlight" aria-hidden="true"></span>
        {children.map(...)}
    </DropdownPanel>
</div>
```

### 2. 面板本体：清掉旧的浮层玻璃

`.dropdown-content` 和 `.float-panel` 上原本有一套全局的毛玻璃规则（亮色 55% 白底、暗色 60% 深灰底、`::before` 上的 `backdrop-filter`）。如果不处理，下拉菜单会出现"旧玻璃 + 新玻璃"两层叠加，背景颜色怎么调都对不上导航栏。

```css
/* 面板本体只负责布局与定位，玻璃视觉全部交给 .dropdown-glass */
#navbar .navbar-menu-island .navbar-dropdown-content {
    z-index: 1;
    isolation: isolate;
    overflow: visible;
    background: transparent !important;
    border-color: transparent !important;
    box-shadow: none !important;
    -webkit-backdrop-filter: none !important;
    backdrop-filter: none !important;
    translate: none;
}

#navbar .navbar-menu-island .navbar-dropdown-content::before {
    display: none !important;
}
```

逐条解释：

- `background / border / box-shadow` 全部清空，是因为旧规则带了 `!important`，这里必须用 `#navbar` 提高优先级并用 `!important` 压过去；
- `backdrop-filter: none` 是为了防止面板本体变成 backdrop root，让内部 `.dropdown-glass::before` 能采样到真正的页面背景；
- `translate: none` 是给 Tailwind v4 擦屁股：`.dropdown-content` 基类里有 `translate-y-[-8px]`，打开时变成 `translate-y-0`，这是独立的 `translate` 属性，写 `transform: none` 覆盖不了它；
- `isolation: isolate` 保留，用来把玻璃底板和选项的 `z-index` 关在面板内部。

### 3. 玻璃底板：和导航岛完全同一套配方

```css
#navbar .navbar-menu-island .dropdown-glass {
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: inherit;
    pointer-events: none;
    background: var(--navbar-island-bg, color-mix(in oklch, var(--card-bg) 26%, transparent));
    box-shadow:
        inset 0 0 0 1.5px var(--navbar-island-ring, rgba(255, 255, 255, 0.4)),
        0 2px 8px rgba(0, 0, 0, 0.22);
    /* 原点落在触发器底边中心 */
    transform-origin: var(--dd-origin-x, 50%) -8px;
    transform: translate3d(0, 0, 0) scale(0.45, 0.2);
    opacity: 0;
    transition:
        transform 460ms cubic-bezier(0.22, 1.9, 0.36, 1),
        opacity 160ms ease;
    /* 只能写 transform：写 will-change: opacity 会让它成为 backdrop root */
    will-change: transform;
}

#navbar .navbar-menu-island .dropdown-glass::before {
    content: "";
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: inherit;
    pointer-events: none;
    -webkit-backdrop-filter: blur(var(--navbar-glass-blur, 18px)) saturate(1.6);
    backdrop-filter: blur(var(--navbar-glass-blur, 18px)) saturate(1.6);
    /* 位移会把玻璃推出圆角，滤镜后二次裁剪 */
    clip-path: inset(0 round var(--radius-large, 16px));
    will-change: backdrop-filter;
}

html[data-glass-distortion="on"] #navbar .navbar-menu-island .dropdown-glass::before {
    filter: url(#navbar-glass-distortion);
}
```

几个数值和导航岛是对齐的：

- 底色：`color-mix(in oklch, var(--card-bg) 26%, transparent)`；
- 白圈：`inset 0 0 0 1.5px var(--navbar-island-ring, rgba(255, 255, 255, 0.4))`；
- 投影：`0 2px 8px rgba(0, 0, 0, 0.22)`；
- 模糊：`blur(var(--navbar-glass-blur, 18px)) saturate(1.6)`；
- 折射：同一个 `#navbar-glass-distortion`。

### 4. 展开与收起：同一条弹簧曲线

```css
#navbar .navbar-menu-island .dropdown-container:hover .dropdown-glass,
#navbar .navbar-menu-island .dropdown-container:focus-within .dropdown-glass {
    transform: translate3d(0, 0, 0) scale(1, 1);
    opacity: 1;
    transition:
        transform 460ms cubic-bezier(0.22, 1.9, 0.36, 1),
        opacity 100ms ease-out;
}
```

闭合时是 `scale(0.45, 0.2)`：横向缩到 45%，纵向压到 20%，像一颗贴在按钮下面的小玻璃滴。展开时回到 `scale(1, 1)`，`cubic-bezier(0.22, 1.9, 0.36, 1)` 会让它先鼓过头再收回来。

注意**收起和展开用的是同一条曲线、同样的 460ms**。1.0 里我试过展开用一套曲线、收起用另一套，结果鼠标移开时玻璃像"啪"一下消失，和展开的弹性完全对不上。动效的质感很大一部分来自"进出对称"。

### 5. 原点：`--dd-origin-x` 和那个 `-8px`

`.dropdown-menu` 有 `padding-top: 8px`，所以面板顶边其实在触发器底边下方 8px。`transform-origin` 写成：

```css
transform-origin: var(--dd-origin-x, 50%) -8px;
```

`-8px` 刚好把这 8px 的间距抵消掉，让缩放原点落回**触发器底边中心**。这样闭合时的小玻璃滴看起来是贴着按钮下沿的，而不是悬在下面 8px 的地方。

`--dd-origin-x` 由 JS 算出来，因为每个菜单项的宽度和位置都不一样：

```ts
function initNavbarDropdownOrigins() {
    const menuIsland = document.querySelector<HTMLElement>(".navbar-menu-island");
    if (!menuIsland) return;

    const updateOrigin = (container: HTMLElement) => {
        const trigger = container.querySelector<HTMLElement>(":scope > .dropdown-trigger, :scope > .btn-plain");
        if (!trigger) return;
        const originX = trigger.offsetLeft + trigger.offsetWidth / 2;
        container.style.setProperty("--dd-origin-x", `${originX}px`);
    };

    const updateAll = () => {
        menuIsland.querySelectorAll<HTMLElement>(".dropdown-container").forEach((container) => {
            if (container.querySelector(".dropdown-menu")) updateOrigin(container);
        });
    };

    if (menuIsland.dataset.ddOriginBound !== "true") {
        menuIsland.dataset.ddOriginBound = "true";
        const onEnter = (event: Event) => {
            if (!(event.target instanceof Element)) return;
            const container = event.target.closest<HTMLElement>(".dropdown-container");
            if (container && container.querySelector(".dropdown-menu")) updateOrigin(container);
        };
        menuIsland.addEventListener("pointerenter", onEnter, true);
        menuIsland.addEventListener("focusin", onEnter, true);
        window.addEventListener("resize", updateAll);
    }
    updateAll();
}

initNavbarDropdownOrigins();
document.addEventListener("astro:page-load", initNavbarDropdownOrigins);
document.fonts?.ready.then(initNavbarDropdownOrigins);
```

几个细节：

- 用 `offsetLeft + offsetWidth / 2` 而不是 `getBoundingClientRect()`，因为 `offsetLeft` 是相对 `.dropdown-container`（`position: relative`）的，不受页面滚动影响，也不用做额外的坐标换算；
- `pointerenter` 和 `focusin` 都监听，键盘打开下拉时原点也要正确；
- `astro:page-load` 和 `document.fonts.ready` 都重新算一次：Swup 切页会换 DOM，字体加载完成后按钮宽度会变，原点不能停留在旧值上。

中途我还试过给面板加一条"连接颈部"的伪元素，想让玻璃滴和面板之间有个拉伸的连接。结果那条脖子在动画中看起来像一块悬空的果冻，反而很脏，最后删掉了。现在的做法是让底板直接从触发器底边鼓出来，不再需要单独的连接件。

### 6. 选项逐项上浮，但不参与缩放

```css
.navbar-menu-island .navbar-dropdown-content .dropdown-item {
    --dd-delay: 0ms;
    opacity: 0;
    translate: 0 -6px;
    transition:
        opacity 180ms ease var(--dd-delay),
        translate 460ms cubic-bezier(0.22, 1.9, 0.36, 1) var(--dd-delay),
        color 150ms ease,
        background-color 150ms ease;
}

.navbar-menu-island .dropdown-container:hover .navbar-dropdown-content .dropdown-item,
.navbar-menu-island .dropdown-container:focus-within .navbar-dropdown-content .dropdown-item {
    --dd-delay: calc(130ms + var(--dd-i, 0) * 38ms);
    opacity: 1;
    translate: 0 0;
}
```

每个选项只做 `opacity + translate`，不做 `scale`，所以文字始终是清晰的。延迟按 `--dd-i` 递增，第一项等 130ms（等玻璃底板鼓到差不多），后面的每项多等 38ms。

`--dd-i` 用 `nth-child` 设置：

```css
/* 前面两个子元素是 .dropdown-glass 和 .navbar-dropdown-highlight，
   所以第一个 .dropdown-item 是第 3 个子元素 */
.navbar-menu-island .navbar-dropdown-content > .dropdown-item:nth-child(3) { --dd-i: 0; }
.navbar-menu-island .navbar-dropdown-content > .dropdown-item:nth-child(4) { --dd-i: 1; }
/* ... 一直到 nth-child(14) */
```

这里很容易踩的坑是：**以为第一个选项是 `nth-child(1)`。** 玻璃底板和高亮药丸占了前两个位置，如果从 1 开始写，第一项会拿到错误的延迟，甚至所有项都延迟错位。

## 七、开关体系：blur = 0 仍保留液态折射

1.0 里判断玻璃是否存在的逻辑是：

```ts
const glassOn = blur > 0;
```

这导致一个很别扭的结果：把"玻璃模糊度"拉到 0，本来只想关掉霜化模糊，结果折射也一起没了，玻璃直接退回半透明底色。2.0 把"有没有玻璃面"和"模糊度是多少"彻底拆开。

### 两把开关的职责

| 开关 | 挂在哪 | 由什么决定 | 作用 |
| --- | --- | --- | --- |
| `#navbar[data-glass]` | 导航栏 | 当前壁纸/透明模式是否存在玻璃面 | 标记当前模式有没有玻璃面，并参与折射开关判断 |
| `html[data-glass-distortion]` | `:root` | `glassOn && scale > 0` | 控制折射总开关（岛、面板、首页图标共用） |

`--navbar-glass-blur` 只负责 `backdrop-filter` 里的 `blur()` 半径，和"有没有玻璃"无关。

### 服务端渲染时的判断

```ts
// 只要当前壁纸 / 透明模式存在玻璃面就开启（与模糊度解耦）
const navbarGlassOn =
    backgroundWallpaper.mode === "banner"
        ? navbarTransparentMode !== "none"
        : backgroundWallpaper.mode !== "none";
```

### 首帧内联脚本同步

Navbar 里的解析期内联脚本也要同步改成模式判断，否则刷新页面时会被旧的 `blur > 0` 逻辑改回去：

```js
const glassOn = wm !== "none" && !(wm === "banner" && mode === "none");
navbar.setAttribute("data-glass", glassOn ? "on" : "off");

// ...同步 SVG 参数后
document.documentElement.setAttribute(
  "data-glass-distortion",
  glassOn && scale > 0 ? "on" : "off",
);
```

### 运行时同步

`setting-utils.ts` 里判断"当前有没有玻璃面"的函数改成不看 blur：

```ts
/** 判断当前壁纸/透明模式下是否存在玻璃面（与模糊度无关：blur=0 仍保留液态折射） */
function navbarGlassSurfaceOn(): boolean {
    if (typeof document === "undefined") {
        return false;
    }
    const mode = document.documentElement.getAttribute("data-wallpaper-mode");
    if (mode === "none") {
        return false;
    }
    const navbar = document.getElementById("navbar");
    // banner 的 transparentMode=none 不渲染玻璃；overlay 的 data-transparent-mode 同样是 "none"，
    // 但它是全屏透明壁纸模式，毛玻璃由 main.css 强制提供
    if (
        mode === WALLPAPER_BANNER &&
        navbar?.getAttribute("data-transparent-mode") === "none"
    ) {
        return false;
    }
    return true;
}
```

切页/切换壁纸模式时也统一用这套逻辑：

```ts
// 玻璃面是否存在只取决于模式，与模糊度无关：blur=0 只是去掉霜化模糊，仍保留液态折射
const glassOn =
    mode !== WALLPAPER_NONE &&
    !(mode === WALLPAPER_BANNER && transparentMode === "none");
navbar.setAttribute("data-glass", glassOn ? "on" : "off");
applyNavbarGlassDistortionFlag(glassOn);
```

通用浮动面板（搜索、设置、主题面板等）的模糊度仍然保留一个 2px 下限：

```ts
document.documentElement.style.setProperty(
    "--navbar-panel-blur",
    `${Math.max(effectiveBlur, 2)}px`,
);
```

这样导航栏模糊度拉到 0 时，这些浮动面板依然有一点霜化，不会变成完全透明的文字贴在背景上。下拉菜单的 `.dropdown-glass` 则直接跟随 `--navbar-glass-blur`：blur = 0 时只去掉霜化模糊，`saturate()` 和折射仍然保留。

另外，动物岛和春节主题不需要玻璃，`navbar.css` 里对这两个主题单独把 `.dropdown-glass::before` 的 `filter` 置为 `none`，和 `no-glass.css` 保持一致。

## 八、2.0 踩坑实录：几个只在生产环境出现的坑

这部分是 2.0 最"贵"的内容。下面几个坑在开发模式下不一定复现，但一上生产构建就会出问题。

### 坑一：Lightning CSS 把无前缀的 `backdrop-filter` 吞了

**症状**：下拉面板的玻璃层、底色、描边都在，但完全没有模糊和折射。DevTools 里看 `::before` 的 `backdrop-filter` 计算值是 `none`。

**原因**：源码里我原本写的是：

```css
backdrop-filter: blur(var(--navbar-glass-blur, 18px)) saturate(1.6);
-webkit-backdrop-filter: blur(var(--navbar-glass-blur, 18px)) saturate(1.6);
```

生产构建时，Tailwind v4 背后的 Lightning CSS 做压缩，会把这两条合并成**只剩 `-webkit-backdrop-filter`**。Chromium（Chrome / Edge）不认这个前缀写法，计算值就是 `none`；而开发模式不做这层压缩，所以本地看起来是好的。

**修法**：把前缀版写在前面，标准属性写在后面：

```css
/* 顺序不能反：无前缀写在前面时，Lightning CSS 压缩会把它并成只剩 -webkit- 前缀 */
-webkit-backdrop-filter: blur(var(--navbar-glass-blur, 18px)) saturate(1.6);
backdrop-filter: blur(var(--navbar-glass-blur, 18px)) saturate(1.6);
```

导航岛那边为什么没出问题？因为 `.navbar-island::before` 源码里只写了一条无前缀声明，构建时会被自动补全成 `-webkit-` + 标准两条；而下拉玻璃层我手写了两条，顺序一反过来，压缩器就把标准的那条吃掉了。

**验证**：构建后直接看产物：

```bash
grep -o '\.dropdown-glass:before{[^}]*}' dist/_astro/Layout.*.css
```

必须同时看到 `-webkit-backdrop-filter` 和 `backdrop-filter`。

### 坑二：`will-change: opacity` 制造了一个 backdrop root

**症状**：`backdrop-filter` 的计算值已经不是 `none` 了，但下拉面板看起来还是平的——只有 26% 底色，后面的壁纸没有任何模糊和扭曲。

**原因**：`.dropdown-glass` 上原本写的是：

```css
will-change: transform, opacity;
```

其中 `opacity` 会让 `.dropdown-glass` 成为 **backdrop root**。它内部的 `::before` 虽然有 `backdrop-filter`，但只能采样到这个 backdrop root 内部的东西——也就是 `.dropdown-glass` 自己的那层 26% 底色，根本采样不到后面的页面。于是视觉上退化成一块纯半透明色块。

有趣的是，单独写 `will-change: transform` 不会触发这个问题；`isolation: isolate` 也不是元凶（我专门对比过保留/移除 `isolation` 的渲染结果，完全一致）。

**修法**：

```css
/* 只能写 transform：写 will-change: opacity 会让 .dropdown-glass 成为 backdrop root */
will-change: transform;
```

顺便给 `::before` 补上圆角二次裁剪：

```css
clip-path: inset(0 round var(--radius-large, 16px));
```

因为折射位移会把像素推到圆角弧线外的方角区域，不裁的话四个角会露出玻璃的方角残影。

**怎么快速验证**：在控制台临时插一层高对比斜条纹盖在导航栏后面，再打开下拉菜单：

```js
const el = document.createElement("div");
el.style.cssText =
  "position:fixed;inset:0;z-index:40;pointer-events:none;" +
  "background:repeating-linear-gradient(45deg,#111 0 12px,#fafafa 12px 24px);";
document.body.appendChild(el);
```

`#navbar` 是 `z-50`，这层 `z-index: 40` 的条纹刚好在导航栏和下拉面板后面、页面内容上面。如果导航岛里的条纹被扭曲了，而下拉面板里的条纹还是直的，就说明下拉玻璃的采样被隔离了，优先查 `will-change`、祖先的 `opacity` / `filter` / `backdrop-filter`。

### 坑三：旧的 `.float-panel` 规则叠出了一层"双层玻璃"

**症状**：下拉面板的背景颜色怎么调都和导航岛对不上，看起来更白/更灰，模糊也怪怪的。

**原因**：`.dropdown-content` 和 `.float-panel` 上有一组全局玻璃规则：

```css
html:not([data-wallpaper-mode="none"]) :is(.dropdown-content, .float-panel) {
    background: rgba(255, 255, 255, 0.55) !important;
    box-shadow: ... !important;
    border: 1px solid ... !important;
}
html:not([data-wallpaper-mode="none"]) :is(.dropdown-content, .float-panel)::before {
    backdrop-filter: blur(var(--navbar-panel-blur, 20px)) saturate(1.5);
}
```

这些规则本来是为通用浮层准备的，但下拉菜单现在有自己的 `.dropdown-glass`，如果不清掉，就会变成"旧面板玻璃 + 新玻璃底板"两层叠加。

**修法**：用 `#navbar .navbar-menu-island` 提高优先级，把面板本体的背景/边框/阴影/`backdrop-filter` 全部清空，并隐藏它自己的 `::before`：

```css
#navbar .navbar-menu-island .navbar-dropdown-content {
    background: transparent !important;
    border-color: transparent !important;
    box-shadow: none !important;
    -webkit-backdrop-filter: none !important;
    backdrop-filter: none !important;
}

#navbar .navbar-menu-island .navbar-dropdown-content::before {
    display: none !important;
}
```

### 坑四：中间的菜单岛只有边缘才会膨胀

**症状**：给导航岛加悬停膨胀后，左右两个岛都正常，只有中间的菜单岛很奇怪——鼠标在边缘时才会放大，或者整个岛的缩放行为不一致。

**原因**：一开始我加了一个守卫，想避免下拉菜单打开时岛还保持膨胀：

```css
.navbar-island:has(.dropdown-container:hover > .dropdown-menu) { ... }
```

问题是 `.dropdown-menu` 这个元素**一直都在 DOM 里**，只是通过 `opacity: 0` 和 `pointer-events: none` 隐藏。`:has()` 判断的是元素是否存在，不是是否可见，所以这个守卫几乎一直命中，把中间岛的缩放逻辑搅乱了。

**修法**：不再用 `:has()` 去判断下拉状态，而是回到 2.0 的分层结构——只对 `.navbar-island-plate` 和 `::before` 做 `scale`，内容不动。这样即使下拉菜单打开、菜单岛处于 hover 状态，膨胀的也只是玻璃，不会影响面板和文字。

### 坑五：Tailwind v4 的 `translate` 不是 `transform`

这是 1.0 就踩过、2.0 又遇到一次的老坑：

```css
.float-panel {
    @apply top-21 rounded-(--radius-large) ...;
}
.dropdown-content {
    @apply relative top-0 ... opacity-0 translate-y-[-8px];
}
```

Tailwind v4 把 `-translate-y-*` 编译成独立的 `translate` 属性，不是 `transform`。所以：

- 想清掉位移，写 `transform: none` 没用，要写 `translate: none`；
- `.float-panel` 基类里有个 `top-21`（84px），静态定位时不生效；`.dropdown-content` 改成 `relative` 后 `top` 立刻生效，整个面板会凭空下坠 84px，所以必须 `@apply relative top-0` 抵消。

## 九、动效参数速查

2.0 里用到的曲线和时长比较多，整理成一张表，调参时直接查：

| 对象 | 状态变化 | 曲线 | 时长 |
| --- | --- | --- | --- |
| 导航岛底板 / `::before` | hover `scale: 1.07`，active `1.11` | `cubic-bezier(0.22, 1.9, 0.36, 1)` | 460ms |
| 菜单项按钮 | hover `1.03`，active `0.96` | `cubic-bezier(0.34, 1.56, 0.64, 1)` | 360ms |
| 工具岛按钮 | hover `1.05`，active `0.93` | 同上 | 360ms |
| 主题图标 | hover 旋转 `30deg` | `cubic-bezier(0.22, 1.4, 0.36, 1)` | 420ms |
| 指示药丸位移 | 目标切换 | `cubic-bezier(0.22, 1.35, 0.36, 1)` | 480ms |
| 指示药丸宽高 | 目标切换 | `cubic-bezier(0.22, 1.45, 0.36, 1)` | 400ms |
| 指示药丸果冻 | 目标切换 | `cubic-bezier(0.25, 0.8, 0.3, 1)` | 560ms |
| 下拉玻璃底板 | 闭合 `scale(0.45, 0.2)` → 展开 `scale(1, 1)` | `cubic-bezier(0.22, 1.9, 0.36, 1)` | 460ms |
| 下拉选项 | 逐项上浮 | `cubic-bezier(0.22, 1.9, 0.36, 1)` | 460ms，延迟 `130ms + i * 38ms` |

一条经验：**弹性动画的过冲幅度不要超过 15%**。`1.9` 这个 y 控制点已经能产生明显的回弹，再大就会像弹簧玩具；按钮的 `1.56` 更克制，适合小面积元素。

## 十、调试手册 2.0

### 1. 先确认滤镜链通没通

把 `scale` 临时改成 500。如果画面剧烈扭曲，说明 `backdrop-filter → filter` 链路是通的，只是参数保守；如果一点变化都没有，问题在 CSS：选择器没命中、`filter` 被覆盖、或者 `backdrop-filter` 被压缩掉了。

### 2. 检查计算样式

```js
const glass = document.querySelector(".dropdown-glass");
getComputedStyle(glass, "::before").backdropFilter; // 应为 blur(...) saturate(1.6)
getComputedStyle(glass, "::before").filter;          // 应为 url("#navbar-glass-distortion")
getComputedStyle(glass).willChange;                  // 应为 transform，不能含 opacity
getComputedStyle(glass, "::before").clipPath;        // 应有圆角 inset
```

### 3. 检查构建产物

```bash
grep -o '\.dropdown-glass:before{[^}]*}' dist/_astro/Layout.*.css
```

重点看三样东西：

- 是否同时有 `-webkit-backdrop-filter` 和 `backdrop-filter`；
- 是否有 `clip-path: inset(0 round ...)`；
- `.dropdown-glass` 的 `will-change` 是否只剩 `transform`。

### 4. 高对比条纹测试

就是坑二里那段控制台代码。它能一眼区分"玻璃没生效"和"玻璃生效了但采样被隔离"：

- 条纹完全清晰、只是变亮/变灰 → 玻璃采样没拿到背景；
- 条纹模糊但没扭曲 → `backdrop-filter` 生效了，`filter` 没生效；
- 条纹扭曲但文字也跟着歪 → `filter` 挂错了层，应该只挂在 `::before`；
- 条纹扭曲、文字清晰 → 正常。

### 5. 常见症状速查

| 症状 | 最可能的原因 | 解法 |
| --- | --- | --- |
| 下拉没有模糊，计算值是 `none` | 生产构建把 `backdrop-filter` 合并成只剩 `-webkit-` | `-webkit-` 写前面，标准属性写后面 |
| 有 `backdrop-filter` 但仍然像纯色块 | `will-change: opacity` 或祖先成了 backdrop root | 去掉 `will-change: opacity`；检查祖先的 `opacity` / `filter` / `backdrop-filter` |
| 背景发白、和导航岛不一致 | 旧 `.float-panel` / `.dropdown-content` 玻璃规则叠加 | `#navbar` 作用域下清空面板背景/边框/阴影并隐藏其 `::before` |
| 下拉面板下坠 84px | `relative` 激活了 `.float-panel` 的 `top-21` | `.dropdown-content` 加 `@apply relative top-0` |
| 下拉面板位置被 `translate` 顶偏 | Tailwind v4 的 `translate` 是独立属性 | 写 `translate: none`，不是 `transform: none` |
| 文字在动画中变形 | 缩放加在了面板本体上 | 只缩放 `.dropdown-glass`，内容不参与 |
| 只有中间岛边缘膨胀 | `:has(.dropdown-menu)` 判断的是存在而不是可见 | 不用 `:has()` 守卫，只缩放底板和 `::before` |
| 圆角四角有方角残影 | 位移滤镜溢出圆角 | `clip-path: inset(0 round <半径>)` |
| 模糊度 0 时折射也没了 | `data-glass` 由 `blur > 0` 决定 | 改成按壁纸/透明模式判断玻璃面是否存在 |
| 刷新/切页后参数闪一下 | 首帧或切页逻辑按配置重写了变量 | 首帧内联脚本 + 所有写入点尊重 localStorage 覆盖 |

## 十一、兼容性、性能与降级

- **Chrome / Edge**：完整效果，毛玻璃 + 折射 + 底板 + 动效都正常。
- **Firefox**：基本可用，个别版本对"用元素滤镜扭曲 backdrop 输出"的处理略有差异，扭曲幅度可能比 Chromium 弱一些。
- **Safari**：不支持用 `filter` 扭曲 `backdrop-filter` 的结果，会退化成普通毛玻璃；底板、白圈、投影和缩放动效仍然保留，不会白屏或报错。
- **性能**：三座岛各一层 `backdrop-filter`，加上下拉玻璃、浮动面板和首页图标，同屏玻璃层比 1.0 更多。`feDisplacementMap` 每帧重算，GPU 开销不低。桌面端基本无感；低配设备/核显建议把折射强度降到 60–100。
- **`will-change` 的使用原则**：只给真正需要动画的层加，而且不要带 `opacity`。导航岛的 `::before` 写 `will-change: backdrop-filter`，下拉底板写 `will-change: transform`；导航岛底板本身不需要额外声明 `will-change`。
- **`prefers-reduced-motion`**：所有弹性缩放、果冻动画、下拉玻璃缩放都会关闭，只保留颜色变化和短淡入：

```css
@media (prefers-reduced-motion: reduce) {
    #navbar .navbar-menu-island .dropdown-glass {
        transform: none;
        transition: opacity 120ms linear;
    }
    .navbar-menu-island .navbar-dropdown-content .dropdown-item {
        translate: none;
        transition: opacity 120ms linear;
    }
}
```

- **降级链路**：
  1. 折射强度 = 0 → `data-glass-distortion="off"`，只留磨砂；
  2. 模糊度 = 0 → 只去掉 `blur()`，仍保留折射；
  3. 壁纸模式 `none` → 导航岛与面板玻璃整体关闭；
  4. 动物岛 / 春节主题 → 走各自的 `no-glass` 样式；
  5. 减少动态效果 → 关闭缩放、果冻和下拉玻璃形变。

## 十二、文件索引与移植顺序

完整实现都在仓库里，按文件看比按文章翻代码更快：

| 文件 | 内容 |
| --- | --- |
| `src/components/layout/Navbar.astro` | SVG 滤镜、三岛结构、`.navbar-island-plate`、首帧同步脚本、药丸果冻触发、下拉原点计算 |
| `src/components/layout/DropdownMenu.astro` | `.dropdown-glass` 玻璃底板、下拉菜单结构、选项高亮 |
| `src/styles/navbar.css` | 岛底板、Q 弹缩放、按钮回弹、药丸果冻、下拉液态展开、开关与主题守卫 |
| `src/utils/setting-utils.ts` | 按模式判断玻璃面、模糊度/折射参数应用、切页与壁纸模式同步 |
| `src/components/controls/DisplaySettingsIntegrated.svelte` | 模糊度 / 折射强度 / 波纹密度滑块 UI |
| `src/config/displaySettingsConfig.ts` | `liquidGlassSwitchable` 开关 |
| `src/styles/main.css` | `.float-panel` / `.dropdown-content` 基类（坑三、坑五的来源） |
| `src/styles/themes/no-glass.css` | 动物岛 / 春节主题的玻璃关闭规则 |

如果要把 2.0 移植到自己的站上，建议按这个顺序来：

1. **先保留 1.0 的 SVG 滤镜和 `::before` 折射层**，确认静态玻璃能正常扭曲；
2. 给每个岛加一个 `.navbar-island-plate`，把底色/描边/投影从岛本体挪过去，岛本体设 `background: transparent; isolation: isolate`；
3. 给底板和 `::before` 加同样的 `scale` 过渡，先做悬停 1.07、按下 1.11，确认文字和面板不跟着缩放；
4. 加按钮的 hover/active 缩放和主题图标旋转，注意用 `@media (hover: hover)` 包住悬停规则；
5. 加药丸果冻：先写 keyframes，再在切换目标时用 `pulseNavbarHighlight` 触发，记得比较 `lastTarget`；
6. 下拉菜单加 `.dropdown-glass` 底板和 `::before` 折射层，清掉旧的 `.float-panel` 玻璃规则，注意前缀顺序和 `will-change`；
7. 最后接入 `--dd-origin-x`、选项延迟和 `prefers-reduced-motion`，跑一次生产构建，按第十节检查计算样式和产物 CSS。

## 十三、最后

1.0 的时候，我觉得把玻璃"做出来"就已经很难了；2.0 做完才发现，真正难的是让它动起来之后，**玻璃还是玻璃，文字还是文字，面板还是面板**。

回头看，2.0 最重要的三个决定其实都不是动效参数：

1. **底板和折射层分离**：底色/描边/投影归 `.navbar-island-plate`，模糊和折射归 `::before`，内容不参与任何缩放；
2. **开关解耦**：`data-glass` 看模式，`backdrop-filter` 看模糊度，`data-glass-distortion` 看折射强度，三者互不绑架；
3. **尊重渲染管线**：`backdrop-filter` 的前缀顺序、`will-change: opacity` 的 backdrop root、Tailwind v4 的 `translate`，这些不是"CSS 写错了"，而是浏览器和构建工具的真实规则。

如果你照着 1.0 做过一版，升级到 2.0 不需要推倒重来：先把岛的底色拆到独立底板，再逐个加上缩放和下拉玻璃，最后按第八节的坑表排查一遍生产构建，基本就能得到同样的 Q 弹手感。
