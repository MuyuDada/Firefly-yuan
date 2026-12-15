import type { FriendLink, FriendsPageConfig } from "../types/friendsConfig";

// 可以在src/content/spec/friends.md中编写友链页面下方的自定义内容

// 友链页面配置
export const friendsPageConfig: FriendsPageConfig = {
	// 页面标题，如果留空则使用 i18n 中的翻译
	title: "",

	// 页面描述文本，如果留空则使用 i18n 中的翻译
	description: "",

	// 是否显示底部自定义内容（friends.mdx 中的内容）
	showCustomContent: true,

	// 是否显示评论区，需要先在commentConfig.ts启用评论系统
	showComment: true,

	// 置顶区（本站条目 + 标了 recommended 的）始终在前；这个开关只管剩下的条目：
	// true = 每次构建随机一次顺序，false = 按 weight 从大到小
	randomizeSort: true,

	// 每页展示的卡片数量
	pageSize: 16,

	// ── 访问延时徽章 ──────────────────────────────────
	// 在卡片右上角显示探测到的访问延时：绿=良好，橙=偏慢，红=超时
	showLatency: true,
	// 探测超时（毫秒），超过仍无响应则显示「超时」
	latencyTimeout: 5000,
	// 「良好」阈值（毫秒），成功且耗时小于该值显示绿色
	latencyGoodMs: 2000,

	// ── 站点预览图 ──────────────────────────────────
	// 是否在卡片顶部显示预览区
	showPreview: true,
	// 未填写 previewurl 时，是否用 siteurl 走第三方截图服务自动生成缩略图
	// 依赖第三方服务，国内可能较慢或偶发空白；追求稳定请设为 false 并自行填写 previewurl
	autoPreview: true,

	// ── 申请指南弹窗 ──────────────────────────────────
	// 外链自助申请地址（如 GitHub Issue 模板），留空则不显示该按钮
	applyLink: "",

	// 站内申请表单的接收端（workers/friends-hook 部署后的地址）。
	// 填了就启用弹窗里的三步向导：注意事项 → 本站信息 → 直接填表提交，
	// 访客不用再去评论区贴模板。留空则退回「复制模板 → 评论区留言」的老流程。
	applyApi: "https://friends-hook.muyudada.dpdns.org",

	// 构建时把审核页「通过」的友链从 applyApi 的 /api/links 拉回来，合并到上面的手工列表之后。
	// 审核页点通过后 Worker 会触发一次 Vercel 重建，重建完就真上线（需要 Worker 那边配 DEPLOY_HOOK_URL）。
	// 拉取失败只会少几条自动收录，不影响构建；设为 false 就只显示手工维护的列表。
	autoLinks: true,

	// 弹窗中的「本站信息」，供访客一键复制用于互换友链
	siteInfo: {
		name: "Muyu の 小窝",
		desc: "永远相信美好的事情即将发生",
		url: "https://muyudada.dpdns.org",
		// 备用域名，与上面的 url 指向同一站点，供访客任选
		altUrl: "https://blog.muyudada.dpdns.org",
		avatar:
			"https://muyuimg.cc.cd/file/blog/1788157305659_maomao.gif",
		email: "2756390658@qq.com",
	},

	// 弹窗中的注意事项
	notes: [
		{
			title: "互换原则",
			content: "请先将本站添加到您的友链页面，确认后会添加您的友链",
		},
		{
			title: "链接维护",
			content: "友链网站长期无法访问或内容违规，将会被移除",
		},
		{
			title: "内容要求",
			content: "内容积极向上，不含有任何含色情/反动/暴力等违法违规内容",
		},
		{
			title: "站点要求",
			content: "支持 HTTPS，以原创内容为主，能够正常访问且有持续更新",
		},
	],
};

