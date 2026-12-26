import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { TextDecoder, TextEncoder } from "node:util";
import vm from "node:vm";
import { JSDOM } from "jsdom";

const root = new URL("../", import.meta.url);

function read(path) {
  return readFileSync(new URL(path, root), "utf8");
}

function loadContentApi() {
  const sandbox = { globalThis: {} };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(read("js/content-files.js"), sandbox);
  return sandbox.XingyuContent;
}

function loadPublicPage(hash = "") {
  const html = read("index.html")
    .replace('<script src="./js/data-bundle.js"></script>', `<script>${read("js/data-bundle.js")}</script>`)
    .replace('<script src="./js/tech-tree-ui.js"></script>', `<script>${read("js/tech-tree-ui.js")}</script>`)
    .replace('<script src="./js/app.js" data-root="./"></script>', `<script data-root="./">${read("js/app.js")}</script>`);
  const dom = new JSDOM(html, {
    runScripts: "dangerously",
    url: "http://127.0.0.1:4173/" + hash,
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
      window.requestAnimationFrame = (cb) => window.setTimeout(() => cb(Date.now()), 0);
      window.cancelAnimationFrame = (id) => window.clearTimeout(id);
    },
  });
  return dom;
}

test("公开首页加载打包数据，编辑入口由页脚脚本渲染", () => {
  const html = read("index.html");
  assert.match(html, /js\/data-bundle\.js/);
  assert.doesNotMatch(html, /github_pat_/);
  assert.match(read("js/app.js"), /slice\(0, 6\)/);
  assert.match(read("data/site.json"), /"labelZh": "编辑"/);
  const app = read("js/app.js");
  assert.match(app, /window\.__LOCAL_REPLICA_DATA__/);
  assert.match(app, /Object\.assign\(DATA, window\.__LOCAL_REPLICA_DATA__\)/);
});

test("打包数据和 data 内容文件一致，且包含关于页文案", () => {
  const api = loadContentApi();
  const data = api.parseBundle(read("js/data-bundle.js"));
  for (const [key, path] of api.FILE_MAP) {
    assert.equal(JSON.stringify(data[key]), JSON.stringify(JSON.parse(read(path))), path);
  }
  assert.equal(data.about.contact.wechat, "Withgut");
  assert.equal(data.about.contact.email, "xiangyuyin83@gmail.com");
  assert.equal(data.about.contact.qrImage, "assets/wechat-qr.jpg");
  assert.equal(data.about.group.hintZh, "群聊占位");
  assert.equal(data.site.brand.nameZh, "星宇");
  assert.equal(data.home.hero.subtitleZh, "一个人从零起步，用 AI 不断尝试的真实记录");
  assert.equal(
    data.site.footerLinks.slice(0, 6).map((item) => item.labelZh).join("|"),
    "商业研究|项目公开|创业科技树|关于我|编辑|更新日志",
  );
});

test("改内容后会重写线上实际读取的打包文件", () => {
  const api = loadContentApi();
  const data = api.parseBundle(read("js/data-bundle.js"));
  const originals = { "js/data-bundle.js": read("js/data-bundle.js") };
  for (const [, path] of api.FILE_MAP) originals[path] = read(path);
  data.site.brand.sloganZh = "测试口号不要上线";
  const files = api.filesFromData(data, originals);
  assert.match(files["js/data-bundle.js"], /测试口号不要上线/);
  assert.match(files["data/site.json"], /测试口号不要上线/);
  assert.equal(files["data/home.json"], originals["data/home.json"].endsWith("\n") ? originals["data/home.json"] : originals["data/home.json"] + "\n");
});

test("编辑页默认只显示登录，不把令牌写进站点文件", () => {
  const html = read("edit.html");
  const js = read("js/edit.js");
  assert.match(html, /noindex,nofollow/);
  assert.match(html, /id="editor-panel" hidden/);
  assert.match(html, /type="password"/);
  assert.match(js, /xiangyuyin83-gif/);
  assert.match(js, /user\.login !== OWNER/);
  assert.match(js, /js\/data-bundle\.js/);
  assert.doesNotMatch(js, /ghp_[A-Za-z0-9]/);
  assert.doesNotMatch(js, /github_pat_/);
  assert.doesNotMatch(read("index.html"), /token/i);
});

