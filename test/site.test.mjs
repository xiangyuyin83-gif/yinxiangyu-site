import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { JSDOM } from "jsdom";

const rootUrl = new URL("../", import.meta.url);
const pageUrl = new URL("../index.html", import.meta.url);
const docUrl = new URL("../docs/架构说明.md", import.meta.url);
const philosophy = "用ai做杠杆，创造适合自己的产品，";
const services = [
  "网站开发",
  "ai自动剪辑部署",
  "ai生成动画",
  "ai自动剪辑口播视频",
  "多agent运营账户",
  "多agent工作流搭建",
];

function loadPage() {
  assert.ok(existsSync(pageUrl), "index.html 应该存在");
  const html = readFileSync(pageUrl, "utf8");
  const dom = new JSDOM(html, {
    runScripts: "dangerously",
    url: "http://127.0.0.1:4173/",
    pretendToBeVisual: true,
    beforeParse(window) {
      window.matchMedia = () => ({
        matches: true,
        media: "(max-width: 47.99rem)",
        addEventListener() {},
        removeEventListener() {},
        addListener() {},
        removeListener() {},
      });
      window.requestAnimationFrame = (callback) => window.setTimeout(() => callback(Date.now()), 0);
      window.cancelAnimationFrame = (id) => window.clearTimeout(id);
    },
  });
  return { html, document: dom.window.document, window: dom.window };
}

function visibleText(document) {
  const root = document.body.cloneNode(true);
  for (const el of root.querySelectorAll("script, style")) el.remove();
  return root.textContent.replace(/\s+/g, "");
}

function block(html, selector) {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = html.match(new RegExp(`${escaped}\\s*\\{([^}]*)\\}`));
  assert.ok(match, `缺少样式规则 ${selector}`);
  return match[1];
}

function withoutFontFace(html) {
  return html.replace(/@font-face\s*\{[^}]*\}/g, "");
}

function keydown(window, key, extra = {}) {
  window.document.dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...extra }));
}

function delay(ms = 30) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

test("页面文件存在，并且是中文页面", () => {
  const { document } = loadPage();
  assert.equal(document.documentElement.lang, "zh-CN");
  assert.match(document.querySelector("meta[charset]").getAttribute("charset"), /utf-8/i);
  assert.match(document.querySelector('meta[name="viewport"]').getAttribute("content"), /width=device-width/);
  assert.equal(document.querySelector('meta[name="robots"]').getAttribute("content"), "noindex,nofollow");
  assert.equal(document.querySelector('meta[name="theme-color"]').getAttribute("content"), "#1A1309");
  assert.match(document.title, /尹翔宇/);
  assert.doesNotMatch(document.title, /用ai做杠杆/);
  const icons = [...document.querySelectorAll('link[rel="icon"]')];
  assert.ok(icons.some((link) => link.getAttribute("href") === "favicon.svg"));
  assert.ok(icons.some((link) => link.getAttribute("href") === "favicon.png"));
  assert.equal(document.querySelectorAll('link:not([rel="icon"])').length, 0);
});

test("页眉、首屏和页脚都是尹翔宇，定位句不是站名", () => {
  const { document } = loadPage();
  assert.equal(document.querySelectorAll("h1").length, 1);
  assert.equal(document.querySelector(".brand").textContent.trim(), "尹翔宇");
  assert.equal(document.querySelector("h1.who-name").textContent.trim(), "尹翔宇");
  assert.equal(document.querySelector(".footer-name").textContent.trim(), "尹翔宇");
  assert.equal(visibleText(document).split("尹翔宇").length - 1, 3);
  assert.equal(document.querySelector(".brand").getAttribute("href"), "#top");
  assert.notEqual(document.querySelector("h1").textContent.trim(), philosophy);
});

