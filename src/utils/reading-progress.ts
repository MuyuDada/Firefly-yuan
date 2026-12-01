/**
 * 阅读进度：文章页顶部细条 + 右下角圆环百分比
 *
 * - 纯客户端计算，零第三方依赖、零网络请求
 * - 只统计正文容器 `#post-container`（封面横幅、评论区、推荐文章不计入）
 * - 不自己注册 scroll 监听，复用 scroll-utils 的 rAF 滚动管线
 * - Swup 切页时 `#post-container` 会被整体替换，靠 `isConnected` 自愈重查
 */

/** 圆环周长 2πr（r=15）：必须与组件 SVG 的 r 和 CSS stroke-dasharray 三处一致 */
const RING_C = 2 * Math.PI * 15;

let bar: HTMLElement | null = null;
let badge: HTMLElement | null = null;
let pctEl: HTMLElement | null = null;
let ringEl: SVGCircleElement | null = null;
let article: HTMLElement | null = null;
let observer: ResizeObserver | null = null;
let enabled = false;
let initialized = false;
let active = false;
/** 上次写入的浮点进度值，避免同值重复写 DOM */
let lastP = -1;
/** 上次写入的整数百分比，文字只在整数变化时更新 */
let lastPct = -1;

/**
 * Swup 换页 / 加密文章解密后旧引用断开 → 重查并重绑 ResizeObserver；
 * 非文章页 `null === null` 直接短路。
 */
function resolveArticle(): void {
	if (article?.isConnected) return;
	const next = document.getElementById("post-container");
	if (next === article) return;
	article = next;
	lastPct = -1;
	if (observer) {
		observer.disconnect();
		if (article) observer.observe(article);
	}
}

function setActive(next: boolean): void {
	if (active === next) return;
	active = next;
	lastPct = -1;
	bar?.classList.toggle("visible", next);
	badge?.classList.toggle("show", next);
}

/**
 * 一次性初始化：缓存 DOM 引用、注册补测时机的监听。
 * 组件未渲染（配置关闭）时查不到元素，静默空转。
 */
export function initReadingProgress(): void {
	if (initialized) return;
	initialized = true;

	bar = document.getElementById("reading-progress-bar");
	badge = document.getElementById("reading-progress-badge");
	pctEl = document.getElementById("reading-progress-pct");
	ringEl = document.getElementById(
		"reading-progress-ring",
	) as SVGCircleElement | null;
	if (!bar || !badge || !pctEl || !ringEl) return;
	enabled = true;

	// 图片加载 / 代码块展开 / 加密文章解密等高度变化 → 补测
	if (typeof ResizeObserver !== "undefined") {
		observer = new ResizeObserver(() => updateReadingProgress());
	}
	// 移动端地址栏收起等视口变化 → 补测
	window.addEventListener("resize", updateReadingProgress, { passive: true });
	// 沉浸阅读切换：立即算一次，400ms 过渡结束后再算一次
	document.addEventListener("immersiveReadingChange", () => {
		updateReadingProgress();
		window.setTimeout(updateReadingProgress, 400);
	});

	updateReadingProgress();
}

/**
 * 每帧调用：由 scroll-utils 的 scrollFunction 在读完 scrollTop（布局已新鲜）
 * 之后、所有 DOM 写入之前调用，此时读 rect 不触发额外回流。
 */
export function updateReadingProgress(): void {
	if (!enabled || !bar || !badge || !pctEl || !ringEl) return;

	resolveArticle();
	if (!article) {
		setActive(false);
		return;
	}

	const rect = article.getBoundingClientRect();
	if (rect.height <= 0) return;

	// 正文进入视口底边记 0%，正文底边到达视口底边记 100%
	const p = Math.min(
		1,
		Math.max(0, (window.innerHeight - rect.top) / rect.height),
	);
	setActive(true);

	// transform / dashoffset 只影响合成与绘制，不触发布局
	if (p !== lastP) {
		lastP = p;
		bar.style.transform = `scaleX(${p})`;
		ringEl.style.strokeDashoffset = String(RING_C * (1 - p));
	}

	const pct = Math.round(p * 100);
	if (pct !== lastPct) {
		lastPct = pct;
		pctEl.textContent = `${pct}%`;
	}
}