test("公开首页和关于页仍显示原来的占位文字", async () => {
  const home = loadPublicPage();
  await new Promise((resolve) => home.window.document.addEventListener("DOMContentLoaded", resolve));
  await new Promise((resolve) => setTimeout(resolve, 50));
  const homeRoot = home.window.document.body.cloneNode(true);
  for (const el of homeRoot.querySelectorAll("script, style")) el.remove();
  const homeText = homeRoot.textContent;
  assert.match(homeText, /我在用 AI 把想法变成现实/);
  assert.match(homeText, /这是我的全部家当/);
  assert.match(homeText, /一个人从零起步，用 AI 不断尝试的真实记录/);
  assert.match(homeText, /微信 Withgut/);
  assert.match(homeText, /xiangyuyin83@gmail.com/);
  assert.doesNotMatch(homeText, /联系方式还没填写/);
  assert.doesNotMatch(homeText, /打开联系区占位/);
  assert.equal(home.window.document.querySelector("#brand-name").textContent, "星宇");
  home.window.close();

  const consult = loadPublicPage("#/consult");
  await new Promise((resolve) => consult.window.document.addEventListener("DOMContentLoaded", resolve));
  await new Promise((resolve) => setTimeout(resolve, 50));
  consult.window.location.hash = "#/consult";
  consult.window.dispatchEvent(new consult.window.HashChangeEvent("hashchange"));
  await new Promise((resolve) => setTimeout(resolve, 50));
  const consultRoot = consult.window.document.body.cloneNode(true);
  for (const el of consultRoot.querySelectorAll("script, style")) el.remove();
  const consultText = consultRoot.textContent;
  assert.match(consultText, /微信 Withgut/);
  assert.match(consultText, /xiangyuyin83@gmail.com/);
  assert.doesNotMatch(consultText, /联系方式不在本副本中填写/);
  consult.window.close();

  const about = loadPublicPage("#/about");
  await new Promise((resolve) => about.window.document.addEventListener("DOMContentLoaded", resolve));
  await new Promise((resolve) => setTimeout(resolve, 50));
  about.window.location.hash = "#/about";
  about.window.dispatchEvent(new about.window.HashChangeEvent("hashchange"));
  await new Promise((resolve) => setTimeout(resolve, 50));
  const aboutText = about.window.document.body.textContent;
  assert.match(aboutText, /我是尹翔宇/);
  assert.match(aboutText, /关于正文还没写，这里先留位置。/);
  const contactBlock = about.window.document.querySelector("#contact");
  assert.match(contactBlock.textContent, /微信 Withgut/);
  assert.match(contactBlock.textContent, /xiangyuyin83@gmail.com/);
  assert.doesNotMatch(contactBlock.textContent, /联系方式还没填写。/);
  assert.doesNotMatch(contactBlock.textContent, /邮箱 \/ 微信占位/);
  assert.match(aboutText, /群聊占位/);
  assert.match(aboutText, /群二维码占位/);
  assert.match(about.window.document.querySelector(".about-split-group").textContent, /联系方式还没填写。/);
  const qr = about.window.document.querySelector("#contact .qr-image");
  assert.ok(qr);
  assert.equal(qr.getAttribute("src"), "./assets/wechat-qr.jpg");
  about.window.close();
});

test("页脚内容栏按参考间距排出编辑和更新日志，找我栏显示联系方式", async () => {
  const home = loadPublicPage();
  await new Promise((resolve) => home.window.document.addEventListener("DOMContentLoaded", resolve));
  await new Promise((resolve) => setTimeout(resolve, 50));
  const cols = [...home.window.document.querySelectorAll(".footer-cols > div")];
  const contentLinks = [...cols[0].querySelectorAll("a")].map((a) => a.textContent.trim() + " " + a.getAttribute("href"));
  assert.equal(
    contentLinks.join("|"),
    "商业研究 #/research-map|项目公开 #/projects|创业科技树 #/tech-tree|关于我 #/about|编辑 ./edit.html|更新日志 #/changelog",
  );
  const contactText = cols[1].textContent;
  assert.match(contactText, /微信 Withgut/);
  assert.match(contactText, /xiangyuyin83@gmail.com/);
  assert.doesNotMatch(contactText, /联系方式还没填写/);
  assert.doesNotMatch(contactText, /邮箱 \/ 微信占位/);
  const css = read("css/styles.css");
  assert.match(css, /\.footer-cols a, \.footer-cols p \{ line-height: 24px; margin-bottom: 0; \}/);
  assert.match(css, /\.footer-cols a \+ a,[\s\S]*margin-top: 10px;/);
  home.window.close();
});

function encodeBase64(text) {
  return Buffer.from(text, "utf8").toString("base64");
}

function contentFiles() {
  const api = loadContentApi();
  const files = { "js/data-bundle.js": read("js/data-bundle.js") };
  for (const [, path] of api.FILE_MAP) files[path] = read(path);
  return files;
}

function loadEditPage() {
  const html = read("edit.html")
    .replace('<script src="./js/data-bundle.js"></script>', `<script>${read("js/data-bundle.js")}</script>`)
    .replace('<script src="./js/content-files.js"></script>', `<script>${read("js/content-files.js")}</script>`)
    .replace('<script src="./js/tech-tree-ui.js"></script>', `<script>${read("js/tech-tree-ui.js")}</script>`)
    .replace('<script src="./js/edit.js"></script>', `<script>${read("js/edit.js")}</script>`);
  const files = contentFiles();
  const dom = new JSDOM(html, {
    runScripts: "dangerously",
    url: "http://127.0.0.1:4173/edit.html",
    pretendToBeVisual: true,
    beforeParse(window) {
      window.TextDecoder = TextDecoder;
      window.TextEncoder = TextEncoder;
      window.fetch = async (url) => {
        const href = String(url);
        const reply = (body, status = 200) => ({
          ok: status >= 200 && status < 300,
          status,
          text: async () => JSON.stringify(body),
        });
        if (href.endsWith("/user")) return reply({ login: "xiangyuyin83-gif" });
        if (href.includes("/repos/xiangyuyin83-gif/yinxiangyu-site") && !href.includes("/contents/") && !href.includes("/git/")) {
          return reply({ permissions: { push: true } });
        }
        const match = href.match(/\/contents\/([^?]+)/);
        if (match) {
          const path = decodeURIComponent(match[1]);
          if (!files[path]) return reply({ message: "Not Found" }, 404);
          return reply({ encoding: "base64", content: encodeBase64(files[path]) });
        }
        return reply({ message: "unexpected " + href }, 500);
      };
    },
  });
  return dom;
}

