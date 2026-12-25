(function (root) {
  const FILE_MAP = [
    ["site", "data/site.json"],
    ["home", "data/home.json"],
    ["ledger", "data/ledger.json"],
    ["ledgerResearch", "data/ledger-research.json"],
    ["researchMap", "data/researchMap.json"],
    ["blog", "data/blog-index.json"],
    ["changelog", "data/changelog.json"],
    ["internetMap", "data/internetMap.json"],
    ["industryTop", "data/industryTop.json"],
    ["crowdfunding", "data/crowdfunding.json"],
    ["techTree", "data/tech-tree.json"],
    ["firsthand", "data/firsthand.json"],
    ["consult", "data/consult.json"],
    ["about", "data/about.json"],
  ];

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function parseBundle(text) {
    const raw = String(text || "");
    const start = raw.indexOf("{");
    const end = raw.lastIndexOf("}");
    if (start < 0 || end < start) throw new Error("打包内容格式不对");
    return JSON.parse(raw.slice(start, end + 1));
  }

  function serializeJson(obj) {
    return JSON.stringify(obj, null, 2) + "\n";
  }

  function serializeBundle(data) {
    return "window.__LOCAL_REPLICA_DATA__ = " + JSON.stringify(data, null, 2) + ";\n";
  }

  function sameJson(a, b) {
    try {
      return JSON.stringify(typeof a === "string" ? JSON.parse(a) : a) === JSON.stringify(typeof b === "string" ? JSON.parse(b) : b);
    } catch {
      return false;
    }
  }

  function filesFromData(data, originals) {
    const files = {};
    const src = originals || {};
    for (const [key, path] of FILE_MAP) {
      const nextObj = data[key] == null ? {} : data[key];
      if (src[path] && sameJson(src[path], nextObj)) files[path] = src[path].endsWith("\n") ? src[path] : src[path] + "\n";
      else files[path] = serializeJson(nextObj);
    }
    const bundle = serializeBundle(data);
    if (src["js/data-bundle.js"] && sameJson(parseBundle(src["js/data-bundle.js"]), data)) {
      files["js/data-bundle.js"] = src["js/data-bundle.js"];
    } else {
      files["js/data-bundle.js"] = bundle;
    }
    return files;
  }

  root.XingyuContent = {
    FILE_MAP,
    clone,
    parseBundle,
    serializeJson,
    serializeBundle,
    filesFromData,
    sameJson,
  };
})(typeof globalThis !== "undefined" ? globalThis : window);
