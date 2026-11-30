<script lang="ts">
import type { Snippet } from "svelte";

// 标签页代码组组件（MDX 中使用）
//
// 为什么需要它：`::: code-group`（markdown directive）和 `::: tip`（Docusaurus 风格
// 提醒框）都使用 `:::` 容器语法，micromark-directive 规定父子容器的冒号数必须不同，
// 所以 `::: tip` 里嵌套 `::: code-group` 无法解析。改用 MDX 组件即可在提醒框内正常使用
// 代码组，也方便日后扩展更多 UI 组件。
//
// 用法（.mdx）：
//   <TabGroup labels={["js", "py"]} client:load>
//     ```js
//     console.log(1)
//     ```
//     ```py
//     print(1)
//     ```
//   </TabGroup>

interface Props {
	labels: string[];
	children?: Snippet;
}

let { labels, children }: Props = $props();
let active = $state(0);
let container: HTMLDivElement | undefined;

// 切标签桥接：代码是用户在读的数据，只做透明度、不做位移。
// 淡出 150ms 后换 display（此刻容器不可见，硬切被藏住），下一帧再淡入。
let tabFading = $state(false);
// 同样要判 matchMedia：SSR 环境里有 window 但没有 matchMedia
const reduceMotion =
	typeof window !== "undefined" &&
	typeof window.matchMedia === "function" &&
	window.matchMedia("(prefers-reduced-motion: reduce)").matches;

async function selectTab(i: number) {
	if (i === active || tabFading) return;
	if (reduceMotion) {
		active = i;
		return;
	}
	tabFading = true;
	await new Promise((r) => setTimeout(r, 150));
	active = i;
	await new Promise((r) => requestAnimationFrame(() => r(null)));
	tabFading = false;
}

const tabs = $derived(Array.isArray(labels) ? labels : []);

// 根据 active 切换代码块显示（hydrate 后生效）
$effect(() => {
	if (!container) return;
	const group = container.querySelector(".code-group-blocks");
	if (!group) return;
	// Astro 会把框架组件的 children 包在 <astro-slot> 里，需要穿透一层取真实代码块
	const source =
		group.children.length === 1 &&
		group.firstElementChild?.tagName === "ASTRO-SLOT"
			? group.firstElementChild
			: group;
	const blocks = Array.from(source.children) as HTMLElement[];
	blocks.forEach((block, i) => {
		block.style.display = i === active ? "" : "none";
	});
});
</script>

<div class="code-group" bind:this={container}>
	<div class="code-group-tabs" role="tablist">
		{#each tabs as label, i}
			<button
				class="code-group-tab"
				class:active={i === active}
				role="tab"
				aria-selected={i === active}
				onclick={() => void selectTab(i)}
				type="button"
			>
				{label}
			</button>
		{/each}
	</div>
	<div
		class="code-group-blocks"
		style="opacity: {tabFading ? 0 : 1}"
	>
		{@render children?.()}
	</div>
</div>

<style>
	.code-group {
		margin: 1rem 0;
	}
	.code-group-tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
		border-bottom: 1px solid var(--line-divider);
	}
	.code-group-blocks {
		transition: opacity var(--duration-normal) var(--ease-decelerate);
	}
	.code-group-tab {
		padding: 0.4rem 0.8rem;
		font-size: 0.875rem;
		color: var(--btn-content);
		background: transparent;
		border: none;
		border-bottom: 2px solid transparent;
		cursor: pointer;
		transition:
			color var(--duration-normal) var(--ease-standard),
			border-color var(--duration-normal) var(--ease-standard);
	}
	.code-group-tab:hover {
		color: var(--primary);
	}
	.code-group-tab.active {
		color: var(--primary);
		border-bottom-color: var(--primary);
	}
</style>