test("理念句原文保留，含小写 ai、句尾逗号，并在第一个逗号后换行", () => {
  const { html, document } = loadPage();
  const pos = document.querySelector("p.positioning");
  assert.ok(pos);
  assert.equal(pos.textContent.replace(/\s+/g, ""), philosophy);
  const line = pos.querySelector(".pos-line");
  assert.equal(line.textContent.trim(), "创造适合自己的产品，");
  const firstText = [...pos.childNodes].find((node) => node.nodeType === 3);
  assert.equal(firstText.textContent.replace(/\s+/g, ""), "用ai做杠杆，");
  assert.match(block(html, ".positioning .pos-line"), /display:\s*block/);
  assert.doesNotMatch(pos.textContent, /用AI|用Ai/);
  assert.doesNotMatch(document.querySelector("#about").textContent, /用ai做杠杆/);
});

test("页面里的拉丁字母只来自已确认文案", () => {
  const { document } = loadPage();
  const words = visibleText(document).match(/[A-Za-z]+/g);
  assert.deepEqual(words, ["ai", "ai", "ai", "ai", "agent", "agent", "Withgut", "qq", "com"]);
  const digits = visibleText(document).match(/\d+/g);
  assert.deepEqual(digits, ["01", "02", "03", "04", "05", "06", "3298168761"]);
});

test("区块顺序是首屏、作品或案例、关于、能提供什么、联系与关注", () => {
  const { document } = loadPage();
  const skip = document.body.firstElementChild;
  assert.equal(skip.className, "skip-link");
  assert.equal(skip.textContent.trim(), "跳到主要内容");
  assert.equal(skip.getAttribute("href"), "#main");
  assert.equal(document.querySelector("main").id, "main");
  assert.equal(document.querySelector(".review-bar"), null);
  const ids = [...document.querySelectorAll("main section")].map((section) => section.id);
  assert.deepEqual(ids, ["top", "works", "about", "offer", "contact"]);
  const headings = [...document.querySelectorAll("main h2")].map((heading) => heading.textContent.trim());
  assert.deepEqual(headings, ["作品或案例", "关于", "能提供什么", "联系与关注"]);
  const tags = [...document.body.children]
    .map((el) => el.tagName)
    .filter((tag) => ["HEADER", "MAIN", "FOOTER"].includes(tag));
  assert.deepEqual(tags, ["HEADER", "MAIN", "FOOTER"]);
});

test("页内导航、首屏按钮和页脚链接跳到对应区块", () => {
  const { document } = loadPage();
  const nav = [...document.querySelectorAll("#primary-nav a")].map((link) => [
    link.textContent.trim(),
    link.getAttribute("href"),
  ]);
  assert.deepEqual(nav, [
    ["作品", "#works"],
    ["关于", "#about"],
    ["能提供什么", "#offer"],
    ["联系与关注", "#contact"],
  ]);
  assert.equal(document.querySelector("#primary-nav").getAttribute("aria-label"), "页面栏目");

  const actions = [...document.querySelectorAll(".hero-actions a")];
  assert.equal(actions.length, 2);
  assert.deepEqual(
    actions.map((link) => [link.textContent.trim(), link.getAttribute("href")]),
    [
      ["看作品", "#works"],
      ["联系与关注", "#contact"],
    ]
  );

  const footerLinks = [...document.querySelectorAll(".footer-entries a")];
  assert.deepEqual(
    footerLinks.map((link) => [link.textContent.trim(), link.getAttribute("href")]),
    [
      ["留下联系方式", "#contact"],
      ["去关注账号", "#contact"],
    ]
  );

  for (const link of document.querySelectorAll("a[href^='#']")) {
    const id = link.getAttribute("href").slice(1);
    assert.ok(document.getElementById(id), `${link.textContent.trim()} 指向了不存在的 #${id}`);
  }
});

