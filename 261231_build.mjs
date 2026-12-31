// 用 GitHub 公开信息生成个人主页 index.html，由 GitHub Pages 直接托管。
// 用法：node 261231_build.mjs <GitHub 用户名>
import { readFile, writeFile } from 'node:fs/promises'

const username = process.argv[2]
if (!username) {
	console.error('用法：node 261231_build.mjs <GitHub 用户名>')
	process.exit(1)
}

const bio =
	'我在做 lack，一个实验性的 Python 编码 Agent，也把读论文、写论文和跑实验的流程整理成可复用的 Codex Skills。'

// 根据各仓库 README 写的中文简介。没有列出的项目使用 GitHub 上的描述。
const summaries = {
	'chaos-agent':
		'终端编码 Agent，任务状态可持久保存，工具调用受策略控制，还能接入编辑器和手机界面。',
	paperline:
		'学术论文 Codex Skills，覆盖研究画像、选刊、中文定稿、英译和投稿前检查，附本地 Web 工作台。',
	StyleForge: '从摄影师的 5 到 10 张代表作中提炼共同的视觉风格，生成可复用的 Style Skill。',
	'paper-navigator-skill':
		'证据驱动的论文 Skill，组织文献检索、阅读、写作、引用核对和投稿前审查。',
	'superpowers-easy':
		'obra/superpowers 的 Codex 手动触发版，保留规划、TDD、调试和代码审查等完整工作流。',
	'xiaoyuzhou-summary-skill':
		'输入一期小宇宙播客的链接，获取逐字稿，整理成有据可查的 Obsidian 笔记。',
	'roberta-mazzone-photography-skill': '用于规划慢旅行、建筑、酒店和生活方式摄影的 Codex Skill。',
}

async function get(url) {
	const response = await fetch(url, { headers: { 'User-Agent': 'homepage-build' } })
	if (!response.ok) throw new Error(`${url} 返回 ${response.status}`)
	return response
}

const api = `https://api.github.com/users/${encodeURIComponent(username)}`
const user = await (await get(api)).json()
const repos = await (await get(`${api}/repos?per_page=100&type=owner`)).json()

const dataURL = (type, buffer) => `data:${type};base64,${Buffer.from(buffer).toString('base64')}`

// 头像内嵌进页面，访客不需要连接 GitHub 的图片服务器。
async function avatar(size) {
	const url = new URL(user.avatar_url)
	url.searchParams.set('s', size)
	const response = await get(url)
	return dataURL(response.headers.get('content-type'), await response.arrayBuffer())
}
const photo = await avatar(480)
const icon = await avatar(64)

// Noto Serif CJK SC Bold（SIL OFL 1.1）的子集，只含英文字母和栏目标题用字。
const headingFont = dataURL(
	'font/woff2',
	await readFile(new URL('261231_heading-font.woff2', import.meta.url)),
)

const escapeHTML = (value) =>
	String(value).replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)

function date(value, withDay) {
	const [year, month, day] = value.slice(0, 10).split('-').map(Number)
	return `${year} 年 ${month} 月${withDay ? ` ${day} 日` : ''}`
}

