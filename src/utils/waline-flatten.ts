/**
 * 把 Waline 的楼中楼「拍平」成一条条独立气泡
 *
 * Waline 的结构天生嵌套：回复挂在父评论的 `.wl-card > .wl-quote` 里，
 * 于是父评论的气泡背景会把下面所有回复都包进去（气泡里套气泡）。
 * CSS 无法把元素画到祖先盒子外面，所以这里把 `.wl-quote` 里的楼层
 * 提升成兄弟节点，并用 `data-wl-depth` 记录层级给样式做缩进。
 *
 * 只移动节点、不碰 Waline 的数据，评论 / 点赞 / 回复逻辑照常工作。
 * 空掉的 `.wl-quote` 不删除而是 hidden —— 留着当 Vue 的锚点，
 * 新回复插进来后会被 observer 再搬出来。
 */

/** 层级上限：再深的楼层也只按这一档缩进，避免窄屏被挤成一条 */
const MAX_DEPTH = 3;

const observed = new WeakSet<Element>();
let started = false;
let scheduled = 0;

/** 递归：把 item 自己的引用楼层搬到它后面（保持顺序） */
function flattenItem(item: HTMLElement, depth: number): void {
	const quote = item.querySelector<HTMLElement>(
		":scope > .wl-card > .wl-quote",
	);
	if (!quote) return;

	const cards = Array.from(quote.children).filter(
		(el): el is HTMLElement =>
			el instanceof HTMLElement && el.classList.contains("wl-card-item"),
	);
	const parent = item.parentElement;
	if (!parent) return;

	if (cards.length > 0) {
		// 锚点固定为 item 之后的位置：每轮 insertBefore(card, anchor) 都插在
		// 同一个点上，天然保持原有顺序。若用 item.nextSibling 做锚，
		// 它会随着插入不断前移，导致楼层顺序被翻转。
		const anchor = item.nextSibling;
		for (const card of cards) {
			card.dataset.wlDepth = String(Math.min(depth + 1, MAX_DEPTH));
			parent.insertBefore(card, anchor);
		}
	}

	// 空壳留着给 Vue 当锚点，只是不参与布局
	quote.hidden = true;

	for (const card of cards) flattenItem(card, Math.min(depth + 1, MAX_DEPTH));
}

/** 扫一遍（幂等：已经拍平过的楼层没有可搬的 .wl-quote，会直接返回） */
export function flattenWalineComments(): void {
	const root = document.getElementById("waline");
	if (!root) return;
	for (const item of root.querySelectorAll<HTMLElement>(
		".wl-cards > .wl-card-item",
	)) {
		flattenItem(item, 0);
	}
}

/** 给当前的 #waline 绑一次观察器（切页后 #waline 会重建，所以按元素去重） */
function attach(): void {
	const root = document.getElementById("waline");
	if (!root) return;

	flattenWalineComments();

	if (observed.has(root)) return;
	observed.add(root);

	new MutationObserver(() => {
		if (scheduled) return;
		scheduled = window.setTimeout(() => {
			scheduled = 0;
			flattenWalineComments();
		}, 120);
	}).observe(root, { childList: true, subtree: true });
}

/**
 * 初始化：等 #waline 出现后拍平一次，
 * 之后监听 DOM 变化（提交评论 / 换页 / 换排序）再拍平。
 */
export function initWalineFlatten(): void {
	if (started) return;
	started = true;

	const waitAndAttach = (): void => {
		if (!document.getElementById("waline")) {
			window.setTimeout(waitAndAttach, 500);
			return;
		}
		attach();
	};

	waitAndAttach();

	// Swup 换页后评论组件整块重建，需要给新的 #waline 重新挂观察器
	document.addEventListener("astro:page-load", () => {
		window.setTimeout(waitAndAttach, 200);
	});
}