test("窄屏菜单覆盖顶区，文案改为关闭，Esc 交回焦点并挡住 Tab", async () => {
  const { html, document, window } = loadPage();
  const toggle = document.querySelector("button.menu-toggle");
  const nav = document.getElementById("primary-nav");
  const links = [...nav.querySelectorAll("a")];
  assert.equal(document.querySelectorAll("button").length, 1);
  assert.equal(toggle.textContent.trim(), "菜单");
  assert.equal(toggle.getAttribute("aria-expanded"), "false");
  assert.equal(toggle.getAttribute("aria-label"), "打开菜单");
  assert.equal(nav.classList.contains("is-open"), false);
  assert.match(block(html, ".menu-toggle"), /display:\s*none/);
  assert.match(block(html, ".menu-toggle"), /min-height:\s*44px/);
  assert.match(html, /@media\s*\(\s*max-width:\s*47\.99rem\s*\)[\s\S]*?\.menu-toggle\s*\{[^}]*display:\s*inline-flex/);
  assert.match(html, /@media\s*\(\s*max-width:\s*47\.99rem\s*\)[\s\S]*?nav\.primary\s*\{[^}]*position:\s*fixed/);
  assert.match(html, /@media\s*\(\s*max-width:\s*47\.99rem\s*\)[\s\S]*?nav\.primary\s*\{[^}]*top:\s*0/);
  assert.match(html, /@media\s*\(\s*max-width:\s*47\.99rem\s*\)[\s\S]*?nav\.primary\s*\{[^}]*height:\s*100dvh/);
  assert.match(html, /@media\s*\(\s*max-width:\s*47\.99rem\s*\)[\s\S]*?nav\.primary\.is-open\s*\{[^}]*opacity:\s*1/);
  assert.match(block(html, "nav.primary a.is-current"), /color:\s*var\(--gold\)/);
  assert.match(block(html, "nav.primary a.is-current"), /border-bottom-color:\s*var\(--gold\)/);
  assert.match(
    html,
    /@media\s*\(\s*max-width:\s*47\.99rem\s*\)[\s\S]*?nav\.primary a\.is-current\s*\{[^}]*border-left-color:\s*var\(--gold\)/
  );

  toggle.click();
  await delay();
  assert.equal(toggle.textContent.trim(), "关闭");
  assert.equal(toggle.getAttribute("aria-expanded"), "true");
  assert.equal(toggle.getAttribute("aria-label"), "关闭菜单");
  assert.equal(nav.classList.contains("is-open"), true);
  assert.equal(document.body.classList.contains("menu-open"), true);
  assert.equal(document.activeElement, links[0]);

  links.at(-1).focus();
  keydown(window, "Tab");
  assert.equal(document.activeElement, toggle);
  keydown(window, "Tab", { shiftKey: true });
  assert.equal(document.activeElement, links.at(-1));

  keydown(window, "Escape");
  assert.equal(nav.classList.contains("is-open"), false);
  assert.equal(document.body.classList.contains("menu-open"), false);
  assert.equal(toggle.textContent.trim(), "菜单");
  assert.equal(document.activeElement, toggle);

  toggle.click();
  await delay();
  links[2].click();
  assert.equal(nav.classList.contains("is-open"), false);
  assert.equal(toggle.textContent.trim(), "菜单");
});

test("滚动位置标出当前栏目，失焦后仍与位置一致", () => {
  const { document, window } = loadPage();
  const nav = document.getElementById("primary-nav");
  const tops = { works: 5000, about: 5000, offer: 5000, contact: 5000 };
  for (const id of Object.keys(tops)) {
    document.getElementById(id).getBoundingClientRect = () => ({
      top: tops[id],
      bottom: tops[id] + 100,
      left: 0,
      right: 10,
      width: 10,
      height: 100,
    });
  }
  const scroll = () => window.dispatchEvent(new window.Event("scroll"));
  scroll();
  assert.equal(nav.querySelector(".is-current"), null);

  tops.works = 0;
  scroll();
  assert.equal(nav.querySelector(".is-current").getAttribute("href"), "#works");
  assert.equal(nav.querySelector('[href="#works"]').getAttribute("aria-current"), "location");

  tops.about = 0;
  tops.offer = 0;
  scroll();
  assert.equal(nav.querySelector(".is-current").getAttribute("href"), "#offer");
  document.body.focus();
  scroll();
  assert.equal(nav.querySelector(".is-current").getAttribute("href"), "#offer");
  assert.equal(nav.querySelectorAll(".is-current").length, 1);
});

