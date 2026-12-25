import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { JSDOM } from "jsdom";

const root = new URL("../", import.meta.url);

function read(path) {
  return readFileSync(new URL(path, root), "utf8");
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
      window.scrollTo = () => {};
      window.IntersectionObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
      window.requestAnimationFrame = (cb) => window.setTimeout(() => cb(Date.now()), 0);
      window.cancelAnimationFrame = (id) => window.clearTimeout(id);
    },
  });
  return dom;
}

function delay(ms = 40) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function ready(hash) {
  const dom = loadPublicPage(hash);
  await delay(80);
  return dom;
}

async function go(dom, hash) {
  dom.window.location.hash = hash;
  dom.window.dispatchEvent(new dom.window.HashChangeEvent("hashchange"));
  await delay(40);
}

function groupRows(document, title) {
  const groups = [...document.querySelectorAll(".ledger-group")];
  const hit = groups.find((g) => g.querySelector("h2")?.textContent === title);
  return hit ? [...hit.querySelectorAll("tbody tr")].map((tr) => tr.textContent.replace(/\s+/g, " ").trim()) : [];
}

test("科技树文案、锁定卡片和项目公开同步按同一浏览器工作", async () => {
  const bundle = read("js/data-bundle.js");
  assert.match(bundle, /例：双语对照翻译插件/);
  assert.match(bundle, /每日打卡/);
  assert.match(bundle, /👁 小预览/);
  assert.doesNotMatch(bundle, /不会写进项目公开页/);
  assert.doesNotMatch(read("js/tech-tree-ui.js"), /清空本地全部数据/);

  const dom = await ready("#/tech-tree");
  const { document } = dom.window;
  const window = dom.window;
  const createText = document.body.textContent;
  assert.match(createText, /例：双语对照翻译插件/);
  assert.match(createText, /例：为读外文的人，做真正好用的网页双语对照翻译/);
  assert.match(createText, /每日打卡/);
  assert.equal(document.querySelector('input[name="name"]').getAttribute("placeholder"), "例：双语对照翻译插件");

  document.querySelector('input[name="name"]').value = "模拟翻译插件";
  document.querySelector('input[name="name"]').dispatchEvent(new window.Event("input", { bubbles: true }));
  document.querySelector('input[name="goal"]').value = "为读外文的人做双语对照";
  document.querySelector("#tree-create-form").dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
  await delay();

  const locked = [...document.querySelectorAll(".tt-card.is-locked")];
  assert.ok(locked.length >= 5);
  assert.match(locked[0].textContent, /验证需求/);
  assert.match(locked[0].textContent, /小预览/);
  assert.match(document.body.textContent, /✍️ 展开填写/);
  assert.match(document.body.textContent, /🗑 删除/);
  assert.doesNotMatch(document.body.textContent, /不会写进项目公开页/);
  assert.match(document.body.textContent, /其他访客看不到/);

  await go(dom, "#/projects");
  assert.match(groupRows(document, "未开始").join(" "), /模拟翻译插件/);
  assert.match(groupRows(document, "未开始").join(" "), /为读外文的人做双语对照/);

  await go(dom, "#/tech-tree");
  document.querySelector('.tt-card[data-stage="idea"]').click();
  await delay();
  const firstAnswer = document.querySelector('.tt-panel textarea[data-q]');
  firstAnswer.value = "读外文资料的人每天都痛";
  firstAnswer.dispatchEvent(new window.Event("input", { bubbles: true }));
  await delay();

  await go(dom, "#/projects");
  assert.match(groupRows(document, "进行中").join(" "), /模拟翻译插件/);
  assert.equal(groupRows(document, "未开始").some((row) => row.includes("模拟翻译插件")), false);

  await go(dom, "#/tech-tree");
  if (!document.querySelector("#tree-stage-panel")) {
    document.querySelector('.tt-card[data-stage="idea"]').click();
    await delay();
  }
  document.querySelector("#tree-quick-note").click();
  await delay();
  const noteBox = document.querySelector("#tree-note-text");
  noteBox.value = "关联验证需求的模拟笔记";
  noteBox.dispatchEvent(new window.Event("input", { bubbles: true }));
  document.querySelector('[data-note-type="data"]').click();
  await delay();
  assert.equal(document.querySelector("#tree-note-text").value, "关联验证需求的模拟笔记");
  assert.ok(document.querySelector("#tree-note-node"));
  assert.match(document.querySelector("#tree-note-node").textContent, /不关联节点/);
  assert.equal(document.querySelector("#tree-note-node").value, "idea");
  document.querySelector("#tree-note-save").click();
  await delay();
  const saved = document.querySelector(".tt-note-list").textContent;
  assert.match(saved, /关联验证需求的模拟笔记/);
  assert.match(saved, /数据/);
  assert.match(saved, /起点 · 想法/);
  assert.match(document.body.textContent, /✓ 已记录/);

  document.querySelector("[data-notes-close]").click();
  await delay();
  document.querySelector("[data-seal-open]").click();
  await delay();
  const seal = document.querySelector("#tree-seal-text");
  seal.value = "没有找到愿意付费的人";
  seal.dispatchEvent(new window.Event("input", { bubbles: true }));
  document.querySelector("[data-seal-ask]").click();
  await delay();
  document.querySelector("[data-seal-confirm]").click();
  await delay();

  await go(dom, "#/projects");
  assert.match(groupRows(document, "搁置").join(" "), /模拟翻译插件/);

  await go(dom, "#/tech-tree");
  document.querySelector("#tree-reset").click();
  await delay();
  document.querySelector("#tree-reset-confirm").click();
  await delay();
  await go(dom, "#/projects");
  assert.match(groupRows(document, "未开始").join(" "), /模拟翻译插件/);

  await go(dom, "#/tech-tree");
  document.querySelector("#tree-delete").click();
  await delay();
  document.querySelector("#tree-delete-confirm").click();
  await delay();
  await go(dom, "#/projects");
  assert.equal(document.body.textContent.includes("模拟翻译插件"), false);

  window.close();
});

