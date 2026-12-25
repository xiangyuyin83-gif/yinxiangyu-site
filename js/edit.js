(() => {
  const OWNER = "xiangyuyin83-gif";
  const REPO = "yinxiangyu-site";
  const BRANCH = "main";
  const TOKEN_SESSION = "xingyu-edit-token-session";
  const TOKEN_LOCAL = "xingyu-edit-token-local";
  const API = "https://api.github.com";

  const SECTION_LABELS = {
    site: "品牌、导航和页脚",
    home: "首页",
    about: "关于与联系",
    consult: "咨询",
    researchMap: "商业研究",
    blog: "文章",
    ledger: "商业项目",
    ledgerResearch: "研究项目",
    firsthand: "一线自述",
    changelog: "更新日志",
    techTree: "创业科技树",
    internetMap: "互联网地图",
    industryTop: "行业顶流",
    crowdfunding: "众筹地图",
  };

  const FIELD_LABELS = {
    nameZh: "中文名",
    nameEn: "英文名",
    subZh: "副标题中文",
    subEn: "副标题英文",
    taglineZh: "介绍中文",
    taglineEn: "介绍英文",
    sloganZh: "口号中文",
    sloganEn: "口号英文",
    labelZh: "名称中文",
    labelEn: "名称英文",
    titleZh: "标题中文",
    titleEn: "标题英文",
    descZh: "说明中文",
    descEn: "说明英文",
    subtitleZh: "副文案中文",
    subtitleEn: "副文案英文",
    bodyZh: "正文中文",
    bodyEn: "正文英文",
    summaryZh: "摘要中文",
    summaryEn: "摘要英文",
    wechat: "微信",
    email: "邮箱",
    path: "链接",
    slug: "文章地址名",
    id: "编号",
    status: "状态",
    date: "日期",
  };

  const SKIP_KEYS = new Set(["color"]);
  const LIST_TEMPLATES = {
    posts: { slug: "", titleZh: "", titleEn: "", summaryZh: "", summaryEn: "", bodyZh: "", bodyEn: "", category: "" },
    ledgerRows: { id: "", seq: "", name: "", pitch: "", status: "未开始", start: "", days: "", updated: "" },
    entries: { id: "", title: "", titleZh: "", titleEn: "", summaryZh: "", summaryEn: "", bodyZh: "", bodyEn: "", platform: "", meta: "", date: "" },
    platforms: { nameZh: "", nameEn: "", count: 0 },
    sections: { titleZh: "", titleEn: "", bodyZh: "", bodyEn: "" },
  };

  const state = {
    token: "",
    data: null,
    originals: {},
    section: "site",
    busy: false,
  };

  const $ = (sel) => document.querySelector(sel);

  function setStatus(el, text, kind) {
    el.textContent = text || "";
    el.classList.toggle("ok", kind === "ok");
    el.classList.toggle("err", kind === "err");
  }

  function readStoredToken() {
    try {
      return sessionStorage.getItem(TOKEN_SESSION) || localStorage.getItem(TOKEN_LOCAL) || "";
    } catch {
      return "";
    }
  }

  function storeToken(token, remember) {
    try {
      sessionStorage.setItem(TOKEN_SESSION, token);
      if (remember) localStorage.setItem(TOKEN_LOCAL, token);
      else localStorage.removeItem(TOKEN_LOCAL);
    } catch {}
  }

  function clearToken() {
    state.token = "";
    try {
      sessionStorage.removeItem(TOKEN_SESSION);
      localStorage.removeItem(TOKEN_LOCAL);
    } catch {}
  }

  async function gh(path, options = {}) {
    const res = await fetch(API + path, {
      ...options,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: "Bearer " + state.token,
        "X-GitHub-Api-Version": "2022-11-28",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {}),
      },
    });
    const text = await res.text();
    let body = null;
    try { body = text ? JSON.parse(text) : null; } catch { body = { message: text }; }
    if (!res.ok) {
      let msg = "GitHub 拒绝了这次请求，不能保存。";
      if (res.status === 401) msg = "令牌无效或已过期，不能进入，也不能保存。";
      else if (res.status === 403) msg = "这个授权没有改仓库的权限，不能保存。";
      else if (res.status === 404) msg = "找不到这个仓库，或当前授权看不到它。";
      const err = new Error(msg);
      err.status = res.status;
      throw err;
    }
    return body;
  }

  function decodeBase64(content) {
    const clean = String(content || "").replace(/\n/g, "");
    const binary = atob(clean);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return new TextDecoder("utf-8").decode(bytes);
  }

  function encodeBase64(text) {
    const bytes = new TextEncoder().encode(text);
    let binary = "";
    bytes.forEach((b) => { binary += String.fromCharCode(b); });
    return btoa(binary);
  }

  async function verifyOwner() {
    const user = await gh("/user");
    if (!user || user.login !== OWNER) {
      throw new Error("这个 GitHub 账号不是站点所有者，不能保存。");
    }
    const repo = await gh(`/repos/${OWNER}/${REPO}`);
    if (!repo.permissions || !repo.permissions.push) {
      throw new Error("这个授权不能改这个仓库，不能保存。");
    }
    return user;
  }

  async function readRepoFile(path) {
    const file = await gh(`/repos/${OWNER}/${REPO}/contents/${path}?ref=${encodeURIComponent(BRANCH)}`);
    if (!file || file.encoding !== "base64") throw new Error("读不到 " + path);
    return decodeBase64(file.content);
  }

  async function loadFromRepo() {
    const originals = {};
    const bundleText = await readRepoFile("js/data-bundle.js");
    originals["js/data-bundle.js"] = bundleText;
    const data = XingyuContent.parseBundle(bundleText);
    for (const [, path] of XingyuContent.FILE_MAP) {
      try {
        originals[path] = await readRepoFile(path);
      } catch {
        originals[path] = "";
      }
    }
    if (!data.about && originals["data/about.json"]) {
      data.about = JSON.parse(originals["data/about.json"]);
    }
    state.originals = originals;
    state.data = data;
  }

  function labelFor(key) {
    const name = String(key);
    if (FIELD_LABELS[name]) return FIELD_LABELS[name];
    if (name.endsWith("Zh")) return name.slice(0, -2) + " 中文";
    if (name.endsWith("En")) return name.slice(0, -2) + " 英文";
    return name;
  }

  function isPlainObject(value) {
    return value && typeof value === "object" && !Array.isArray(value);
  }

  function emptyLike(value, key) {
    if (LIST_TEMPLATES[key]) return XingyuContent.clone(LIST_TEMPLATES[key]);
    if (Array.isArray(value)) return [];
    if (isPlainObject(value)) {
      const next = {};
      Object.keys(value).forEach((k) => { next[k] = emptyLike(value[k], k); });
      return next;
    }
    if (typeof value === "number") return 0;
    if (typeof value === "boolean") return false;
    return "";
  }

  function renderValue(container, parent, key, path) {
    if (SKIP_KEYS.has(key)) return;
    const value = parent[key];
    if (Array.isArray(value)) {
      const group = document.createElement("div");
      group.className = "edit-group";
      group.innerHTML = `<div class="edit-item-head"><h3>${labelFor(key)}</h3><button class="edit-mini" type="button" data-add="${path}">新增一条</button></div>`;
      value.forEach((item, index) => {
        const itemBox = document.createElement("div");
        itemBox.className = "edit-item";
        itemBox.innerHTML = `<div class="edit-item-head"><h4>第 ${index + 1} 条</h4><button class="edit-mini" type="button" data-del="${path}.${index}">删除</button></div>`;
        if (isPlainObject(item)) {
          Object.keys(item).forEach((childKey) => {
            renderValue(itemBox, item, childKey, path + "." + index + "." + childKey);
          });
        } else if (Array.isArray(item)) {
          const wrapParent = { items: item };
          renderValue(itemBox, wrapParent, "items", path + "." + index);
        } else {
          const field = document.createElement("div");
          field.className = "edit-field";
          field.innerHTML = `<label>${labelFor(key)} ${index + 1}</label>`;
          const input = document.createElement(String(item).length > 80 ? "textarea" : "input");
          if (input.tagName === "INPUT") input.type = typeof item === "number" ? "number" : "text";
          input.value = item == null ? "" : String(item);
          input.addEventListener("input", () => {
            parent[key][index] = typeof item === "number" ? Number(input.value) : input.value;
          });
          field.appendChild(input);
          itemBox.appendChild(field);
        }
        group.appendChild(itemBox);
      });
      container.appendChild(group);
      return;
    }
    if (isPlainObject(value)) {
      const group = document.createElement("div");
      group.className = "edit-group";
      group.innerHTML = `<h3>${labelFor(key)}</h3>`;
      Object.keys(value).forEach((childKey) => renderValue(group, value, childKey, path + "." + childKey));
      container.appendChild(group);
      return;
    }
    const field = document.createElement("div");
    field.className = "edit-field";
    const long = typeof value === "string" && (value.length > 60 || /desc|body|tagline|subtitle|note|summary/i.test(key));
    field.innerHTML = `<label>${labelFor(key)}</label>`;
    const input = document.createElement(long ? "textarea" : "input");
    if (input.tagName === "INPUT") input.type = typeof value === "number" ? "number" : "text";
    input.value = value == null ? "" : String(value);
    input.addEventListener("input", () => {
      parent[key] = typeof value === "number" ? Number(input.value) : input.value;
    });
    field.appendChild(input);
    container.appendChild(field);
  }

  function getByPath(path) {
    const parts = path.split(".");
    let cur = state.data;
    for (let i = 0; i < parts.length - 1; i++) cur = cur[parts[i]];
    return { parent: cur, key: parts[parts.length - 1] };
  }

  function renderNav() {
    const nav = $("#section-nav");
    nav.innerHTML = XingyuContent.FILE_MAP.map(([key]) =>
      `<button type="button" data-section="${key}" class="${state.section === key ? "active" : ""}">${SECTION_LABELS[key] || key}</button>`
    ).join("");
  }

  function renderForm() {
    const form = $("#section-form");
    form.innerHTML = "";
    const key = state.section;
    if (!state.data[key]) state.data[key] = {};
    const wrap = document.createElement("div");
    wrap.className = "edit-group";
    wrap.innerHTML = `<h3>${SECTION_LABELS[key] || key}</h3>`;
    Object.keys(state.data[key]).forEach((childKey) => renderValue(wrap, state.data[key], childKey, key + "." + childKey));
    form.appendChild(wrap);
  }

  function localTechProjects() {
    if (!window.XingyuTechTree || typeof window.XingyuTechTree.publicRows !== "function") return [];
    try {
      const tree = (window.__LOCAL_REPLICA_DATA__ && window.__LOCAL_REPLICA_DATA__.techTree) || {};
      return window.XingyuTechTree.publicRows(tree) || [];
    } catch {
      return [];
    }
  }

  function renderProjectDeletes() {
    const box = $("#project-delete-list");
    if (!box || !state.data) return;
    const biz = (state.data.ledger && state.data.ledger.ledgerRows) || [];
    const res = (state.data.ledgerResearch && state.data.ledgerResearch.ledgerRows) || [];
    const local = localTechProjects();
    const rows = [
      ...biz.map((row, index) => ({ kind: "ledger", index, name: row.name || "未命名", pitch: row.pitch || "", status: row.status || "", source: "仓库商业项目" })),
      ...res.map((row, index) => ({ kind: "research", index, name: row.name || "未命名", pitch: row.pitch || "", status: row.status || "", source: "仓库研究项目" })),
      ...local.map((row) => ({ kind: "local", id: row.id, name: row.name || "未命名", pitch: row.pitch || "", status: row.status || "", source: "这台浏览器的科技树项目" })),
    ];
    if (!rows.length) {
      box.innerHTML = `<p class="edit-empty">项目公开页现在没有可删的项目。</p>`;
      return;
    }
    box.innerHTML = rows.map((row) => `
      <div class="edit-project-row">
        <div>
          <strong>${escapeHtml(row.name)}</strong>
          <span>${escapeHtml(row.source)} · ${escapeHtml(row.status || "未标状态")}${row.pitch ? " · " + escapeHtml(row.pitch) : ""}</span>
        </div>
        <button class="edit-mini" type="button" data-project-del="${row.kind}" data-index="${row.index ?? ""}" data-id="${escapeHtml(row.id || "")}">删除</button>
      </div>`).join("");
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderEditor() {
    renderNav();
    renderForm();
    renderProjectDeletes();
  }

  async function saveToRepo() {
    if (!state.token || !state.data) throw new Error("还没通过所有者验证，不能保存。");
    await verifyOwner();
    const files = XingyuContent.filesFromData(state.data, state.originals);
    const changed = Object.keys(files).filter((path) => files[path] !== state.originals[path]);
    if (!changed.length) return { unchanged: true };
    if (!changed.includes("js/data-bundle.js")) changed.push("js/data-bundle.js");
    const ref = await gh(`/repos/${OWNER}/${REPO}/git/ref/heads/${BRANCH}`);
    const headSha = ref.object.sha;
    const headCommit = await gh(`/repos/${OWNER}/${REPO}/git/commits/${headSha}`);
    const treeItems = [];
    for (const path of changed) {
      const blob = await gh(`/repos/${OWNER}/${REPO}/git/blobs`, {
        method: "POST",
        body: JSON.stringify({ content: encodeBase64(files[path]), encoding: "base64" }),
      });
      treeItems.push({ path, mode: "100644", type: "blob", sha: blob.sha });
    }
    const tree = await gh(`/repos/${OWNER}/${REPO}/git/trees`, {
      method: "POST",
      body: JSON.stringify({ base_tree: headCommit.tree.sha, tree: treeItems }),
    });
    const commit = await gh(`/repos/${OWNER}/${REPO}/git/commits`, {
      method: "POST",
      body: JSON.stringify({
        message: "更新站点内容",
        tree: tree.sha,
        parents: [headSha],
      }),
    });
    await gh(`/repos/${OWNER}/${REPO}/git/refs/heads/${BRANCH}`, {
      method: "PATCH",
      body: JSON.stringify({ sha: commit.sha }),
    });
    changed.forEach((path) => { state.originals[path] = files[path]; });
    return { unchanged: false, commit: commit.sha, files: changed };
  }

  function showLogin() {
    $("#login-panel").hidden = false;
    $("#editor-panel").hidden = true;
  }

  function showEditor(login) {
    $("#login-panel").hidden = true;
    $("#editor-panel").hidden = false;
    $("#owner-line").textContent = "已确认站点所有者：" + login;
    renderEditor();
  }

  async function enterWithToken(token, remember) {
    state.token = token.trim();
    if (!state.token) throw new Error("请先粘贴 GitHub 令牌。");
    const user = await verifyOwner();
    storeToken(state.token, remember);
    await loadFromRepo();
    showEditor(user.login);
  }

  function bind() {
    $("#login-btn").addEventListener("click", async () => {
      const status = $("#login-status");
      setStatus(status, "正在向 GitHub 核对身份…");
      try {
        await enterWithToken($("#token-input").value, $("#remember-token").checked);
        setStatus(status, "");
      } catch (err) {
        clearToken();
        showLogin();
        setStatus(status, err.message || "验证失败，不能进入保存。", "err");
      }
    });
    $("#logout-btn").addEventListener("click", () => {
      clearToken();
      $("#token-input").value = "";
      showLogin();
      setStatus($("#login-status"), "已退出。令牌已从这台浏览器清除。", "ok");
    });
    $("#reload-btn").addEventListener("click", async () => {
      const status = $("#save-status");
      setStatus(status, "正在重新读取仓库…");
      try {
        await verifyOwner();
        await loadFromRepo();
        renderEditor();
        setStatus(status, "已重新读取仓库里的当前内容。", "ok");
      } catch (err) {
        setStatus(status, err.message || "读取失败。", "err");
      }
    });
    $("#save-btn").addEventListener("click", async () => {
      if (state.busy) return;
      const status = $("#save-status");
      state.busy = true;
      $("#save-btn").disabled = true;
      setStatus(status, "正在保存到仓库…");
      try {
        const result = await saveToRepo();
        if (result.unchanged) setStatus(status, "内容没有变化，不用保存。", "ok");
        else setStatus(status, "已保存到仓库。GitHub Pages 更新后，公开页面会显示新内容。", "ok");
      } catch (err) {
        setStatus(status, (err.message || "保存失败。") + " 未授权的人不能把修改写进仓库。", "err");
      } finally {
        state.busy = false;
        $("#save-btn").disabled = false;
      }
    });
    $("#section-nav").addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-section]");
      if (!btn) return;
      state.section = btn.getAttribute("data-section");
      renderEditor();
    });
    $("#project-delete-panel")?.addEventListener("click", (ev) => {
      const btn = ev.target.closest("[data-project-del]");
      if (!btn || !state.data) return;
      const kind = btn.getAttribute("data-project-del");
      const status = $("#project-delete-status");
      if (kind === "local") {
        const id = btn.getAttribute("data-id");
        const name = btn.closest(".edit-project-row")?.querySelector("strong")?.textContent || "这个项目";
        if (!window.confirm("删除「" + name + "」？这只会从这台浏览器去掉，其他访客本来就看不到只存在这台浏览器里的项目。")) return;
        window.XingyuTechTree?.deleteLocalProject(id);
        renderProjectDeletes();
        setStatus(status, "已从这台浏览器删除。其他访客本来就看不到只存在这台浏览器里的项目。", "ok");
        return;
      }
      const index = Number(btn.getAttribute("data-index"));
      const list = kind === "research" ? state.data.ledgerResearch.ledgerRows : state.data.ledger.ledgerRows;
      const row = list[index];
      if (!row) return;
      if (!window.confirm("从仓库台账删除「" + (row.name || "未命名") + "」？删除后还要点「保存到仓库」，公开页才会更新。")) return;
      list.splice(index, 1);
      renderEditor();
      setStatus(status, "已从编辑中的台账去掉。请点「保存到仓库」，公开页才会更新。", "ok");
    });
    $("#section-form").addEventListener("click", (ev) => {
      const add = ev.target.closest("[data-add]");
      const del = ev.target.closest("[data-del]");
      if (add) {
        const path = add.getAttribute("data-add");
        const { parent, key } = getByPath(path);
        const list = parent[key];
        const sample = list[0];
        list.push(sample != null ? emptyLike(sample, key) : emptyLike([], key));
        renderForm();
      }
      if (del) {
        const path = del.getAttribute("data-del");
        const parts = path.split(".");
        const index = Number(parts.pop());
        const { parent, key } = getByPath(parts.join("."));
        parent[key].splice(index, 1);
        renderForm();
      }
    });
  }

  document.addEventListener("DOMContentLoaded", async () => {
    bind();
    showLogin();
    const stored = readStoredToken();
    if (!stored) return;
    $("#token-input").value = stored;
    $("#remember-token").checked = !!localStorage.getItem(TOKEN_LOCAL);
    try {
      await enterWithToken(stored, $("#remember-token").checked);
    } catch {
      clearToken();
      showLogin();
    }
  });
})();
