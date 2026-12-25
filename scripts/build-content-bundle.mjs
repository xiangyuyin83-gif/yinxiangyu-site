import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sandbox = { window: {}, globalThis: {} };
sandbox.globalThis = sandbox;
vm.runInNewContext(readFileSync(join(root, "js/content-files.js"), "utf8"), sandbox);
const { FILE_MAP, serializeBundle } = sandbox.window.XingyuContent || sandbox.XingyuContent;

const data = {};
for (const [key, path] of FILE_MAP) {
  data[key] = JSON.parse(readFileSync(join(root, path), "utf8"));
}

writeFileSync(join(root, "js/data-bundle.js"), serializeBundle(data));
console.log("wrote js/data-bundle.js from", FILE_MAP.length, "content files");
console.log("data keys", Object.keys(data).join(", "));