// 友链配置
export const friendsConfig: FriendLink[] = [
	{
		title: "Muyu の 小窝",
		imgurl: "https://muyuimg.cc.cd/file/blog/1788157305659_maomao.gif",
		desc: "永远相信美好的事情即将发生",
		siteurl: "https://muyudada.dpdns.org",
		tags: ["本站"],
		weight: 99,
		enabled: true,
		recommended: true,
		recommendedTheme: "purple",
	},
	{
		title: "番茄主理人",
		imgurl: "https://q1.qlogo.cn/g?b=qq&nk=20447289&s=640",
		desc: "躬身入局，心为主理，行有尺度，自持本心。",
		siteurl: "https://blog.fqzlr.top/",
		tags: ["Blog"],
		// 标记为推荐：卡片会带常驻扫光 + 主题色描边，与普通友链拉开层次
		// recommendedTheme 可选 "gold"（金色，默认）/ "silver"（银色）/ "purple"（紫色）
		recommended: true,
		weight: 98, // 权重，数字越大排序越靠前
		enabled: true, // 是否启用
	},
	{
		title: "LonelyBingの小窝",
		imgurl: "https://img.lonelybing.top/file/头像/1789400498937.jpg",
		desc: "一名普普通通の大学生~",
		siteurl: "https://lonelybing.top",
		tags: ["Blog"],
		weight: 4, // 权重，数字越大排序越靠前
		enabled: true, // 是否启用
	},
	{
		title: "夏夜流萤",
		imgurl:
			"https://weavatar.com/avatar/d252655d40d6874417a720bad0a6c5f77f8f6a1fd2f882f8f338402dc37e4190?s=640",
		desc: "飞萤之火自无梦的长夜亮起，绽放在终竟的明天。",
		siteurl: "https://blog.cuteleaf.cn",
		tags: ["Blog"],
		weight: 1, // 权重，数字越大排序越靠前
		enabled: true, // 是否启用
	},
	{
		title: "池泛の小窝",
		imgurl: "https://chortle.asia/uploads/image/avater_1786082652615.jpg",
		desc: "山水有相逢，来日皆可期",
		siteurl: "https://chortle.asia",
		tags: ["Blog"],
		weight: 2,
		enabled: true,
	},
	{
		title: "YuJing的记忆终端",
		imgurl: "https://yujingblog.top/assets/home/avatar.webp",
		desc: "记一些无用的日常，和有光的时刻",
		siteurl: "https://yujingblog.top",
		recommendedTheme: "silver", // 银色主题
		tags: ["Blog"],
		weight: 14,
		enabled: true,
	},
	{
		title: "楠香自语",
		imgurl: "https://blog.onlycc.ltd/upload/onlynn_avatar.png",
		desc: "✦在代码与文字间，寻找生活的回响✦",
		siteurl: "https://blog.onlycc.ltd",
		tags: ["Blog"],
		weight: 13,
		enabled: true,
	},
	{
		title: "kwicaiiBlog",
		imgurl: "https://pic.kwicaii.moe/me.jpg",
		desc: "守岁花开，季季不同",
		siteurl: "https://blog.kwicaii.moe/",
		tags: ["Blog"],
		weight: 12,
		enabled: true,
	},
	{
		title: "奶油小屋",
		imgurl:
			"https://abcdtfk.icu/uploads/settings/20261009_740d3da591717fff.jpg",
		desc: "玫瑰捧起篝火，追忆它年少时爱的日落",
		siteurl: "https://abcdtfk.icu/",
		tags: ["Blog"],
		weight: 3,
		enabled: true,
	},
	{
		title: "O7statの小窝",
		imgurl:
			"https://hello123.fun/media/covers/7c3f3f24d4ff4aee8cba04f9f3762369.webp",
		desc: "记录学习，分享笔记",
		siteurl: "https://hello123.fun",
		tags: ["Blog"],
		weight: 11,
		enabled: true,
	},
	{
		title: "玻璃瓶和纸飞机",
		imgurl: "https://www.sunandyou.cn/img/logo-B3KTxsD8.png",
		desc: "专注于个人搞笑和后端开发",
		siteurl: "https://www.sunandyou.cn",
		tags: ["Blog"],
		weight: 10,
		enabled: true,
	},
	{
		title: "Zhong Website",
		imgurl: "https://zhongweb.cn/icons/icon-512.png",
		desc: "医学生×互联网折腾爱好者",
		siteurl: "https://zhongweb.cn",
		tags: ["Blog"],
		weight: 9,
		enabled: true,
	},
	{
		title: "JerryLife",
		imgurl: "https://img.jerry-nis.top/d8703c5c-4c4a-49cc-bd94-3363c9eda2d8.png",
		desc: "Enjoy life",
		siteurl: "https://www.jerrynis.com",
		recommendedTheme: "purple", // 紫色主题		
		tags: ["Blog"],
		weight: 8,
		enabled: true,
	},
	{
		title: "朝朝听雨",
		imgurl: "https://rainzt.cn/zzty.png",
		recommended: true,
		desc: "物物而不物于物，念念而不念于念",
		siteurl: "https://rainzt.cn/",
		tags: ["Blog"],
		weight: 96,
		enabled: true,
	},
	{
		title: "AIOVTUE-雪",
		imgurl: "https://r2tc.20030327.xyz/file/博客/主题/xGAV3car.webp",
		desc: "雨滴会记录生命中的每一个瞬间",
		siteurl: "https://daily.yybb.us",
		previewurl:"https://muyuimg.cc.cd/file/blog/hfnpDYGC.webp",
		recommended: true,
		tags: ["Blog"],
		weight: 97,
		enabled: true,
	},
	{
		title: "eardogのRef:rain",
		imgurl: "https://www.paeardog.top/eardog.png",
		desc: "做一个淡淡的人.",
		siteurl: "https://www.paeardog.top",
		tags: ["Blog"],
		weight: 5,
		enabled: true,
	},
	{
		title: "昭鸢笺",
		imgurl: "https://blog.mibase.top/img/miro.jpg",
		desc: "昭有明朗向远之意，鸢乘风而上，笺以载笔墨见闻",
		siteurl: "https://blog.mibase.top",
		tags: ["Blog"],
		weight: 7,
		enabled: true,
	},
	{
		title: "Hyde Blog",
		imgurl: "https://seasir.top/assets/avatar.avif",
		desc: "人心中的成见是一座大山",
		siteurl: "https://seasir.top",
		tags: ["Blog"],
		weight: 95,
		enabled: true,
	},
	{
		title: "一只喵⁹ 作者名称:LuvGaze",
		imgurl: "https://luvgaze.com/favicon.ico",
		desc: "❀ 等风听雨 ︱ 梅花落 ❀",
		siteurl: "https://luvgaze.com",
		tags: ["Blog"],
		weight: 8,
		enabled: true,
	},
	{
		title: "清吾",
		imgurl: "https://www.qingwu.ink/images/avatar.jpg",
		desc: "写技术、记生活。一个温馨二次元的小屋,属于自己的小角落。",
		siteurl: "https://www.qingwu.ink",
		tags: ["Blog"],
		weight: 15,
		enabled: true,
	},
	{
		title: "Alex の Blog",
		imgurl: "https://ragnote.top/Avatar.png",
		desc: "Life is code. I will debug it.",
		siteurl: "https://www.ragnote.top",
		tags: ["Blog"],
		weight: 16,
		enabled: true,
	},
	{
		title: "二次元宅男录",
		imgurl: "https://li8.me/avatar.png",
		desc: "记录技术与生活",
		siteurl: "https://li8.me",
		tags: ["Blog"],
		weight: 17,
		enabled: true,
	},
	{
		title: "luoluo.BLOG",
		imgurl: "https://www.ishana.cn/logo/1.webp",
		desc: "记一些无用的日常，和有光的时刻",
		siteurl: "https://www.ishana.cn/",
		tags: ["Blog"],
		weight: 18,
		enabled: true,
	},
	{
		title: "alimey. 的个人主页",
		imgurl: "https://www.alimeylab.com/Head.png",
		desc: "在天际线的彼方，心绪飘忽轻吟。",
		siteurl: "https://www.alimeylab.com/",
		tags: ["Blog"],
		weight: 19,
		enabled: true,
	},
	{
		title: "Shiyan",
		imgurl: "https://blog.zlion.top/favicon/favicon-192.png",
		desc: "Stay Free !",
		siteurl: "https://blog.zlion.top",
		tags: ["Blog"],
		weight: 20,
		enabled: true,
	},
	{
		title: "Yukihime",
		imgurl: "https://yukihime.dev/assets/images/moments-avatar.webp?v=20260725-avatar",
		desc: "ソネット",
		siteurl: "https://yukihime.dev/",
		tags: ["Blog"],
		weight: 0,
		enabled: true,
	},
	{
		title: "左沐の手册",
		imgurl: "https://tu.mstzuomu.space/file/头像/1786942479049_azumahead.jpg",
		desc: "热爱是拯救无趣人生的唯一途径",
		siteurl: "https://azuma.mstzuomu.space",
		tags: ["Blog"],
		weight: 0,
		enabled: true,
		recommended: true,
	},
	{
		title: "春秋页",
		imgurl: "https://355322.xyz/assets/images/logo/AChan-light.svg",
		desc: "以春秋笔，记人间事",
		siteurl: "https://355322.xyz/",
		tags: ["Blog"],
		weight: 0,
		enabled: true,
	},
	// {
	// 	title: "Firefly Docs",
	// 	imgurl: "https://docs-firefly.cuteleaf.cn/logo.png",
	// 	desc: "Firefly主题模板文档",
	// 	siteurl: "https://docs-firefly.cuteleaf.cn",
	// 	tags: ["Docs"],
	// 	weight: 2,
	// 	enabled: true,
	// },
	// {
	// 	title: "Astro",
	// 	imgurl: "https://avatars.githubusercontent.com/u/44914786?v=4&s=640",
	// 	desc: "The web framework for content-driven websites. ⭐️ Star to support our work!",
	// 	siteurl: "https://github.com/withastro/astro",
	// 	tags: ["Framework"],
	// 	weight: 1,
	// 	enabled: true,
	// },
];

