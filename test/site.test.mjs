import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { JSDOM } from "jsdom";

const pageUrl = new URL("../index.html", import.meta.url);
const docUrl = new URL("../docs/架构说明.md", import.meta.url);
const philosophy = "用ai做杠杆，创造适合自己的产品，";

function loadPage() {
  assert.ok(existsSync(pageUrl), "index.html 应该存在");
  const html = readFileSync(pageUrl, "utf8");
  const dom = new JSDOM(html, {
    runScripts: "dangerously",
    url: "http://127.0.0.1:4173/",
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

test("页面文件存在，并且是中文页面", () => {
  const { document } = loadPage();
  assert.equal(document.documentElement.lang, "zh-CN");
  assert.match(document.querySelector("meta[charset]").getAttribute("charset"), /utf-8/i);
  assert.match(
    document.querySelector('meta[name="viewport"]').getAttribute("content"),
    /width=device-width/
  );
  assert.equal(
    document.querySelector('meta[name="robots"]').getAttribute("content"),
    "noindex,nofollow"
  );
  assert.match(document.title, /尹翔宇/);
  assert.doesNotMatch(document.title, /用ai做杠杆/);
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
  assert.equal(visibleText(document).replace(/[^A-Za-z]/g, ""), "ai");
  assert.doesNotMatch(pos.textContent, /用AI|用Ai/);
});

test("区块顺序是首屏、作品或案例、关于、能提供什么、联系与关注", () => {
  const { document } = loadPage();
  assert.equal(document.body.firstElementChild.tagName, "HEADER");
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

test("手机菜单展开和收起同一组四个栏目", () => {
  const { html, document } = loadPage();
  const toggle = document.querySelector("button.menu-toggle");
  const nav = document.getElementById("primary-nav");
  assert.equal(document.querySelectorAll("button").length, 1);
  assert.equal(toggle.textContent.trim(), "菜单");
  assert.equal(toggle.getAttribute("aria-controls"), "primary-nav");
  assert.equal(toggle.getAttribute("aria-expanded"), "false");
  assert.equal(nav.classList.contains("is-open"), false);
  assert.match(block(html, ".menu-toggle"), /display:\s*none/);
  assert.match(
    html,
    /@media\s*\(\s*max-width:\s*47\.99rem\s*\)[\s\S]*?\.menu-toggle\s*\{[^}]*display:\s*inline-flex/
  );
  assert.match(
    html,
    /@media\s*\(\s*max-width:\s*47\.99rem\s*\)[\s\S]*?nav\.primary\.is-open\s*\{[^}]*display:\s*flex/
  );

  toggle.click();
  assert.equal(toggle.getAttribute("aria-expanded"), "true");
  assert.equal(nav.classList.contains("is-open"), true);

  nav.querySelector("a").click();
  assert.equal(toggle.getAttribute("aria-expanded"), "false");
  assert.equal(nav.classList.contains("is-open"), false);

  toggle.click();
  assert.equal(nav.classList.contains("is-open"), true);
  toggle.click();
  assert.equal(nav.classList.contains("is-open"), false);
});

test("作品、关于、能提供什么使用原型里的占位文案", () => {
  const { document } = loadPage();

  const works = [...document.querySelectorAll("#works .placeholder-box p")].map((p) => p.textContent.trim());
  assert.deepEqual(works, [
    "作品还在整理，稍后会放在这里。",
    "如果之后放入自制视频，也会出现在这里。",
  ]);
  const worksText = document.querySelector("#works").textContent;
  assert.doesNotMatch(worksText, /播放|万次|B站|抖音|小红书|YouTube|标题/);

  const about = [...document.querySelectorAll("#about .placeholder-box p")].map((p) => p.textContent.trim());
  assert.deepEqual(about, ["关于还在写，这里先留位置。"]);
  assert.doesNotMatch(document.querySelector("#about").textContent, /粉丝|收入|口碑|年经验|客户/);

  const offer = [...document.querySelectorAll("#offer .placeholder-box p")].map((p) => p.textContent.trim());
  assert.deepEqual(offer, ["能提供什么，还在整理，这里先留位置。"]);
  assert.equal(document.querySelector("#offer h2").textContent.trim(), "能提供什么");
  assert.doesNotMatch(document.querySelector("#offer").textContent, /可联系|商务合作|咨询|课程|代做|报价|价格/);

  for (const sel of ["#works", "#about", "#offer"]) {
    assert.equal(document.querySelector(`${sel} .placeholder-tag`).textContent.trim(), "占位");
  }
});

test("留下联系方式和去关注账号同等并排，没有主按钮", () => {
  const { html, document } = loadPage();
  const actions = [...document.querySelectorAll(".hero-actions a")];
  assert.equal(actions[0].className, "btn-equal");
  assert.equal(actions[1].className, "btn-equal");
  assert.equal(actions[0].getAttribute("style"), actions[1].getAttribute("style"));
  assert.equal(actions[0].parentElement, actions[1].parentElement);

  const entries = [...document.querySelectorAll("#contact .dual .entry")];
  assert.equal(entries.length, 2);
  assert.equal(entries[0].parentElement, entries[1].parentElement);
  assert.equal(entries[0].className, entries[1].className);
  assert.equal(entries[0].querySelector("h3").textContent.trim(), "留下联系方式");
  assert.equal(entries[1].querySelector("h3").textContent.trim(), "去关注账号");
  assert.equal(
    entries[0].querySelector("p").textContent.trim(),
    "留下联系方式的方式还没定，这里先留位置。"
  );
  assert.equal(
    entries[1].querySelector("p").textContent.trim(),
    "要关注的账号还没放上来，这里先留位置。"
  );
  for (const entry of entries) {
    assert.equal(entry.tagName, "DIV");
    assert.equal(entry.querySelector(".placeholder-tag").textContent.trim(), "占位");
    assert.equal(entry.querySelector("a, button, form, input, textarea"), null);
  }

  const footerLinks = [...document.querySelectorAll(".footer-entries a")];
  assert.equal(footerLinks.length, 2);
  assert.equal(footerLinks[0].className, footerLinks[1].className);

  assert.equal(document.querySelectorAll(".btn-primary, .is-primary, [data-primary]").length, 0);
  assert.doesNotMatch(html, /btn-primary|is-primary|主按钮/);
  assert.match(block(html, ".hero-actions"), /display:\s*flex/);
  assert.doesNotMatch(block(html, ".hero-actions"), /flex-direction:\s*column/);
  assert.match(block(html, ".dual"), /grid-template-columns:\s*1fr\s+1fr/);
  assert.match(
    html,
    /@media\s*\(\s*max-width:\s*39\.99rem\s*\)[\s\S]*?\.dual\s*\{[^}]*grid-template-columns:\s*1fr\s*;/
  );
  assert.match(
    html,
    /@media\s*\(\s*max-width:\s*39\.99rem\s*\)[\s\S]*?\.hero-actions\s*\{[^}]*flex-direction:\s*column/
  );
  assert.match(
    html,
    /@media\s*\(\s*max-width:\s*39\.99rem\s*\)[\s\S]*?\.btn-equal\s*\{[^}]*width:\s*100%/
  );
});

test("没有表单、邮箱、二维码，也没有评审栏或状态切换", () => {
  const { html, document } = loadPage();
  assert.equal(document.querySelectorAll("form, input, textarea, select").length, 0);
  assert.equal(document.querySelectorAll("img, svg, canvas, video, iframe").length, 0);
  assert.equal(document.querySelectorAll("a[href^='http'], a[target='_blank']").length, 0);
  assert.equal(document.querySelector(".review-bar, [data-prototype-only], [data-state-btn]"), null);
  assert.equal(document.body.getAttribute("data-state"), null);
  assert.doesNotMatch(html, /review-bar|data-state-btn|data-prototype-only|searchParams|查看状态/);
  assert.doesNotMatch(html, /https?:\/\//);
  assert.doesNotMatch(html, /mailto:|@font-face|fonts\.googleapis|fonts\.gstatic|fontshare|use\.typekit/i);

  const visible = visibleText(document);
  assert.doesNotMatch(visible, /二维码|微信|邮箱|表单|电话|QQ|加微信/);
  assert.doesNotMatch(visible, /空着|加载中|失败|请稍候|暂时没能打开|正在加载/);
  assert.doesNotMatch(html, /state=empty|state=loading|state=error|\?state=/);
});

test("页脚写明这是预览，对外网址暂无，品牌域名还没指过来", () => {
  const { document } = loadPage();
  assert.equal(
    document.querySelector(".footer-note").textContent.trim(),
    "这是预览，对外网址暂无，品牌域名还没指过来。"
  );
  const description = document.querySelector('meta[name="description"]').getAttribute("content");
  assert.match(description, /尹翔宇/);
  assert.match(description, /对外网址暂无，品牌域名还没指过来/);
  assert.doesNotMatch(visibleText(document), /https?:\/\/|www\./);
});

test("配色锁定为金偏黄编辑感，人名和理念用宋体，导航按钮用黑体", () => {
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

  assert.match(block(html, "body"), /background:\s*var\(--bg\)/);
  assert.match(block(html, "body"), /color:\s*var\(--text\)/);
  assert.match(block(html, "body"), /font-family:\s*var\(--font-sans\)/);
  assert.match(block(html, ".who-name"), /color:\s*var\(--gold\)/);
  assert.match(block(html, ".who-name"), /font-family:\s*var\(--font-serif\)/);
  assert.match(block(html, ".who-name::after"), /background:\s*var\(--gold\)/);
  assert.match(block(html, ".positioning"), /font-family:\s*var\(--font-serif\)/);
  assert.match(block(html, ".positioning"), /color:\s*var\(--text\)/);
  assert.match(block(html, ".placeholder-box"), /background:\s*var\(--bg-raised\)/);
  assert.match(block(html, ".placeholder-box"), /color:\s*var\(--text-muted\)/);
  assert.match(block(html, ".site-footer"), /background:\s*var\(--bg-deep\)/);
  assert.match(block(html, ".section h2"), /color:\s*var\(--gold\)/);
  assert.match(block(html, ".section h2"), /font-family:\s*var\(--font-serif\)/);
  assert.match(block(html, ".section-label::after"), /background:\s*var\(--gold\)/);
  assert.match(block(html, ".brand"), /font-family:\s*var\(--font-serif\)/);
  assert.match(block(html, ".btn-equal"), /min-height:\s*44px/);
  assert.match(block(html, ".menu-toggle"), /min-height:\s*44px/);

  assert.match(html, /--font-serif:[^;]*Songti SC[^;]*STSong[^;]*SimSun[^;]*serif/);
  assert.match(html, /--font-sans:[^;]*PingFang SC[^;]*Microsoft YaHei[^;]*Heiti SC[^;]*sans-serif/);
  assert.doesNotMatch(html, /#F7F4EF|#FFFFFF|#161513|linear-gradient|radial-gradient|box-shadow/i);
  assert.doesNotMatch(html, /唐卡|tangka\.online/i);
  assert.equal(html.match(/<link\b/g), null);
  assert.equal(html.match(/<script\b[^>]*\bsrc=/g), null);
});

test("页面没有假数字、口号、登录或站内生成", () => {
  const { html, document } = loadPage();
  const visible = visibleText(document);
  assert.doesNotMatch(visible, /\d/);
  assert.doesNotMatch(visible, /粉丝|收入|爆款|涨粉|口碑|搜索量|订阅|登录|注册|OpenAI|Google|ChatGPT|官方/);
  assert.doesNotMatch(html, /生成视频|付费|额度|仪表盘|弹窗/);
});

test("架构说明写明静态内容、无登录付款生成、密钥不进仓库、以及本地预览", () => {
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
});