test("笔记对话框保存未关联或其他阶段的笔记后仍显示这两条", async () => {
  const dom = await ready("#/tech-tree");
  const { document } = dom.window;
  const window = dom.window;
  document.querySelector('input[name="name"]').value = "笔记可见性";
  document.querySelector('input[name="name"]').dispatchEvent(new window.Event("input", { bubbles: true }));
  document.querySelector("#tree-create-form").dispatchEvent(new window.Event("submit", { bubbles: true, cancelable: true }));
  await delay();
  document.querySelector('.tt-card[data-stage="idea"]').click();
  await delay();
  document.querySelector("#tree-quick-note").click();
  await delay();

  const noteBox = document.querySelector("#tree-note-text");
  noteBox.value = "未关联的笔记";
  noteBox.dispatchEvent(new window.Event("input", { bubbles: true }));
  document.querySelector('[data-note-type="insight"]').click();
  await delay();
  assert.equal(document.querySelector("#tree-note-text").value, "未关联的笔记");
  document.querySelector("#tree-note-node").value = "";
  document.querySelector("#tree-note-node").dispatchEvent(new window.Event("change", { bubbles: true }));
  document.querySelector("#tree-note-save").click();
  await delay();
  let list = document.querySelector(".tt-note-list").textContent;
  assert.match(list, /未关联的笔记/);
  assert.match(list, /行业洞察/);
  assert.match(list, /未关联节点/);

  const secondBox = document.querySelector("#tree-note-text");
  secondBox.value = "关联到验证需求的笔记";
  secondBox.dispatchEvent(new window.Event("input", { bubbles: true }));
  document.querySelector('[data-note-type="data"]').click();
  await delay();
  assert.equal(document.querySelector("#tree-note-text").value, "关联到验证需求的笔记");
  document.querySelector("#tree-note-node").value = "validate";
  document.querySelector("#tree-note-node").dispatchEvent(new window.Event("change", { bubbles: true }));
  document.querySelector("#tree-note-save").click();
  await delay();
  list = document.querySelector(".tt-note-list").textContent;
  assert.match(list, /未关联的笔记/);
  assert.match(list, /关联到验证需求的笔记/);
  assert.match(list, /数据/);
  assert.match(list, /验证需求/);
  assert.ok(document.querySelector("#tree-note-node"));
  assert.match(document.querySelector("#tree-quick-note").textContent, /· 2/);
  window.close();
});