// 获取启用的友链并进行排序
//
// 排在前面的是「置顶区」：本站自己的条目（tags 里带「本站」）永远第一，
// 其余 marked recommended 的按权重排；剩下的一律进随机池。
// 随机只发生在构建期（每次部署换一次顺序），客户端不会跳动。
export const getEnabledFriends = (): FriendLink[] =>
	sortFriends(friendsConfig.filter((friend) => friend.enabled));

/** 是否置顶：本站自己的条目，或标了 recommended 的 */
const isPinned = (friend: FriendLink): boolean =>
	friend.recommended === true || (friend.tags ?? []).includes("本站");

/** 本站条目的优先级：0 = 普通置顶，1 = 本站 */
const selfRank = (friend: FriendLink): number =>
	(friend.tags ?? []).includes("本站") ? 1 : 0;

/** 洗牌（Fisher–Yates），不修改入参 */
function shuffle<T>(items: T[]): T[] {
	const list = [...items];
	for (let i = list.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[list[i], list[j]] = [list[j], list[i]];
	}
	return list;
}

/**
 * 排序整份友链列表（手工配置 + 审核自动收录一起排）。
 *
 * 1. 置顶区：本站条目在最先，其余推荐位按 weight 从大到小；
 * 2. 其余：randomizeSort 为 true 时随机，为 false 时按 weight。
 *
 * 之所以单独导出：friends.astro 要先把 KV 里自动收录的条目合进来再排序，
 * 否则自动收录的那几条永远排在最后，享受不到「其余随机」。
 */
export const sortFriends = (friends: FriendLink[]): FriendLink[] => {
	const pinned = friends
		.filter(isPinned)
		.sort((a, b) => selfRank(b) - selfRank(a) || b.weight - a.weight);

	const rest = friends.filter((friend) => !isPinned(friend));
	const sortedRest =
		friendsPageConfig.randomizeSort === false
			? [...rest].sort((a, b) => b.weight - a.weight)
			: shuffle(rest);

	return [...pinned, ...sortedRest];
};
