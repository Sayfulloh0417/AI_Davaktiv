import fs from "fs";
import path from "path";
import os from "os";

const load = async (file, name) => {
  const tmp = path.join(os.tmpdir(), `${name}-${Date.now()}.mjs`);
  fs.writeFileSync(tmp, fs.readFileSync(file, "utf8"));
  return import(tmp);
};
const { dict: base } = await load("src/i18n/dict.js", "dict");
const { extra } = await load("src/i18n/dict_ui.js", "dict_ui");
const { more } = await load("src/i18n/dict_more.js", "dict_more");
const { more2 } = await load("src/i18n/dict_more2.js", "dict_more2");

const langs = ["uz", "ru", "en"];
const d = Object.fromEntries(langs.map((l) => [l, { ...base[l], ...(extra[l] || {}), ...(more[l] || {}), ...(more2[l] || {}) }]));
let bad = 0;

const all = new Set(langs.flatMap((l) => Object.keys(d[l])));
for (const k of all) for (const l of langs) if (!(k in d[l])) { console.log(`X ${l}: "${k}" yo'q`); bad++; }

const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? walk(path.join(dir, e.name)) : /\.(js|jsx)$/.test(e.name) ? [path.join(dir, e.name)] : []);
const used = new Set();
for (const f of walk("src")) {
  if (f.includes("src/i18n")) continue;
  const s = fs.readFileSync(f, "utf8");
  for (const m of s.matchAll(/\bt\(\s*["'`]([\w.]+)["'`]/g)) used.add(m[1]);
}
for (const k of used) for (const l of langs) if (!(k in d[l])) { console.log(`X kodda bor, ${l} da yo'q: "${k}"`); bad++; }

for (const s of ["present", "late", "absent", "unknown", "on_time", "early_leave", "in", "out"])
  for (const l of langs) if (!(`st.${s}` in d[l])) { console.log(`X ${l}: "st.${s}" yo'q`); bad++; }

console.log(bad ? `\n${bad} ta muammo topildi` : "OK: 3 tilda ham kalitlar to'liq va bir xil");
