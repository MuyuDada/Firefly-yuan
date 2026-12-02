/**
 * 字体配置（统一入口）
 *
 * 所有字体相关配置都在此文件中定义：
 *   详细用法请参考 Astro 官方文档：https://docs.astro.build/en/guides/fonts
 * - fonts：Astro Font API 字体定义（自动下载、缓存、优化加载）
 * - fontConfig：字体选择与区域覆盖
 *
 * 添加新字体只需编辑本文件：
 * 1. 在下方 fonts 数组中添加字体定义
 * 2. 在 fontConfig.selected 或区域字段中引用对应的 cssVariable
 *
 * 支持的 provider：https://docs.astro.build/en/reference/font-provider-reference/#built-in-providers
 *   "google"     - Google Fonts
 *   "fontsource" - Fontsource
 *   "local"      - 本地字体文件
 *   "bunny"      - Bunny Fonts
 *   "fontshare"  - Fontshare
 *   "npm"        - NPM 包（如 @fontsource/*）
 *
 * 本地字体子集化：在 fontConfig.subsetFonts 中添加对应 cssVariable 的配置，
 * 构建时脚本会自动扫描页面字符并生成轻量 woff2 子集。
 */
import type { FontDefinition, FontSelectionConfig } from "@/types/fontConfig";

// ─── Astro Font API 字体定义 ───────────────────────────────
// 适用于 Astro Font API 的字体配置，支持自动下载、缓存和优化加载
// 本地开发调试的情况下，修改后需要每次重启开发服务器才能生效
export const fontsList: FontDefinition[] = [
	{
		name: "Zen Maru Gothic",
		cssVariable: "--font-zen-maru-gothic",
		provider: "fontsource",
		weights: ["300", "400", "500", "600", "700"],
		styles: ["normal"],
		subsets: ["latin", "cyrillic"],
		fallbacks: ["sans-serif"],
	},
	{
		name: "Inter",
		cssVariable: "--font-inter",
		provider: "fontsource",
		weights: ["300", "400", "500", "600", "700"],
		styles: ["normal"],
		subsets: ["latin", "cyrillic"],
		fallbacks: ["sans-serif"],
	},
	{
		name: "JetBrains Mono",
		cssVariable: "--font-jetbrains-mono",
		provider: "fontsource",
		weights: ["400", "700"],
		styles: ["normal"],
		subsets: ["latin", "cyrillic"],
		fallbacks: [
			"ui-monospace",
			"SFMono-Regular",
			"Menlo",
			"Monaco",
			"Consolas",
			"Liberation Mono",
			"Courier New",
			"monospace",
		],
	},
	// ─── 本地字体示例 ───
	// 使用步骤：
	// 1. 将 TTF/OTF/WOFF2 字体文件放在 public/assets/fonts/ 目录下
	// 2. 参考下方配置填写正确的字体信息
	// 3. 在 fontConfig.selected 或区域字段中引用 cssVariable
	{
		name: "GreatVibes Regular 2",
		cssVariable: "--font-greatvibes",
		provider: "local",
		options: {
			variants: [
				{
					src: ["./public/assets/fonts/GreatVibes-Regular-2.otf"],
				},
			],
		},
		fallbacks: ["sans-serif"],
	},
	{
		name: "LXGW WenKai",
		cssVariable: "--font-lxgw-wenkai",
		provider: "local",
		options: {
			variants: [
				{
					src: ["./public/assets/fonts/LXGWZhenKai.woff2"],
				},
			],
		},
		fallbacks: ["sans-serif"],
	},
	// Noto Sans SC Medium：只有一个字重 500
	// 原 OTF 22.4 MB（51452 字形），已裁成 GB2312 + 站点字符的 WOFF2（1.72 MB）作为源文件，
	// 构建期再由 scripts/subset-fonts.ts 按页面实际字符二次子集化
	{
		name: "Noto Sans SC",
		cssVariable: "--font-noto-sans-sc",
		provider: "local",
		options: {
			variants: [
				{
					src: ["./public/assets/fonts/NotoSansSC-Medium.woff2"],
					weight: "500",
					style: "normal",
				},
			],
		},
		fallbacks: ["sans-serif"],
	},
	// 保时捷粗圆（华为保时捷设计主题字体）
	// 原始 TTF 8.6 MB / 21992 字形，源文件直接放在 public/assets/fonts/，
	// 构建期由 scripts/subset-fonts.ts 按页面实际字符子集化为 woff2，不进部署包原文件
	{
		name: "Porsche Bold",
		cssVariable: "--font-porsche",
		provider: "local",
		options: {
			variants: [
				{
					src: ["./public/assets/fonts/PorscheBold.ttf"],
					weight: "400",
					style: "normal",
				},
			],
		},
		fallbacks: ["sans-serif"],
	},
];

// ─── 字体选择与区域覆盖 ─────────────────────────────────────
export const fontConfig: FontSelectionConfig = {
	// 是否启用自定义字体功能
	enable: true,
	// 当前选择的字体 CSS 变量名（对应上方 fonts 中的 cssVariable）
	// 使用 "system" 表示系统字体（不加载任何自定义字体）
	// 正文/全局：思源黑体（可读性优先），其余位置见下方区域字段
	selected: ["--font-noto-sans-sc"],

	// 各区域独立字体设置（填写上方 fonts 中的 cssVariable，留空则使用全局 selected 字体）
	// 例如：bannerTitleFont: "--font-inter", 表示主页横幅主标题使用 Inter 字体
	//
	// 当前分配（7 个字体全部投入使用）：
	//   正文        Noto Sans SC（思源黑体）
	//   横幅主标题   GreatVibes（英文花体）—— 主标题是纯英文 "MuyuDada's Blog"，
	//               若改成中文会因无中文字形回退到系统字体，需同步换回中文可用字体
	//   横幅副标题   保时捷粗圆（中英混排，粗圆有辨识度）
	//   导航栏站名   保时捷粗圆
	//   文章标题     霞鹜臻楷（楷体，卡片标题 + 详情页标题）
	//   引用块       霞鹜臻楷（中文排版惯例：引文用楷体）
	//   侧栏卡片标题 霞鹜臻楷
	//   日期/元信息  Inter（数字与拉丁更清爽）
	//   统计数字     Zen Maru Gothic（圆体数字）
	//   代码块       JetBrains Mono
	bannerTitleFont: "--font-greatvibes",
	bannerSubtitleFont: "--font-porsche",
	navbarTitleFont: "--font-porsche",
	codeFont: "--font-jetbrains-mono",
	postTitleFont: "--font-lxgw-wenkai",
	quoteFont: "--font-lxgw-wenkai",
	widgetTitleFont: "--font-porsche",
	metaFont: "--font-inter",
	numberFont: "--font-zen-maru-gothic",

	// 本地字体子集化配置（构建时由 scripts/subset-fonts.ts 处理）
	// key 为 fonts 数组中对应的 cssVariable，value 为子集化选项
	subsetFonts: {
		"--font-greatvibes": {
			// 额外包含的字符
			extraChars: "",
		},
		"--font-porsche": {
			// 额外包含的字符：评论昵称、追番标题等动态内容里的生僻字可补在这里
			extraChars: "",
		},
		"--font-lxgw-wenkai": {
			// 额外包含的字符：文章标题、侧栏标题里可能出现的生僻字可补在这里
			extraChars: "",
		},
		"--font-noto-sans-sc": {
			// 额外包含的字符：评论昵称、追番标题等动态内容里的生僻字可补在这里
			extraChars: "",
		},
	},
};