test("作品和关于仍是可识别占位，并且不是同一块模板", () => {
  const { html, document } = loadPage();
  assert.equal(document.querySelector("#works .image-slot").textContent.trim(), "图片还没放上来");
  assert.equal(document.querySelectorAll("#works img").length, 0);
  const works = [...document.querySelectorAll("#works .placeholder-box p")].map((p) => p.textContent.trim());
  assert.deepEqual(works, ["作品还在整理，稍后会放在这里。", "如果之后放入自制视频，也会出现在这里。"]);
  assert.equal(document.querySelector("#works .placeholder-tag").textContent.trim(), "占位");
  assert.doesNotMatch(document.querySelector("#works").textContent, /播放|万次|B站|抖音|小红书|YouTube/);
  assert.match(block(html, ".works-placeholder"), /min-height:\s*11rem/);

  const about = [...document.querySelectorAll("#about .placeholder-box p")].map((p) => p.textContent.trim());
  assert.deepEqual(about, ["关于还在写，这里先留位置。"]);
  assert.equal(document.querySelector("#about .placeholder-tag").textContent.trim(), "占位");
  assert.equal(document.querySelector("#about .image-slot"), null);
  assert.match(block(html, ".about-placeholder"), /min-height:\s*0/);
  assert.doesNotMatch(document.querySelector("#about").textContent, /粉丝|收入|口碑|年经验|客户/);
  assert.match(block(html, ".placeholder-box"), /border:\s*2px dashed/);
  assert.match(block(html, ".image-slot"), /border:\s*2px dashed/);
});

test("能提供什么是六项服务原文，不是占位，也不是站内入口", () => {
  const { html, document } = loadPage();
  assert.equal(document.querySelector("#offer h2").textContent.trim(), "能提供什么");
  const names = [...document.querySelectorAll("#offer .service-name")].map((el) => el.textContent.trim());
  const indexes = [...document.querySelectorAll("#offer .service-idx")].map((el) => el.textContent.trim());
  assert.deepEqual(names, services);
  assert.deepEqual(indexes, ["01", "02", "03", "04", "05", "06"]);
  assert.equal(document.querySelector("#offer .placeholder-box, #offer .placeholder-tag"), null);
  assert.equal(document.querySelectorAll("#offer a, #offer button, #offer form").length, 0);
  assert.doesNotMatch(document.querySelector("#offer").textContent, /可联系|商务合作|咨询|课程|代做|报价|价格|还在整理/);
  assert.match(block(html, ".section-offer"), /background:\s*var\(--bg-deep\)/);
  assert.match(block(html, ".section-offer"), /max-width:\s*none/);
  assert.match(block(html, ".service-list li"), /border-top:\s*1px solid/);
});