test("所有者验证通过后能渲染全部分区，数组对象条目也能显示", async () => {
  const page = loadEditPage();
  await new Promise((resolve) => page.window.document.addEventListener("DOMContentLoaded", resolve));
  await new Promise((resolve) => setTimeout(resolve, 20));
  page.window.document.querySelector("#token-input").value = "local-mock-token";
  page.window.document.querySelector("#login-btn").click();
  await new Promise((resolve) => setTimeout(resolve, 80));

  const loginStatus = page.window.document.querySelector("#login-status").textContent;
  assert.equal(loginStatus.includes("key.endsWith is not a function"), false, loginStatus);
  assert.equal(page.window.document.querySelector("#editor-panel").hidden, false);
  assert.equal(page.window.document.querySelector("#login-panel").hidden, true);

  const api = loadContentApi();
  const expected = {
    site: ["首页", "一线自述", "商业研究", "#/about"],
    home: ["我在用 AI 把想法变成现实", "这是我的全部家当"],
    about: ["我是尹翔宇", "认识一下，加我微信"],
    consult: ["第一条路 · 长期共创", "定制开发"],
    researchMap: ["商业研究", "互联网世界地图"],
    blog: ["赚钱", "商业模式"],
    ledger: ["全部项目台账"],
    ledgerResearch: ["研究项目台账"],
    firsthand: ["一线自述"],
    changelog: ["更新日志"],
    techTree: ["想法", "验证需求"],
    internetMap: ["互联网入口", "中国"],
    industryTop: ["行业顶流"],
    crowdfunding: ["众筹平台地图"],
  };

  for (const [key] of api.FILE_MAP) {
    const button = page.window.document.querySelector(`[data-section="${key}"]`);
    assert.ok(button, "缺少分区按钮 " + key);
    button.click();
    const form = page.window.document.querySelector("#section-form");
    const text = form.textContent;
    const values = [...form.querySelectorAll("input, textarea")].map((el) => el.value).join("\n");
    const combined = text + "\n" + values;
    assert.equal(combined.includes("key.endsWith is not a function"), false, key);
    assert.ok(form.querySelectorAll("input, textarea").length > 0, key + " 没有可编辑字段");
    for (const snippet of expected[key] || []) {
      assert.match(combined, new RegExp(snippet.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), key + " 缺少 " + snippet);
    }
  }

  page.window.document.querySelector('[data-section="site"]').click();
  const siteForm = page.window.document.querySelector("#section-form").textContent;
  assert.match(siteForm, /第 1 条/);
  assert.match(siteForm, /第 5 条/);
  page.window.close();
});

test("编辑入口能删除这台浏览器里的科技树项目，并说明其他访客看不到", async () => {
  const page = loadEditPage();
  const now = new Date().toISOString();
  page.window.localStorage.setItem("xingyu-tech-projects-v1", JSON.stringify([
    { id: "local-1", name: "1", goal: "1", createdAt: now, updatedAt: now },
  ]));
  page.window.confirm = () => true;
  await new Promise((resolve) => page.window.document.addEventListener("DOMContentLoaded", resolve));
  await new Promise((resolve) => setTimeout(resolve, 20));
  page.window.document.querySelector("#token-input").value = "local-mock-token";
  page.window.document.querySelector("#login-btn").click();
  await new Promise((resolve) => setTimeout(resolve, 80));

  const panel = page.window.document.querySelector("#project-delete-panel");
  assert.match(panel.textContent, /项目公开上的项目/);
  assert.match(panel.textContent, /其他访客本来就看不到/);
  assert.match(panel.textContent, /1/);
  const del = panel.querySelector('[data-project-del="local"]');
  assert.ok(del);
  del.click();
  await new Promise((resolve) => setTimeout(resolve, 20));
  assert.equal(JSON.parse(page.window.localStorage.getItem("xingyu-tech-projects-v1") || "[]").length, 0);
  assert.match(page.window.document.querySelector("#project-delete-status").textContent, /其他访客本来就看不到/);
  assert.doesNotMatch(read("edit.html"), /ghp_|github_pat_/);
  assert.doesNotMatch(read("js/edit.js"), /ghp_|github_pat_/);
  page.window.close();
});
