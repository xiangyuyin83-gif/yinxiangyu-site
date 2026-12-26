(() => {
  const LS_PROJECTS = "xingyu-tech-projects-v1";
  const LS_ACTIVE = "xingyu-tech-active-v1";
  const LS_TREE_PREFIX = "xingyu-techtree-v1::";
  const LS_NOTES_PREFIX = "xingyu-tech-notes-v1::";
  const LS_LEGACY = "local-replica-tech-tree-v1";

  const ICONS = {
    bulb: "M9 3a6 6 0 00-3 11.2V16a2 2 0 002 2h8a2 2 0 002-2v-1.8A6 6 0 009 3zM9 18v2M15 18v2M12 7v2",
    search: "M11 18a7 7 0 100-14 7 7 0 000 14zM21 21l-4.3-4.3",
    rocket: "M12 3c3.5 2.2 5.5 6 5.5 10.2 0 2.2-.6 4-1.6 5.3L14 21h-4l-1.9-2.5C7.1 17.2 6.5 15.4 6.5 13.2 6.5 9 8.5 5.2 12 3z",
    megaphone: "M3 11v2a2 2 0 002 2h2l5 4V5L7 9H5a2 2 0 00-2 2zM14 8a4 4 0 010 8",
    wrench: "M14.7 6.3a4.5 4.5 0 00-5.7 5.4L4 16.7a2 2 0 002.8 2.8l5-5a4.5 4.5 0 005.4-5.7l-3 3-2.5-.5-.5-2.5 3-3z",
    trophy: "M8 21h8M12 17v4M7 4h10v3a5 5 0 01-10 0V4zM7 6H4a2 2 0 002 2h1M17 6h3a2 2 0 01-2 2h-1",
  };

  function uid() {
    return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  function readJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const val = JSON.parse(raw);
      return val == null ? fallback : val;
    } catch {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }

  function emptyProgress() {
    return { completed: {}, inputs: {}, choiceTabs: {}, failed: {}, failures: {} };
  }

  function migrateLegacy() {
    const projects = readJSON(LS_PROJECTS, []);
    if (Array.isArray(projects) && projects.length) return;
    const legacy = readJSON(LS_LEGACY, null);
    if (!legacy || !legacy.projectName) return;
    const id = uid();
    const now = new Date().toISOString();
    writeJSON(LS_PROJECTS, [{ id, name: legacy.projectName, goal: legacy.projectGoal || "", createdAt: now, updatedAt: now }]);
    writeJSON(LS_ACTIVE, id);
    const prog = emptyProgress();
    if (legacy.stages && typeof legacy.stages === "object") {
      Object.keys(legacy.stages).forEach((k) => { if (legacy.stages[k]) prog.completed[k] = true; });
    }
    writeJSON(LS_TREE_PREFIX + id, prog);
    try { localStorage.removeItem(LS_LEGACY); } catch {}
  }

  function loadProjects() {
    migrateLegacy();
    const list = readJSON(LS_PROJECTS, []);
    return Array.isArray(list) ? list : [];
  }

  function saveProjects(list) {
    writeJSON(LS_PROJECTS, list);
  }

  function activeId(projects) {
    const id = readJSON(LS_ACTIVE, null);
    if (typeof id === "string" && projects.some((p) => p.id === id)) return id;
    return projects[0] ? projects[0].id : null;
  }

  function setActive(id) {
    writeJSON(LS_ACTIVE, id);
  }

  function loadProgress(id) {
    if (!id) return emptyProgress();
    const raw = readJSON(LS_TREE_PREFIX + id, null);
    if (!raw || typeof raw !== "object") return emptyProgress();
    return {
      completed: raw.completed && typeof raw.completed === "object" ? raw.completed : {},
      inputs: raw.inputs && typeof raw.inputs === "object" ? raw.inputs : {},
      choiceTabs: raw.choiceTabs && typeof raw.choiceTabs === "object" ? raw.choiceTabs : {},
      failed: raw.failed && typeof raw.failed === "object" ? raw.failed : {},
      failures: raw.failures && typeof raw.failures === "object" ? raw.failures : {},
    };
  }

  function saveProgress(id, prog) {
    if (!id) return;
    writeJSON(LS_TREE_PREFIX + id, prog);
    touchProject(id);
  }

  function touchProject(id) {
    if (!id) return;
    const projects = loadProjects();
    const hit = projects.find((p) => p.id === id);
    if (!hit) return;
    hit.updatedAt = new Date().toISOString();
    saveProjects(projects);
  }

  function hasProgress(prog) {
    if (!prog) return false;
    if (prog.completed && Object.keys(prog.completed).some((k) => prog.completed[k])) return true;
    if (prog.failed && Object.keys(prog.failed).some((k) => prog.failed[k])) return true;
    const inputs = prog.inputs && typeof prog.inputs === "object" ? prog.inputs : {};
    return Object.keys(inputs).some((stageId) =>
      Array.isArray(inputs[stageId]) && inputs[stageId].some((row) => row && String(row.a || "").trim())
    );
  }

  function projectStatus(prog, stages) {
    const list = Array.isArray(stages) ? stages : [];
    if (list.some((s) => prog.failed && prog.failed[s.id])) return "搁置";
    if (list.length && list.every((s) => prog.completed && prog.completed[s.id])) return "已结束";
    return hasProgress(prog) ? "进行中" : "未开始";
  }

  function formatDay(iso) {
    const d = iso ? new Date(iso) : new Date();
    if (Number.isNaN(d.getTime())) return "";
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function deleteLocalProject(id) {
    const raw = String(id || "").replace(/^tech-/, "");
    if (!raw) return false;
    const projects = loadProjects().filter((p) => p.id !== raw);
    saveProjects(projects);
    try {
      localStorage.removeItem(LS_TREE_PREFIX + raw);
      localStorage.removeItem(LS_NOTES_PREFIX + raw);
    } catch {}
    const active = readJSON(LS_ACTIVE, null);
    if (active === raw) setActive(projects[0] ? projects[0].id : null);
    return true;
  }

  function publicRows(techTree) {
    const stages = (techTree && techTree.stages) || [];
    return loadProjects().map((project) => {
      const prog = loadProgress(project.id);
      return {
        id: "tech-" + project.id,
        seq: "—",
        name: project.name || "",
        pitch: project.goal || "",
        status: projectStatus(prog, stages),
        start: formatDay(project.createdAt),
        days: "",
        updated: formatDay(project.updatedAt || project.createdAt),
        fromTechTree: true,
      };
    });
  }

  function loadNotes(id) {
    if (!id) return [];
    const list = readJSON(LS_NOTES_PREFIX + id, []);
    return Array.isArray(list) ? list : [];
  }

  function saveNotes(id, notes) {
    if (!id) return;
    writeJSON(LS_NOTES_PREFIX + id, notes);
  }

  function uiText(ui, key, lang, vars) {
    const raw = lang === "en" ? (ui[key + "En"] || ui[key + "Zh"] || "") : (ui[key + "Zh"] || "");
    return String(raw).replace(/\{(\w+)\}/g, (_, k) => (vars && vars[k] != null ? String(vars[k]) : ""));
  }

  function stageField(stage, key, lang) {
    return lang === "en" ? (stage[key + "En"] || stage[key + "Zh"] || "") : (stage[key + "Zh"] || "");
  }

  function itemText(item, lang) {
    return lang === "en" ? (item.textEn || item.textZh || "") : (item.textZh || "");
  }

  function nodeTitle(node, lang) {
    return lang === "en" ? (node.titleEn || node.titleZh || "") : (node.titleZh || "");
  }

  function inputValue(prog, stageId, q) {
    const list = Array.isArray(prog.inputs[stageId]) ? prog.inputs[stageId] : [];
    const hit = list.find((row) => row && row.q === q);
    return hit && hit.a ? String(hit.a) : "";
  }

  function isFilled(prog, stageId, q) {
    return inputValue(prog, stageId, q).trim() !== "";
  }

  function stageUnlocked(stage, prog) {
    const req = stage.prerequisites || [];
    return req.every((id) => prog.completed[id]);
  }

  function stageCounts(stage, prog, lang) {
    const groups = stage.subnodes || [];
    const choice = {};
    const plain = [];
    groups.forEach((g) => {
      if (g.choiceGroup) {
        choice[g.choiceGroup] = choice[g.choiceGroup] || [];
        choice[g.choiceGroup].push(g);
      } else plain.push(g);
    });
    const plainItems = plain.flatMap((g) => g.items || []);
    const donePlain = plainItems.filter((it) => isFilled(prog, stage.id, itemText(it, "zh"))).length;
    const choiceKeys = Object.keys(choice);
    const doneChoice = choiceKeys.filter((key) =>
      choice[key].some((g) => (g.items || []).every((it) => isFilled(prog, stage.id, itemText(it, "zh"))))
    ).length;
    const total = plainItems.length + choiceKeys.length;
    const done = donePlain + doneChoice;
    return { done, total, all: total > 0 && done === total, choice, plain };
  }

  function iconSvg(name, color) {
    const d = ICONS[name] || ICONS.bulb;
    return `<svg class="tt-icon" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"></path></svg>`;
  }

  function colorOf(stage, locked) {
    if (locked) return "#475569";
    return ({ gold: "#fbbf24", blue: "#38bdf8", emerald: "#34d399", purple: "#e879f9", orange: "#fb923c", red: "#f87171" }[stage.color] || "#fbbf24");
  }

  function ensureUiState(state) {
    if (!state.treeUi) {
      state.treeUi = {
        openStage: null,
        previewStage: null,
        showNew: false,
        deleteId: null,
        resetAsk: false,
        completeAsk: null,
        sealOpen: null,
        sealAsk: null,
        sealText: "",
        notesOpen: false,
        noteType: "idea",
        noteText: "",
        noteNodeId: null,
        noteSaved: false,
      };
    }
    return state.treeUi;
  }

  function renderCreate(ui, lang, esc) {
    return `
      <div class="tech-create max-w-form">
        <div class="tech-create-card">
          <p class="tech-create-rocket" aria-hidden="true">🚀</p>
          <h2 class="tech-create-title">${esc(uiText(ui, "createFirstTitle", lang))}</h2>
          <p class="tech-create-desc">${esc(uiText(ui, "createFirstDesc", lang))}</p>
          <form id="tree-create-form" class="tech-create-form" autocomplete="off">
            <div class="tech-field">
              <label>${esc(uiText(ui, "projectNameLabel", lang))}</label>
              <input name="name" type="text" required maxlength="80" placeholder="${esc(uiText(ui, "projectNamePlaceholder", lang))}" />
            </div>
            <div class="tech-field">
              <label>${esc(uiText(ui, "projectGoalLabel", lang))}</label>
              <input name="goal" type="text" maxlength="160" placeholder="${esc(uiText(ui, "projectGoalPlaceholder", lang))}" />
            </div>
            <button class="btn-create" type="submit" disabled>${esc(uiText(ui, "createAndStart", lang))}</button>
          </form>
        </div>
      </div>`;
  }

  function renderSnake(stages, prog, ui, lang, treeUi, esc) {
    const rows = [];
    for (let i = 0; i < stages.length; i += 3) rows.push(stages.slice(i, i + 3));
    return `<div class="tt-snake">${rows.map((row, rowIndex) => {
      const reverse = rowIndex % 2 === 1;
      const shown = reverse ? row.slice().reverse() : row;
      const cards = shown.map((stage, idx) => {
        const unlocked = stageUnlocked(stage, prog);
        const done = !!prog.completed[stage.id];
        const sealed = !!prog.failed[stage.id];
        const open = treeUi.openStage === stage.id;
        const n = stages.findIndex((s) => s.id === stage.id) + 1;
        let hint = uiText(ui, "cardExpand", lang);
        if (sealed) hint = uiText(ui, "cardSealed", lang);
        else if (!unlocked) hint = uiText(ui, "cardPreview", lang);
        else if (open) hint = uiText(ui, "cardCollapse", lang);
        else if (done) hint = uiText(ui, "cardViewRecord", lang);
        const arrow = idx > 0
          ? `<div class="tt-arrow ${reverse ? "is-left" : "is-right"}" aria-hidden="true">${reverse ? "←" : "→"}</div>`
          : "";
        return `${arrow}<button type="button" class="tt-card ${unlocked ? "is-openable" : "is-locked"} ${done ? "is-done" : ""} ${sealed ? "is-sealed" : ""} ${open ? "is-current" : ""}" data-stage="${esc(stage.id)}">
          <span class="tt-num">${n}</span>
          ${done ? '<span class="tt-mark done">✓</span>' : ""}
          ${sealed ? '<span class="tt-mark sealed">✕</span>' : ""}
          ${!unlocked && !done && !sealed ? `<span class="tt-lock"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"></rect><path d="M8 11V7a4 4 0 018 0v4"></path></svg><span>${esc(uiText(ui, "needPrevStage", lang))}</span><small>${esc(uiText(ui, "clickForUnlock", lang))}</small></span>` : ""}
          ${iconSvg(stage.icon, sealed ? "#f87171" : colorOf(stage, !unlocked))}
          <span class="tt-tag">${esc(stage.tag || "")}</span>
          <span class="tt-title">${esc(stageField(stage, "title", lang))}</span>
          <span class="tt-hint">${esc(hint)}</span>
        </button>`;
      }).join("");
      const down = rowIndex < rows.length - 1
        ? `<div class="tt-down ${reverse ? "is-left" : "is-right"}" aria-hidden="true">↓</div>`
        : "";
      return `<div class="tt-row">${cards}</div>${down}`;
    }).join("")}</div>`;
  }

  function renderPreview(stage, stages, ui, lang, esc) {
    const items = (stage.subnodes || []).reduce((n, g) => n + (g.items || []).length, 0);
    const names = (stage.prerequisites || []).map((id) => {
      const hit = stages.find((s) => s.id === id);
      return hit ? "「" + stageField(hit, "title", lang) + "」" : id;
    }).join("、");
    return `<div class="tt-preview">
      <p class="tt-preview-lock" aria-hidden="true">🔒</p>
      <p class="tt-tag">${esc(stage.tag || "")}</p>
      <h2>${esc(stageField(stage, "title", lang))}</h2>
      <p>${esc(uiText(ui, "unlockCondition", lang))}${esc(uiText(ui, "unlockDone", lang, { list: names || "—" }))}</p>
      <p class="muted">${esc(uiText(ui, "unlockPreview", lang, { groups: (stage.subnodes || []).length, items }))}</p>
    </div>`;
  }

  function answerPlaceholder(stage, prog, ui, lang, val) {
    const unlocked = stageUnlocked(stage, prog);
    const done = !!prog.completed[stage.id];
    const sealed = !!prog.failed[stage.id];
    if (done || sealed) {
      if (String(val || "").trim()) return "";
      return done ? uiText(ui, "earlyDone", lang) : "";
    }
    if (!unlocked) return uiText(ui, "lockedPlaceholder", lang);
    if (stage.id === "idea") return uiText(ui, "placeholderIdea", lang);
    if (stage.id === "validate") return uiText(ui, "placeholderValidate", lang);
    return uiText(ui, "placeholderDefault", lang);
  }

  function renderGroup(stage, group, prog, ui, lang, locked, esc, choiceMeta) {
    const items = group.items || [];
    const allDone = items.every((it) => isFilled(prog, stage.id, itemText(it, "zh")));
    const pathBtns = choiceMeta
      ? `<span class="tt-paths">${choiceMeta.subs.map((g, i) =>
          `<button type="button" class="tt-path ${choiceMeta.activeIdx === i ? "active" : ""}" data-choice="${esc(group.choiceGroup)}" data-idx="${i}">${esc(uiText(ui, "pathLabel", lang, { letter: String.fromCharCode(65 + i) }))}</button>`
        ).join("")}</span>`
      : "";
    return `<div class="tt-group ${choiceMeta ? "is-choice" : ""}">
      <h3>
        <span>${esc(nodeTitle(group, lang))}</span>
        ${choiceMeta && allDone ? `<span class="tt-done-pill">${esc(uiText(ui, "done", lang))}</span>` : ""}
        ${pathBtns}
      </h3>
      ${choiceMeta ? `<p class="tt-choice-note">${esc(uiText(ui, "choiceRequired", lang))}</p>` : ""}
      <ul>
        ${items.map((it) => {
          const q = itemText(it, "zh");
          const label = itemText(it, lang);
          const val = inputValue(prog, stage.id, q);
          const filled = val.trim() !== "";
          const ph = answerPlaceholder(stage, prog, ui, lang, val);
          return `<li>
            <div class="tt-q"><span class="${filled ? "ok" : ""}">${filled ? "✓" : "▪"}</span><span>${esc(label)}</span></div>
            <textarea data-stage="${esc(stage.id)}" data-q="${esc(q)}" rows="2" ${locked ? "disabled" : ""} placeholder="${esc(ph)}">${esc(val)}</textarea>
          </li>`;
        }).join("")}
      </ul>
    </div>`;
  }

  function renderStagePanel(stage, stages, prog, ui, lang, treeUi, esc) {
    const unlocked = stageUnlocked(stage, prog);
    const done = !!prog.completed[stage.id];
    const sealed = !!prog.failed[stage.id];
    const locked = done || sealed || !unlocked;
    const counts = stageCounts(stage, prog, lang);
    const hint = stage.id === "idea" ? uiText(ui, "hintIdea", lang) : stage.id === "validate" ? uiText(ui, "hintValidate", lang) : uiText(ui, "hintDefault", lang);
    let badge = uiText(ui, "badgeLocked", lang);
    if (sealed) badge = uiText(ui, "badgeSealed", lang);
    else if (done) badge = uiText(ui, "badgeDone", lang);
    else if (unlocked) badge = uiText(ui, "badgeInProgress", lang, { done: counts.done, total: counts.total });
    let stateLine = uiText(ui, "stateNotUnlocked", lang);
    if (sealed) stateLine = uiText(ui, "stateSealed", lang);
    else if (done) stateLine = uiText(ui, "stateLocked", lang);
    else if (unlocked && counts.all) stateLine = uiText(ui, "stateAllFilled", lang);
    else if (unlocked) stateLine = uiText(ui, "stateRemaining", lang, { count: counts.total - counts.done });

    const choiceHtml = Object.keys(counts.choice).map((key) => {
      const subs = counts.choice[key];
      const idx = Math.min(Number(prog.choiceTabs[key] || 0), subs.length - 1);
      return renderGroup(stage, subs[idx], prog, ui, lang, locked, esc, { subs, activeIdx: idx });
    }).join("");
    const plainHtml = counts.plain.map((g) => renderGroup(stage, g, prog, ui, lang, locked, esc, null)).join("");
    const failures = Array.isArray(prog.failures[stage.id]) ? prog.failures[stage.id] : [];

    let actions = "";
    if (sealed) {
      actions = `<div class="tt-banner sealed">${esc(uiText(ui, "sealedBanner", lang))}</div>`;
    } else if (done) {
      actions = `<div class="tt-banner locked">${esc(uiText(ui, "lockedBanner", lang))}</div>`;
    } else if (!unlocked) {
      actions = `<button type="button" class="tt-complete" disabled>${esc(uiText(ui, "lockedPlaceholder", lang))}</button>`;
    } else {
      actions = `
        <div class="tt-actions">
          <button type="button" class="tt-reject" data-seal-open="${esc(stage.id)}">${esc(uiText(ui, "rejectDirection", lang))}</button>
          ${treeUi.completeAsk === stage.id
            ? `<div class="tt-complete-confirm">
                <p>${esc(uiText(ui, "confirmComplete", lang))}</p>
                <div class="tt-complete-confirm-btns">
                  <button type="button" class="tt-confirm-lock" data-complete="${esc(stage.id)}">${esc(uiText(ui, "confirmCompleteBtn", lang))}</button>
                  <button type="button" class="tt-wait" data-complete-cancel>${esc(uiText(ui, "wait", lang))}</button>
                </div>
              </div>`
            : `<button type="button" class="tt-complete ${counts.all ? "ready" : ""}" data-complete-ask="${esc(stage.id)}" ${counts.all ? "" : "disabled"}>${esc(counts.all ? uiText(ui, "completeStage", lang) : uiText(ui, "needMore", lang, { count: counts.total - counts.done }))}</button>`}
        </div>
        ${treeUi.sealOpen === stage.id ? `
          <div class="tt-seal">
            ${treeUi.sealAsk === stage.id
              ? `<p>${esc(uiText(ui, "confirmSeal", lang))}</p>
                 <button type="button" class="tt-reject" data-seal-confirm="${esc(stage.id)}">${esc(uiText(ui, "confirmSealBtn", lang))}</button>
                 <button type="button" class="btn-ghost" data-seal-cancel>${esc(uiText(ui, "wait", lang))}</button>`
              : `<p>${esc(uiText(ui, "sealPrompt", lang))}</p>
                 <textarea id="tree-seal-text" rows="2" placeholder="${esc(uiText(ui, "failHint", lang))}">${esc(treeUi.sealText || "")}</textarea>
                 <button type="button" class="tt-reject" data-seal-ask="${esc(stage.id)}" ${treeUi.sealText.trim() ? "" : "disabled"}>${esc(uiText(ui, "writeReasonAndSeal", lang))}</button>
                 <button type="button" class="btn-ghost" data-seal-close>${esc(uiText(ui, "collapse", lang))}</button>`}
          </div>` : ""}`;
    }

    return `<section class="tt-panel" id="tree-stage-panel">
      <div class="tt-panel-head">
        <span class="tt-tag">${esc(stage.tag || "")}</span>
        <h2>${esc(stageField(stage, "title", lang))}</h2>
        <span class="tt-badge">${esc(badge)}</span>
      </div>
      <div class="tt-guide">
        <p class="tt-kicker">${esc(uiText(ui, "sectionGuide", lang))}</p>
        <p>${esc(stageField(stage, "desc", lang))}</p>
        ${stageField(stage, "unlockNote", lang) ? `<p class="muted">${esc(stageField(stage, "unlockNote", lang))}</p>` : ""}
        <p><span class="muted">${esc(uiText(ui, "milestonePrefix", lang))}</span> ${esc(stageField(stage, "milestone", lang))}</p>
        ${stageField(stage, "principle", lang) ? `<p class="muted">${esc(stageField(stage, "principle", lang))}</p>` : ""}
        <p class="muted">${esc(hint)}</p>
      </div>
      <div class="tt-progress-head">
        <span>${esc(Object.keys(counts.choice).length ? uiText(ui, "sectionFillChoice", lang) : uiText(ui, "sectionFill", lang))}</span>
        <strong id="tree-progress-num">${counts.done} / ${counts.total}</strong>
      </div>
      <div class="tt-bar"><i id="tree-progress-bar" style="width:${counts.total ? Math.round(counts.done / counts.total * 100) : 0}%"></i></div>
      <p class="muted" id="tree-progress-state">${esc(stateLine)}</p>
      <div class="tt-groups ${counts.plain.length === 4 ? "cols-2" : "cols-3"}">${choiceHtml}${plainHtml}</div>
      ${actions}
      ${sealed && failures.length ? `<div class="tt-fail-archive"><p>${esc(uiText(ui, "failReasonArchive", lang))}</p><ul>${failures.map((f) => `<li>${esc(f.text)}</li>`).join("")}</ul></div>` : ""}
    </section>`;
  }

  function noteStageTitle(stages, nodeId, ui, lang) {
    if (!nodeId) return uiText(ui, "noteUnlinked", lang);
    const hit = stages.find((s) => s.id === nodeId);
    return hit ? stageField(hit, "title", lang) : uiText(ui, "noteUnlinked", lang);
  }

  function formatNoteDate(iso, lang) {
    const d = iso ? new Date(iso) : null;
    if (!d || Number.isNaN(d.getTime())) return "";
    return d.toLocaleDateString(lang === "en" ? "en-US" : "zh-CN");
  }

  function renderNotes(projectId, stages, ui, lang, treeUi, esc) {
    if (!treeUi.notesOpen || !treeUi.openStage) return "";
    const notes = loadNotes(projectId);
    const types = ui.noteTypes || [];
    const stage = stages.find((s) => s.id === treeUi.openStage);
    const selectedNode = treeUi.noteNodeId == null ? treeUi.openStage : treeUi.noteNodeId;
    const draft = treeUi.noteText || "";
    return `<div class="tt-notes-mask" data-notes-close></div>
      <div class="tt-notes" role="dialog" aria-label="${esc(uiText(ui, "stageNotes", lang))}">
        <div class="tt-notes-head">
          <h3>${esc(uiText(ui, "stageNotes", lang))} · ${esc(stage ? stageField(stage, "title", lang) : "")}</h3>
          <button type="button" data-notes-close aria-label="${esc(uiText(ui, "close", lang))}">✕</button>
        </div>
        <textarea id="tree-note-text" rows="3" placeholder="${esc(uiText(ui, "notePlaceholder", lang))}">${esc(draft)}</textarea>
        <div class="tt-note-types">
          ${types.map((tp) => `<button type="button" class="tt-note-type ${treeUi.noteType === tp.id ? "active" : ""}" data-note-type="${esc(tp.id)}">${esc(lang === "en" ? tp.en : tp.zh)}</button>`).join("")}
          <select id="tree-note-node" aria-label="${esc(uiText(ui, "noteNoNode", lang))}">
            <option value="">${esc(uiText(ui, "noteNoNode", lang))}</option>
            ${stages.map((s) => `<option value="${esc(s.id)}" ${selectedNode === s.id ? "selected" : ""}>${esc(stageField(s, "title", lang))}</option>`).join("")}
          </select>
          ${treeUi.noteSaved ? `<span class="tt-note-saved">${esc(uiText(ui, "noteSaved", lang))}</span>` : ""}
        </div>
        <button type="button" class="btn-gold" id="tree-note-save" ${draft.trim() ? "" : "disabled"}>${esc(uiText(ui, "noteSave", lang))}</button>
        <div class="tt-note-list">
          ${notes.length ? notes.map((n) => {
            const tp = types.find((x) => x.id === n.type) || types[3] || { zh: "", en: "" };
            const date = formatNoteDate(n.createdAt, lang);
            return `<article>
              <p>${esc(n.content)}</p>
              <small class="tt-note-meta"><span>${esc(lang === "en" ? tp.en : tp.zh)}</span>${n.nodeId ? ` · ${esc(noteStageTitle(stages, n.nodeId, ui, lang))}` : ` · ${esc(uiText(ui, "noteUnlinked", lang))}`}${date ? ` · ${esc(date)}` : ""}</small>
              <button type="button" data-note-del="${esc(String(n.id))}">${esc(uiText(ui, "noteDel", lang))}</button>
            </article>`;
          }).join("") : `<p class="muted">${esc(uiText(ui, "noteEmpty", lang))}</p>`}
        </div>
      </div>`;
  }

  function render(ctx) {
    const d = ctx.DATA.techTree || {};
    const ui = d.ui || {};
    const lang = ctx.state.lang;
    const esc = ctx.esc;
    const treeUi = ensureUiState(ctx.state);
    const intro = d.intro || {};
    const hero = `
      <div class="page-hero center page-narrow-tech">
        <div class="page-kicker">${esc(intro.kicker || "")}</div>
        <h1 class="page-title">${esc(ctx.t(intro.titleZh, intro.titleEn))}</h1>
        <p class="tech-vision">${esc(ctx.t(intro.visionZh || "", intro.visionEn || ""))}</p>
        <p class="page-sub">${esc(ctx.t(intro.subtitleZh, intro.subtitleEn))}</p>
      </div>`;
    const projects = loadProjects();
    if (!projects.length) return hero + renderCreate(ui, lang, esc);

    const id = activeId(projects);
    const project = projects.find((p) => p.id === id) || projects[0];
    const prog = loadProgress(project.id);
    const stages = d.stages || [];
    const allDone = stages.length && stages.every((s) => prog.completed[s.id]);
    const preview = treeUi.previewStage ? stages.find((s) => s.id === treeUi.previewStage) : null;
    const open = treeUi.openStage ? stages.find((s) => s.id === treeUi.openStage) : null;
    const notes = loadNotes(project.id);

    return `
      ${hero}
      <div class="tt-toolbar">
        <div class="tt-toolbar-left">
          <span class="muted">${esc(uiText(ui, "currentProject", lang))}</span>
          <select id="tree-project-select">${projects.map((p) => `<option value="${esc(p.id)}" ${p.id === project.id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select>
          ${project.goal ? `<span class="muted">🎯 ${esc(project.goal)}</span>` : ""}
        </div>
        <div class="tt-toolbar-right">
          <button type="button" class="btn-ghost" id="tree-new-toggle">${esc(treeUi.showNew ? uiText(ui, "collapse", lang) : uiText(ui, "newProject", lang))}</button>
          <button type="button" class="btn-ghost tt-delete" id="tree-delete">${esc(uiText(ui, "deleteProject", lang))}</button>
        </div>
      </div>
      ${treeUi.showNew ? `
        <form id="tree-create-form" class="tech-create-form tt-new-form" autocomplete="off">
          <div class="tech-field"><label>${esc(uiText(ui, "newProjectNameLabel", lang))}</label><input name="name" type="text" required maxlength="80" placeholder="${esc(uiText(ui, "projectNamePlaceholder", lang))}" /></div>
          <div class="tech-field"><label>${esc(uiText(ui, "newProjectGoalLabel", lang))}</label><input name="goal" type="text" maxlength="160" placeholder="${esc(uiText(ui, "projectGoalPlaceholder", lang))}" /></div>
          <button class="btn-create" type="submit" disabled>${esc(uiText(ui, "createProject", lang))}</button>
        </form>` : ""}
      ${treeUi.deleteId ? `
        <div class="tt-confirm">
          <p>${esc(uiText(ui, "deleteConfirm", lang, { name: (projects.find((p) => p.id === treeUi.deleteId) || {}).name || "" }))}</p>
          <button type="button" class="tt-reject" id="tree-delete-confirm">${esc(uiText(ui, "confirmDelete", lang))}</button>
          <button type="button" class="btn-ghost" id="tree-delete-cancel">${esc(uiText(ui, "cancel", lang))}</button>
        </div>` : ""}
      ${allDone ? `<div class="tt-all-done">${esc(uiText(ui, "allDone", lang))}</div>` : ""}
      ${renderSnake(stages, prog, ui, lang, treeUi, esc)}
      ${preview && !stageUnlocked(preview, prog) ? renderPreview(preview, stages, ui, lang, esc) : ""}
      ${open && stageUnlocked(open, prog) ? renderStagePanel(open, stages, prog, ui, lang, treeUi, esc) : ""}
      <div class="tt-reset">
        <p class="muted">${esc(uiText(ui, "progressNote", lang))}</p>
        ${treeUi.resetAsk
          ? `<div class="tt-confirm"><p>${esc(uiText(ui, "resetWarning", lang))}</p><button type="button" class="tt-reject" id="tree-reset-confirm">${esc(uiText(ui, "confirmReset", lang))}</button><button type="button" class="btn-ghost" id="tree-reset-cancel">${esc(uiText(ui, "cancel", lang))}</button></div>`
          : `<button type="button" class="tt-reset-btn" id="tree-reset">${esc(uiText(ui, "resetProgress", lang))}</button>`}
      </div>
      ${open ? `<button type="button" class="tt-quick-note" id="tree-quick-note">${esc(uiText(ui, "quickNote", lang))}${notes.length ? " · " + notes.length : ""}</button>` : ""}
      ${renderNotes(project.id, stages, ui, lang, treeUi, esc)}
    `;
  }

  function currentProject() {
    const projects = loadProjects();
    const id = activeId(projects);
    return { projects, id, project: projects.find((p) => p.id === id) || null };
  }

  function bind(ctx) {
    const treeUi = ensureUiState(ctx.state);
    const rerender = () => ctx.route();
    const form = document.querySelector("#tree-create-form");
    const nameInput = form && form.querySelector('input[name="name"]');
    const createBtn = form && form.querySelector(".btn-create");
    const syncCreateBtn = () => { if (createBtn && nameInput) createBtn.disabled = !nameInput.value.trim(); };
    nameInput && nameInput.addEventListener("input", syncCreateBtn);
    syncCreateBtn();
    form && form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const fd = new FormData(form);
      const name = String(fd.get("name") || "").trim();
      const goal = String(fd.get("goal") || "").trim();
      if (!name) return;
      const projects = loadProjects();
      const now = new Date().toISOString();
      const project = { id: uid(), name, goal, createdAt: now, updatedAt: now };
      projects.push(project);
      saveProjects(projects);
      setActive(project.id);
      writeJSON(LS_TREE_PREFIX + project.id, emptyProgress());
      treeUi.showNew = false;
      treeUi.openStage = null;
      treeUi.previewStage = null;
      rerender();
    });

    document.querySelector("#tree-project-select")?.addEventListener("change", (ev) => {
      setActive(ev.target.value);
      treeUi.openStage = null;
      treeUi.previewStage = null;
      treeUi.notesOpen = false;
      rerender();
    });
    document.querySelector("#tree-new-toggle")?.addEventListener("click", () => {
      treeUi.showNew = !treeUi.showNew;
      rerender();
    });
    document.querySelector("#tree-delete")?.addEventListener("click", () => {
      const cur = currentProject();
      treeUi.deleteId = cur.id;
      rerender();
    });
    document.querySelector("#tree-delete-cancel")?.addEventListener("click", () => {
      treeUi.deleteId = null;
      rerender();
    });
    document.querySelector("#tree-delete-confirm")?.addEventListener("click", () => {
      const id = treeUi.deleteId;
      let projects = loadProjects().filter((p) => p.id !== id);
      saveProjects(projects);
      try { localStorage.removeItem(LS_TREE_PREFIX + id); localStorage.removeItem(LS_NOTES_PREFIX + id); } catch {}
      setActive(projects[0] ? projects[0].id : null);
      treeUi.deleteId = null;
      treeUi.openStage = null;
      rerender();
    });

    document.querySelectorAll(".tt-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-stage");
        const cur = currentProject();
        const prog = loadProgress(cur.id);
        const stage = (ctx.DATA.techTree.stages || []).find((s) => s.id === id);
        if (!stage) return;
        if (!stageUnlocked(stage, prog)) {
          treeUi.previewStage = treeUi.previewStage === id ? null : id;
          treeUi.openStage = null;
        } else {
          treeUi.openStage = treeUi.openStage === id ? null : id;
          treeUi.previewStage = null;
        }
        treeUi.notesOpen = false;
        rerender();
      });
    });

    document.querySelectorAll(".tt-path").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cur = currentProject();
        const prog = loadProgress(cur.id);
        prog.choiceTabs[btn.getAttribute("data-choice")] = Number(btn.getAttribute("data-idx") || 0);
        saveProgress(cur.id, prog);
        rerender();
      });
    });

    document.querySelectorAll(".tt-panel textarea[data-q]").forEach((area) => {
      area.addEventListener("input", () => {
        const cur = currentProject();
        const prog = loadProgress(cur.id);
        const stageId = area.getAttribute("data-stage");
        const q = area.getAttribute("data-q");
        const list = (Array.isArray(prog.inputs[stageId]) ? prog.inputs[stageId] : []).filter((row) => row && row.q !== q);
        if (area.value.trim()) list.push({ q, a: area.value });
        prog.inputs[stageId] = list;
        saveProgress(cur.id, prog);
        const stage = (ctx.DATA.techTree.stages || []).find((s) => s.id === stageId);
        if (!stage) return;
        const counts = stageCounts(stage, prog, ctx.state.lang);
        const num = document.querySelector("#tree-progress-num");
        const bar = document.querySelector("#tree-progress-bar");
        const stateLine = document.querySelector("#tree-progress-state");
        const ui = ctx.DATA.techTree.ui || {};
        if (num) num.textContent = counts.done + " / " + counts.total;
        if (bar) bar.style.width = (counts.total ? Math.round(counts.done / counts.total * 100) : 0) + "%";
        if (stateLine) {
          stateLine.textContent = counts.all
            ? uiText(ui, "stateAllFilled", ctx.state.lang)
            : uiText(ui, "stateRemaining", ctx.state.lang, { count: counts.total - counts.done });
        }
        const completeBtn = document.querySelector("[data-complete-ask]");
        if (completeBtn) {
          completeBtn.disabled = !counts.all;
          completeBtn.classList.toggle("ready", counts.all);
          completeBtn.textContent = counts.all
            ? uiText(ui, "completeStage", ctx.state.lang)
            : uiText(ui, "needMore", ctx.state.lang, { count: counts.total - counts.done });
        }
        const badge = document.querySelector(".tt-badge");
        if (badge) badge.textContent = uiText(ui, "badgeInProgress", ctx.state.lang, { done: counts.done, total: counts.total });
        const mark = area.parentElement && area.parentElement.querySelector(".tt-q span");
        if (mark) {
          const filled = area.value.trim() !== "";
          mark.textContent = filled ? "✓" : "▪";
          mark.classList.toggle("ok", filled);
        }
      });
    });

    document.querySelector("[data-complete-ask]")?.addEventListener("click", (ev) => {
      treeUi.completeAsk = ev.currentTarget.getAttribute("data-complete-ask");
      rerender();
    });
    document.querySelector("[data-complete-cancel]")?.addEventListener("click", () => {
      treeUi.completeAsk = null;
      rerender();
    });
    document.querySelector("[data-complete]")?.addEventListener("click", (ev) => {
      const stageId = ev.currentTarget.getAttribute("data-complete");
      const cur = currentProject();
      const prog = loadProgress(cur.id);
      prog.completed[stageId] = true;
      saveProgress(cur.id, prog);
      const stages = ctx.DATA.techTree.stages || [];
      const idx = stages.findIndex((s) => s.id === stageId);
      treeUi.completeAsk = null;
      treeUi.openStage = stages[idx + 1] ? stages[idx + 1].id : null;
      rerender();
    });

    document.querySelector("[data-seal-open]")?.addEventListener("click", (ev) => {
      treeUi.sealOpen = ev.currentTarget.getAttribute("data-seal-open");
      treeUi.sealAsk = null;
      rerender();
    });
    document.querySelector("#tree-seal-text")?.addEventListener("input", (ev) => {
      treeUi.sealText = ev.target.value;
      const btn = document.querySelector("[data-seal-ask]");
      if (btn) btn.disabled = !treeUi.sealText.trim();
    });
    document.querySelector("[data-seal-ask]")?.addEventListener("click", (ev) => {
      if (!treeUi.sealText.trim()) return;
      treeUi.sealAsk = ev.currentTarget.getAttribute("data-seal-ask");
      rerender();
    });
    document.querySelector("[data-seal-cancel]")?.addEventListener("click", () => {
      treeUi.sealAsk = null;
      rerender();
    });
    document.querySelector("[data-seal-close]")?.addEventListener("click", () => {
      treeUi.sealOpen = null;
      treeUi.sealAsk = null;
      rerender();
    });
    document.querySelector("[data-seal-confirm]")?.addEventListener("click", (ev) => {
      const stageId = ev.currentTarget.getAttribute("data-seal-confirm");
      const cur = currentProject();
      const prog = loadProgress(cur.id);
      const text = treeUi.sealText.trim();
      if (!text) return;
      prog.failed[stageId] = true;
      const list = Array.isArray(prog.failures[stageId]) ? prog.failures[stageId] : [];
      list.push({ id: uid(), text, createdAt: new Date().toISOString() });
      prog.failures[stageId] = list;
      saveProgress(cur.id, prog);
      treeUi.sealOpen = null;
      treeUi.sealAsk = null;
      treeUi.sealText = "";
      rerender();
    });

    document.querySelector("#tree-reset")?.addEventListener("click", () => {
      treeUi.resetAsk = true;
      rerender();
    });
    document.querySelector("#tree-reset-cancel")?.addEventListener("click", () => {
      treeUi.resetAsk = false;
      rerender();
    });
    document.querySelector("#tree-reset-confirm")?.addEventListener("click", () => {
      const cur = currentProject();
      saveProgress(cur.id, emptyProgress());
      treeUi.resetAsk = false;
      treeUi.openStage = null;
      treeUi.previewStage = null;
      rerender();
    });

    const captureNoteDraft = () => {
      const area = document.querySelector("#tree-note-text");
      if (area) treeUi.noteText = area.value;
      const node = document.querySelector("#tree-note-node");
      if (node) treeUi.noteNodeId = node.value || "";
    };
    document.querySelector("#tree-quick-note")?.addEventListener("click", () => {
      treeUi.notesOpen = true;
      treeUi.noteNodeId = treeUi.openStage;
      treeUi.noteSaved = false;
      rerender();
    });
    document.querySelectorAll("[data-notes-close]").forEach((el) => {
      el.addEventListener("click", () => {
        treeUi.notesOpen = false;
        treeUi.noteText = "";
        treeUi.noteSaved = false;
        rerender();
      });
    });
    document.querySelector("#tree-note-text")?.addEventListener("input", (ev) => {
      treeUi.noteText = ev.target.value;
      const saveBtn = document.querySelector("#tree-note-save");
      if (saveBtn) saveBtn.disabled = !treeUi.noteText.trim();
    });
    document.querySelectorAll("[data-note-type]").forEach((btn) => {
      btn.addEventListener("click", () => {
        captureNoteDraft();
        treeUi.noteType = btn.getAttribute("data-note-type");
        rerender();
      });
    });
    document.querySelector("#tree-note-node")?.addEventListener("change", (ev) => {
      captureNoteDraft();
      treeUi.noteNodeId = ev.target.value || "";
    });
    document.querySelector("#tree-note-save")?.addEventListener("click", () => {
      captureNoteDraft();
      const text = String(treeUi.noteText || "").trim();
      if (!text) return;
      const cur = currentProject();
      const notes = loadNotes(cur.id);
      const nodeId = treeUi.noteNodeId === "" ? null : (treeUi.noteNodeId || treeUi.openStage);
      notes.unshift({ id: Date.now(), content: text, type: treeUi.noteType || "idea", nodeId, createdAt: new Date().toISOString() });
      saveNotes(cur.id, notes);
      treeUi.noteText = "";
      treeUi.noteSaved = true;
      rerender();
      window.setTimeout(() => {
        if (!treeUi.noteSaved) return;
        treeUi.noteSaved = false;
        document.querySelector(".tt-note-saved")?.remove();
      }, 1800);
    });
    document.querySelectorAll("[data-note-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const cur = currentProject();
        const id = Number(btn.getAttribute("data-note-del"));
        saveNotes(cur.id, loadNotes(cur.id).filter((n) => n.id !== id));
        rerender();
      });
    });
  }

  window.XingyuTechTree = { render, bind, publicRows, deleteLocalProject };
})();