test("留下联系方式和去关注账号同等并排，微信和邮箱已写入，账号仍占位", () => {
  const { html, document } = loadPage();
  const actions = [...document.querySelectorAll(".hero-actions a")];
  assert.equal(actions[0].className, "btn-equal");
  assert.equal(actions[1].className, "btn-equal");
  assert.equal(actions[0].getAttribute("style"), actions[1].getAttribute("style"));
  assert.match(block(html, ".hero-actions"), /display:\s*flex/);
  assert.doesNotMatch(block(html, ".hero-actions"), /flex-direction:\s*column/);
  assert.match(block(html, ".dual"), /grid-template-columns:\s*1fr\s+1fr/);
  assert.match(html, /@media\s*\(\s*max-width:\s*39\.99rem\s*\)[\s\S]*?\.dual\s*\{[^}]*grid-template-columns:\s*1fr\s*;/);
  assert.match(html, /@media\s*\(\s*max-width:\s*39\.99rem\s*\)[\s\S]*?\.hero-actions\s*\{[^}]*flex-direction:\s*column/);
  assert.match(html, /@media\s*\(\s*max-width:\s*39\.99rem\s*\)[\s\S]*?\.btn-equal\s*\{[^}]*width:\s*100%/);
  assert.equal(document.querySelectorAll(".btn-primary, .is-primary, [data-primary]").length, 0);
  assert.doesNotMatch(html, /btn-primary|is-primary|主按钮/);

  const entries = [...document.querySelectorAll("#contact .dual .entry")];
  assert.equal(entries.length, 2);
  assert.equal(entries[0].parentElement, entries[1].parentElement);
  assert.equal(entries[0].classList.contains("entry-filled"), true);
  assert.equal(entries[1].classList.contains("entry-placeholder"), true);
  assert.match(block(html, ".entry-filled"), /border:\s*1px solid/);
  assert.match(block(html, ".entry-placeholder"), /border:\s*2px dashed/);
  assert.equal(entries[0].querySelector("h3").textContent.trim(), "留下联系方式");
  assert.equal(entries[1].querySelector("h3").textContent.trim(), "去关注账号");

  const wechat = entries[0].querySelector(".contact-value");
  assert.equal(wechat.textContent.trim(), "Withgut");
  assert.equal(wechat.querySelector("a"), null);
  assert.equal(wechat.closest("a"), null);
  const mail = entries[0].querySelector('a[href^="mailto:"]');
  assert.equal(mail.getAttribute("href"), "mailto:3298168761@qq.com");
  assert.equal(mail.textContent.trim(), "3298168761@qq.com");
  assert.equal(mail.classList.contains("contact-mail"), true);
  assert.match(block(html, ".contact-mail"), /min-height:\s*44px/);
  assert.match(block(html, ".contact-mail"), /display:\s*inline-flex/);
  assert.equal(document.querySelectorAll('a[href^="mailto:"]').length, 1);

  const follows = [...entries[1].querySelectorAll(".follow-list li")].map((li) => li.textContent.replace(/\s+/g, ""));
  assert.deepEqual(follows, ["抖音账号还没放上来", "哔哩哔哩账号还没放上来", "推特账号还没放上来"]);
  assert.equal(entries[1].querySelector(".placeholder-tag").textContent.trim(), "占位");
  assert.equal(entries[1].querySelectorAll("a").length, 0);
  assert.equal(document.querySelectorAll("#contact form, #contact input, #contact textarea").length, 0);

  const footerLinks = [...document.querySelectorAll(".footer-entries a")];
  assert.equal(footerLinks.length, 2);
  assert.equal(footerLinks[0].className, footerLinks[1].className);
});