const name = user.name || user.login
const own = repos.filter(
	(repo) => !repo.fork && !repo.archived && repo.name.toLowerCase() !== `${user.login}.github.io`.toLowerCase(),
)
const featured = own.toSorted((a, b) => b.pushed_at.localeCompare(a.pushed_at)).slice(0, 8)
const news = own.toSorted((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 4)

const svg = (content) => `<svg viewBox="0 0 24 24" aria-hidden="true">${content}</svg>`
const line =
	'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"'
const githubIcon = svg(
	'<path fill="currentColor" d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.55v-2.17c-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.35.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.59.23 2.76.12 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.69 5.39-5.26 5.68.42.36.78 1.06.78 2.13v3.17c0 .31.21.66.8.55A11.5 11.5 0 0 0 12 .5Z"/>',
)
const pinIcon = svg(
	`<path ${line} d="M12 21.500s7-6.200 7-11.800a7 7 0 1 0-14 0c0 5.600 7 11.800 7 11.800Z"/><circle ${line} cx="12" cy="9.700" r="2.500"/>`,
)
const themeIcon = svg(
	`<circle ${line} cx="12" cy="12" r="8.500"/><path fill="currentColor" d="M12 3.500a8.500 8.500 0 0 1 0 17Z"/>`,
)

const newsItem = (repo) =>
	`<li><time datetime="${repo.created_at.slice(0, 10)}">${date(repo.created_at, true)}</time><span>新建项目 <a href="${escapeHTML(repo.html_url)}">${escapeHTML(repo.name)}</a></span></li>`

const projectItem = (repo) => {
	const summary = summaries[repo.name] ?? repo.description
	return `<li>
<div class="meta">${repo.language ? `<b>${escapeHTML(repo.language)}</b>` : ''}<span>${date(repo.pushed_at)}更新</span>${repo.stargazers_count > 0 ? `<span>★ ${repo.stargazers_count.toLocaleString('en-US')}</span>` : ''}</div>
<h3><a href="${escapeHTML(repo.html_url)}">${escapeHTML(repo.name)}</a></h3>
${summary ? `<p>${escapeHTML(summary)}</p>` : ''}
</li>`
}

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="description" content="${escapeHTML(bio)}">
<title>${escapeHTML(name)}</title>
<link rel="icon" href="${icon}">
<script>
try { document.documentElement.style.colorScheme = localStorage.theme || '' } catch {}
</script>
<style>
@font-face { font-family: Heading; font-weight: 700; src: url(${headingFont}) format("woff2"); }
:root {
	color-scheme: light dark;
	--bg: light-dark(#fff, #10161f);
	--text: light-dark(#23324a, #c9d3e0);
	--strong: light-dark(#13233d, #f0f4f9);
	--muted: light-dark(#5b6b82, #93a1b5);
	--line: light-dark(#d8e2ea, #29384a);
	--accent: light-dark(#1c5d9f, #84b9ee);
	--tint: light-dark(#edf4fb, #1a2b3f);
	--serif: Heading, "Noto Serif SC", "Songti SC", serif;
}
* { box-sizing: border-box; margin: 0; }
html { scroll-behavior: smooth; scroll-padding-top: 6rem; }
body {
	background: var(--bg);
	color: var(--text);
	font: 1rem/1.8 Inter, system-ui, "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif;
	overflow-wrap: anywhere;
}
.wrap { width: min(66rem, 100% - 2.5rem); margin-inline: auto; }
a { color: var(--accent); text-decoration: none; }
a:hover { text-decoration: underline; text-underline-offset: .25em; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 4px; border-radius: 2px; }
svg { width: 1.25rem; height: 1.25rem; flex: none; }
ul { padding: 0; list-style: none; }

.top { position: sticky; top: 0; z-index: 1; background: var(--bg); border-bottom: 1px solid var(--line); }
.top .wrap { display: flex; align-items: center; gap: clamp(1rem, 3vw, 2rem); min-height: 4.5rem; }
.brand { display: flex; align-items: center; gap: .75rem; margin-right: auto; color: var(--strong); font: 700 1.375rem/1 var(--serif); }
.brand:hover { text-decoration: none; }
.brand img { width: 2.25rem; height: 2.25rem; border-radius: .6rem; }
.top nav { display: flex; gap: clamp(1rem, 3vw, 2rem); }
.top nav a { color: var(--text); padding-block: .5rem; }
.top nav a:hover { color: var(--accent); }
.top button { display: grid; place-items: center; width: 2.5rem; height: 2.5rem; margin-right: -.6rem; padding: 0; border: 0; border-radius: .6rem; background: none; color: var(--text); cursor: pointer; }
.top button:hover { background: var(--tint); color: var(--accent); }

.hero { display: grid; grid-template-columns: 1fr auto; align-items: center; column-gap: clamp(1.25rem, 7vw, 6rem); padding-block: clamp(2.5rem, 7vw, 5rem) 1rem; }
.hero img { width: clamp(6rem, 24vw, 16.8rem); aspect-ratio: 1; border-radius: clamp(1rem, 2vw, 1.5rem); grid-row: 1 / span 2; grid-column: 2; box-shadow: 0 0 0 1px var(--line); }
h1 { align-self: end; color: var(--strong); font: 700 clamp(2.5rem, 7vw, 4rem)/1.2 var(--serif); }
h1 small { margin-left: .35em; color: var(--muted); font: 400 .4em/1.4 Inter, system-ui, sans-serif; white-space: nowrap; }
.intro { align-self: start; margin-top: 1rem; font-size: 1.125rem; }
.contacts { display: flex; flex-wrap: wrap; gap: .5rem 2rem; margin-top: 1.75rem; font-size: 1rem; }
.contacts > * { display: flex; align-items: center; gap: .6rem; }
.contacts a { color: var(--strong); font-weight: 600; }
.contacts span { color: var(--muted); }

section { margin-top: 4rem; }
h2 { display: flex; align-items: center; gap: 1.5rem; margin-bottom: 1.25rem; color: var(--strong); font: 700 1.875rem/1.4 var(--serif); }
h2::after { content: ""; flex: 1; border-top: 1px solid var(--line); }
.news li { display: grid; grid-template-columns: 10.5rem 1fr; padding-block: .35rem; }
.news time { color: var(--accent); font-size: .9375rem; font-weight: 600; }
.news a { font-weight: 600; }
.projects li { padding-block: 1.6rem; border-bottom: 1px solid var(--line); }
.projects li:first-child { padding-top: .25rem; }
.meta { display: flex; flex-wrap: wrap; align-items: center; gap: .25rem .9rem; color: var(--muted); font-size: .875rem; }
.meta b { padding: 0 .55rem; border-radius: .3rem; background: var(--tint); color: var(--accent); font-size: .8125rem; font-weight: 600; }
h3 { margin-top: .35rem; font-size: 1.1875rem; line-height: 1.5; }
h3 a { color: var(--strong); }
h3 a:hover { color: var(--accent); }
.more { display: inline-block; margin-top: 1.5rem; font-weight: 600; }
footer { margin-top: 5rem; border-top: 1px solid var(--line); color: var(--muted); font-size: .875rem; }
footer .wrap { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .25rem 2rem; padding-block: 1.5rem; }

@media (max-width: 40rem) {
	.brand img { display: none; }
	h1 { align-self: center; }
	h1 small { display: block; margin: .2rem 0 0; }
	.hero img { grid-row: 1; }
	.intro { grid-column: 1 / -1; margin-top: 1.75rem; font-size: 1.0625rem; }
	.news li { grid-template-columns: 1fr; padding-block: .5rem; }
}
@media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
</style>
</head>
<body>
<header class="top"><div class="wrap">
<a class="brand" href="#about"><img src="${icon}" alt="">${escapeHTML(name)}</a>
<nav aria-label="栏目"><a href="#about">关于</a><a href="#news">动态</a><a href="#projects">项目</a></nav>
<button type="button" aria-label="切换深色或浅色模式" title="切换深色或浅色模式">${themeIcon}</button>
</div></header>
<main class="wrap">
<div class="hero" id="about">
<h1>${escapeHTML(name)} <small>@${escapeHTML(user.login)}</small></h1>
<img src="${photo}" alt="${escapeHTML(name)} 的头像">
<div class="intro">
<p>${escapeHTML(bio)}</p>
<div class="contacts"><a href="${escapeHTML(user.html_url)}">${githubIcon}GitHub</a>${user.location ? `<span>${pinIcon}${escapeHTML(user.location)}</span>` : ''}</div>
</div>
</div>
<section id="news">
<h2>动态</h2>
<ul class="news">${news.map(newsItem).join('\n')}</ul>
</section>
<section id="projects">
<h2>项目</h2>
<ul class="projects">${featured.map(projectItem).join('\n')}</ul>
<a class="more" href="${escapeHTML(user.html_url)}?tab=repositories">在 GitHub 查看全部项目</a>
</section>
</main>
<footer><div class="wrap"><span>© ${escapeHTML(name)}</span><span>数据来自 GitHub，更新于 ${date(new Date().toISOString(), true)}</span></div></footer>
<script>
document.querySelector('.top button').addEventListener('click', () => {
	const root = document.documentElement
	const current = root.style.colorScheme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
	root.style.colorScheme = current === 'dark' ? 'light' : 'dark'
	try { localStorage.theme = root.style.colorScheme } catch {}
})
</script>
</body>
</html>
`

await writeFile(new URL('index.html', import.meta.url), html)
console.log(`已生成 ${user.login} 的主页：${featured.length} 个项目`)
