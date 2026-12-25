import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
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

test("公开首页加载打包数据，并且看不到编辑入口", () => {
  const html = read("index.html");
  assert.match(html, /js\/data-bundle\.js/);
  assert.doesNotMatch(html, /edit\.html/);
  assert.doesNotMatch(html, /编辑/);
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
  assert.equal(data.about.contact.wechat, "");
  assert.equal(data.about.contact.email, "");
  assert.equal(data.site.brand.nameZh, "星宇");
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
  const homeText = home.window.document.body.textContent;
  assert.match(homeText, /我在用 AI 把想法变成现实/);
  assert.match(homeText, /这是我的全部家当/);
  assert.match(homeText, /联系方式还没填写/);
  assert.equal(home.window.document.querySelector("#brand-name").textContent, "星宇");
  home.window.close();

  const about = loadPublicPage("#/about");
  await new Promise((resolve) => about.window.document.addEventListener("DOMContentLoaded", resolve));
  await new Promise((resolve) => setTimeout(resolve, 50));
  about.window.location.hash = "#/about";
  about.window.dispatchEvent(new about.window.HashChangeEvent("hashchange"));
  await new Promise((resolve) => setTimeout(resolve, 50));
  const aboutText = about.window.document.body.textContent;
  assert.match(aboutText, /我是尹翔宇/);
  assert.match(aboutText, /关于正文还没写，这里先留位置。/);
  assert.match(aboutText, /联系方式还没填写。/);
  assert.match(aboutText, /邮箱 \/ 微信占位/);
  about.window.close();
});