test("没有表单、二维码、评审栏或状态切换", () => {
  const { html, document } = loadPage();
  assert.equal(document.querySelectorAll("form, input, textarea, select").length, 0);
  assert.equal(document.querySelectorAll("img, svg, canvas, video, iframe").length, 0);
  assert.equal(document.querySelectorAll("a[href^='http'], a[target='_blank']").length, 0);
  assert.equal(document.querySelector(".review-bar, [data-prototype-only], [data-state-btn]"), null);
  assert.equal(document.body.getAttribute("data-state"), null);
  assert.doesNotMatch(html, /review-bar|data-state-btn|data-prototype-only|searchParams|查看状态|backdrop-filter/);
  assert.doesNotMatch(html, /https?:\/\//);
  assert.doesNotMatch(html, /fonts\.googleapis|fonts\.gstatic|fontshare|use\.typekit|@import/i);
  const visible = visibleText(document);
  assert.doesNotMatch(visible, /二维码|表单|加微信|空着|加载中|失败|请稍候|暂时没能打开|正在加载/);
  assert.doesNotMatch(html, /state=empty|state=loading|state=error|\?state=/);
});

test("页脚写明这是预览，对外网址暂无，品牌域名还没指过来", () => {
  const { document } = loadPage();
  assert.equal(document.querySelector(".footer-note").textContent.trim(), "这是预览，对外网址暂无，品牌域名还没指过来。");
  const description = document.querySelector('meta[name="description"]').getAttribute("content");
  assert.match(description, /尹翔宇/);
  assert.match(description, /对外网址暂无，品牌域名还没指过来/);
  assert.doesNotMatch(visibleText(document), /https?:\/\/|www\./);
});

test("配色、不透明页眉、字重和本地字体按提升原型锁定", () => {
  const { html } = loadPage();
  const readVar = (name) => {
    const match = html.match(new RegExp(`${name}\\s*:\\s*(#[0-9A-Fa-f]{6})`));
    assert.ok(match, `缺少颜色变量 ${name}`);
    return match[1].toUpperCase();
  };
  assert.equal(readVar("--bg"), "#241A0D");
  assert.equal(readVar("--bg-raised"), "#2E2312");
  assert.equal(readVar("--bg-deep"), "#1A1309");
  assert.equal(readVar("--text"), "#F7E7B8");
  assert.equal(readVar("--text-muted"), "#D2B86A");
  assert.equal(readVar("--gold"), "#E1BE4A");

  assert.match(block(html, "body"), /background-color:\s*var\(--bg\)/);
  assert.ok((block(html, "body").match(/radial-gradient|repeating-linear-gradient|linear-gradient/g) || []).length >= 3);
  assert.match(block(html, "body"), /color:\s*var\(--text\)/);
  assert.match(block(html, "body"), /font-family:\s*var\(--font-sans\)/);
  assert.match(block(html, "body"), /font-weight:\s*400/);
  assert.match(block(html, ".site-header"), /background:\s*var\(--bg-deep\)/);
  assert.doesNotMatch(block(html, ".site-header"), /rgba|opacity:\s*0|backdrop-filter/);
  assert.doesNotMatch(html, /rgba\(\s*27\s*,\s*21\s*,\s*16/);
  assert.match(block(html, ".who-name"), /color:\s*var\(--gold\)/);
  assert.match(block(html, ".who-name"), /font-family:\s*var\(--font-serif\)/);
  assert.match(block(html, ".who-name"), /font-weight:\s*700/);
  assert.match(block(html, ".who-name"), /letter-spacing:\s*0\.02em/);
  assert.match(block(html, ".who-name::after"), /background:\s*var\(--gold\)/);
  assert.match(block(html, ".positioning"), /font-family:\s*var\(--font-serif\)/);
  assert.match(block(html, ".positioning"), /font-weight:\s*400/);
  assert.match(block(html, ".positioning"), /color:\s*var\(--text\)/);
  assert.match(html, /\.who-name\s*\{[^}]*font-size:\s*clamp\(4\.5rem,\s*11vw,\s*8\.25rem\)/);
  assert.match(html, /\.kicker\s*\{[^}]*font-size:\s*0\.75rem/);
  assert.match(html, /\.positioning\s*\{[^}]*font-size:\s*clamp\(1\.2rem,\s*2\.6vw,\s*1\.75rem\)/);
  assert.match(block(html, ".placeholder-box"), /background:\s*var\(--bg-raised\)/);
  assert.match(block(html, ".placeholder-box"), /color:\s*var\(--text-muted\)/);
  assert.match(block(html, ".site-footer"), /background:\s*var\(--bg-deep\)/);
  assert.match(block(html, ".brand"), /font-family:\s*var\(--font-serif\)/);
  assert.match(block(html, ".btn-equal"), /min-height:\s*44px/);
  assert.match(block(html, ".btn-equal"), /font-weight:\s*400/);
  assert.match(html, /::selection\s*\{[^}]*background:\s*var\(--gold\)[^}]*color:\s*var\(--bg-deep\)/);
  assert.match(html, /--font-serif:\s*"Yin Song",\s*serif/);
  assert.match(html, /--font-sans:\s*"Yin Hei",\s*sans-serif/);
  assert.match(html, /--motion:\s*200ms/);
  assert.match(block(html, "a"), /transition:[^;]*var\(--motion\)/);
  assert.match(html, /@media\s*\(\s*prefers-reduced-motion:\s*reduce\s*\)[\s\S]*transition:\s*none\s*!important/);
  assert.match(html, /\.hero\s*\{[^}]*min-height:\s*calc\(100dvh\s*-\s*var\(--header-h\)\)/);
  assert.doesNotMatch(html, /--review-offset|900\.6px|844\.6px/);
  assert.doesNotMatch(html, /#F7F4EF|#FFFFFF|#161513|box-shadow|font-weight:\s*500/i);
  assert.match(html, /radial-gradient\([^)]*rgba\(\s*225\s*,\s*190\s*,\s*74/);
  assert.doesNotMatch(html, /OpenClaw|GITHUB STARS|JetBrains|Space Grotesk|lobster|#22d3ee|#fb7185|#ff5c1c/i);
  assert.doesNotMatch(html, /唐卡|tangka\.online/i);
  assert.equal(html.match(/<script\b[^>]*\bsrc=/g), null);

  const elementCss = withoutFontFace(html);
  const weights = [...elementCss.matchAll(/font-weight:\s*(\d+)/g)].map((match) => match[1]);
  assert.ok(weights.filter((weight) => weight === "700").length >= 4);
  assert.ok(weights.every((weight) => weight === "400" || weight === "700"));
  for (const file of [
    "fonts/yin-song-regular.woff2",
    "fonts/yin-song-bold.woff2",
    "fonts/yin-hei-regular.woff2",
    "fonts/yin-hei-bold.woff2",
  ]) {
    assert.match(html, new RegExp(`url\\("${file}"\\)\\s*format\\("woff2"\\)`));
    assert.ok(existsSync(new URL(file, rootUrl)), `${file} 应该入库`);
  }
  assert.match(html, /font-family:\s*"Yin Song"[\s\S]*font-weight:\s*400/);
  assert.match(html, /font-family:\s*"Yin Song"[\s\S]*font-weight:\s*700/);
  assert.match(html, /font-family:\s*"Yin Hei"[\s\S]*font-weight:\s*400/);
  assert.match(html, /font-family:\s*"Yin Hei"[\s\S]*font-weight:\s*700/);
});

test("字体文件、许可证和站标整包在仓库里", () => {
  for (const rel of ["fonts/LICENSE.txt", "fonts/SOURCE.txt", "favicon.svg", "favicon.png"]) {
    assert.ok(existsSync(new URL(rel, rootUrl)), `${rel} 应该入库`);
  }
  const license = readFileSync(new URL("fonts/LICENSE.txt", rootUrl), "utf8");
  const source = readFileSync(new URL("fonts/SOURCE.txt", rootUrl), "utf8");
  const icon = readFileSync(new URL("favicon.svg", rootUrl), "utf8");
  assert.match(license, /SIL OPEN FONT LICENSE Version 1\.1/);
  assert.match(license.replace(/\s+/g, " "), /Reserved Font Name 'Source'/);
  assert.match(source, /Yin Song/);
  assert.match(source, /Yin Hei/);
  assert.match(source, /SIL Open Font License 1\.1/);
  assert.match(icon, /#1A1309/);
  assert.match(icon, /#E1BE4A/);
  assert.match(icon, /aria-label="尹"/);
});

test("页面没有假数字、口号、登录或站内生成", () => {
  const { html, document } = loadPage();
  const visible = visibleText(document).replace(/3298168761/g, "").replace(/0[1-6]/g, "");
  assert.doesNotMatch(visible, /\d/);
  assert.doesNotMatch(visible, /粉丝|收入|爆款|涨粉|口碑|搜索量|订阅|登录|注册|OpenAI|Google|ChatGPT|官方/);
  assert.doesNotMatch(html, /生成视频|付费|额度|仪表盘|弹窗/);
});

test("首屏仍是左文右窗，下面几屏不再套同一套分栏", () => {
  const { html, document } = loadPage();
  assert.equal(document.querySelector(".header-prompt"), null);
  assert.doesNotMatch(visibleText(document), /\$|~/);

  const split = document.querySelector("#top > .split");
  assert.ok(split);
  assert.equal(split.children.length, 2);
  assert.equal(split.children[0].querySelector("h1").textContent.trim(), "尹翔宇");
  assert.equal(split.children[0].querySelector(".path-label"), null);
  assert.equal(split.children[0].querySelectorAll(".hero-actions a").length, 2);
  const index = [...split.children[1].querySelectorAll("a")].map((link) => [
    link.textContent.trim(),
    link.getAttribute("href"),
  ]);
  assert.deepEqual(index, [
    ["作品", "#works"],
    ["关于", "#about"],
    ["能提供什么", "#offer"],
    ["联系与关注", "#contact"],
  ]);
  assert.equal(split.children[1].querySelector("pre, code"), null);
  assert.doesNotMatch(split.children[1].textContent, /\d|OpenClaw|GITHUB|STARS|粉丝|万/);
  assert.match(block(html, ".hero .split"), /grid-template-columns:\s*minmax\(16rem,\s*0\.85fr\)\s+minmax\(0,\s*1\.15fr\)/);
  assert.match(html, /@media\s*\(\s*max-width:\s*47\.99rem\s*\)[\s\S]*?\.split\s*\{[^}]*grid-template-columns:\s*1fr/);

  for (const id of ["works", "about", "offer", "contact"]) {
    assert.equal(document.querySelector(`#${id} > .split`), null, `${id} 不再使用首屏那套分栏`);
  }
  assert.ok(document.querySelector("#works > .stage-frame"));
  assert.ok(document.querySelector("#about > .about-aside"));
  assert.equal(document.querySelector("#about .term-window"), null);
  assert.ok(document.querySelector("#offer > .service-list"));
  assert.equal(document.querySelector("#offer .split"), null);
  assert.ok(document.querySelector("#contact > .contact-board"));
  assert.equal(document.querySelector(".site-footer .split"), null);
  assert.equal(document.querySelector(".footer-name").textContent.trim(), "尹翔宇");
  assert.equal(document.querySelector(".footer-note").textContent.trim(), "这是预览，对外网址暂无，品牌域名还没指过来。");

  const big = html.match(/\.who-name\s*\{[^}]*clamp\([^,]+,[^,]+,\s*([\d.]+)rem\)/);
  const small = html.match(/\.kicker\s*\{[^}]*font-size:\s*([\d.]+)rem/);
  assert.ok(big && small);
  assert.ok(Number(big[1]) / Number(small[1]) >= 3);
});

test("加载时交错显现，减少动态时停住", () => {
  const { html } = loadPage();
  const delays = html.match(/animation-delay:\s*[\d.]+s/g) || [];
  assert.ok(delays.length >= 4);
  assert.ok(new Set(delays).size >= 3);
  assert.match(html, /@keyframes\s+enter/);
  assert.match(html, /@media\s*\(\s*prefers-reduced-motion:\s*reduce\s*\)[\s\S]*animation:\s*none\s*!important/);
});

test("架构说明写明本地字体、已填内容、仍占位的部分，以及没有上线", () => {
  assert.ok(existsSync(docUrl), "docs/架构说明.md 应该存在");
  const doc = readFileSync(docUrl, "utf8");
  assert.match(doc, /尹翔宇/);
  assert.match(doc, /静态/);
  assert.match(doc, /index\.html/);
  assert.match(doc, /没有登录|无登录/);
  assert.match(doc, /密钥/);
  assert.match(doc, /不写入仓库|不进仓库|不要写进仓库/);
  assert.match(doc, /本地/);
  assert.match(doc, /品牌域名还没指过来/);
  assert.match(doc, /GitHub Pages/);
  assert.match(doc, /Yin Song/);
  assert.match(doc, /Yin Hei/);
  assert.match(doc, /网站开发/);
  assert.match(doc, /3298168761@qq\.com/);
  assert.match(doc, /仍占位|还在整理|账号还没放上来/);
  assert.match(doc, /评审栏/);
  assert.match(doc, /不得视为第一版完成|不是上线|未达/);
  assert.doesNotMatch(doc, /已经上线|已达 AC-20|保证获奖|已经获奖/);
});