test("确认完成行和验证需求分组按参考站排版", async () => {
  const css = read("css/styles.css");
  assert.match(css, /\.tt-groups\.cols-3 \{ grid-template-columns: 1fr 1fr 1fr; \}/);
  assert.match(css, /\.tt-confirm-lock \{ border: 0; background: #f87171;/);
  assert.match(read("js/tech-tree-ui.js"), /tt-complete-confirm/);
  assert.doesNotMatch(read("js/tech-tree-ui.js"), /btn-create" data-complete/);

  const dom = await ready("#/tech-tree");
  const { document } = dom.window;
  const window = dom.window;
  const stages = JSON.parse(read("data/tech-tree.json")).stages;
  const idea = stages.find((s) => s.id === "idea");
  const inputs = (idea.subnodes || []).flatMap((g) => (g.items || []).map((it) => ({ q: it.textZh, a: "已填写" })));
  const now = new Date().toISOString();
  window.localStorage.setItem("xingyu-tech-projects-v1", JSON.stringify([
    { id: "layout-demo", name: "排版示例", goal: "看确认行", createdAt: now, updatedAt: now },
  ]));
  window.localStorage.setItem("xingyu-tech-active-v1", JSON.stringify("layout-demo"));
  window.localStorage.setItem("xingyu-techtree-v1::layout-demo", JSON.stringify({
    completed: { idea: true },
    inputs: { idea: inputs, validate: [] },
    choiceTabs: {},
    failed: {},
    failures: {},
  }));
  await go(dom, "#/");
  await go(dom, "#/tech-tree");
  document.querySelector('.tt-card[data-stage="validate"]').click();
  await delay();
  const groups = document.querySelector(".tt-groups");
  assert.ok(groups.classList.contains("cols-3"));
  assert.match(groups.textContent, /用户访谈/);
  assert.match(groups.textContent, /服务式验证/);
  assert.match(groups.textContent, /合同与收款/);

  const validate = stages.find((s) => s.id === "validate");
  const filled = [];
  (validate.subnodes || []).forEach((g) => {
    if (g.choiceGroup && g.titleZh.includes("路径 B")) return;
    (g.items || []).forEach((it) => filled.push({ q: it.textZh, a: "已填写" }));
  });
  const prog = JSON.parse(window.localStorage.getItem("xingyu-techtree-v1::layout-demo"));
  prog.inputs.validate = filled;
  window.localStorage.setItem("xingyu-techtree-v1::layout-demo", JSON.stringify(prog));
  await go(dom, "#/");
  await go(dom, "#/tech-tree");
  if (!document.querySelector("#tree-stage-panel")) {
    document.querySelector('.tt-card[data-stage="validate"]').click();
    await delay();
  }
  document.querySelector("[data-complete-ask]").click();
  await delay();
  const row = document.querySelector(".tt-actions");
  assert.ok(row.querySelector(".tt-reject"));
  assert.ok(row.querySelector(".tt-complete-confirm"));
  assert.equal(row.querySelector(".tt-confirm"), null);
  assert.ok(row.querySelector(".tt-confirm-lock"));
  assert.ok(row.querySelector(".tt-wait"));
  assert.equal(row.querySelector(".btn-create"), null);
  window.close();
});

test("六个阶段都完成后，项目公开把该项目放进已结束", async () => {
  const stages = JSON.parse(read("data/tech-tree.json")).stages.map((s) => s.id);
  const dom = await ready("#/projects");
  const { document } = dom.window;
  const window = dom.window;
  const now = new Date().toISOString();
  const completed = Object.fromEntries(stages.map((id) => [id, true]));
  window.localStorage.setItem("xingyu-tech-projects-v1", JSON.stringify([
    { id: "all-done", name: "走完示例", goal: "稳定赚钱", createdAt: now, updatedAt: now },
  ]));
  window.localStorage.setItem("xingyu-tech-active-v1", JSON.stringify("all-done"));
  window.localStorage.setItem("xingyu-techtree-v1::all-done", JSON.stringify({
    completed,
    inputs: {},
    choiceTabs: {},
    failed: {},
    failures: {},
  }));
  await go(dom, "#/");
  await go(dom, "#/projects");
  assert.match(groupRows(document, "已结束").join(" "), /走完示例/);
  assert.match(groupRows(document, "已结束").join(" "), /稳定赚钱/);
  window.close();
});

test("已完成阶段的只读空答案使用早期完成提示，而不是上一阶段提示", async () => {
  const dom = await ready("#/tech-tree");
  const { document } = dom.window;
  const window = dom.window;
  const now = new Date().toISOString();
  window.localStorage.setItem("xingyu-tech-projects-v1", JSON.stringify([
    { id: "done-demo", name: "完成示例", goal: "走完想法", createdAt: now, updatedAt: now },
  ]));
  window.localStorage.setItem("xingyu-tech-active-v1", JSON.stringify("done-demo"));
  window.localStorage.setItem("xingyu-techtree-v1::done-demo", JSON.stringify({
    completed: { idea: true },
    inputs: { idea: [] },
    choiceTabs: {},
    failed: {},
    failures: {},
  }));
  await go(dom, "#/");
  await go(dom, "#/tech-tree");
  document.querySelector('.tt-card[data-stage="idea"]').click();
  await delay();
  const placeholders = [...document.querySelectorAll(".tt-panel textarea")].map((el) => el.getAttribute("placeholder"));
  assert.ok(placeholders.length > 0);
  assert.ok(placeholders.every((ph) => ph === "（早期版本完成，未记录内容）"));
  assert.equal(placeholders.some((ph) => String(ph).includes("完成上一阶段后才可填写")), false);
  window.close();
});
