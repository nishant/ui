// src/components/file-kind.ts
var EXT_KIND = {};
var EXT_LANG = {};
function add(kind, list, lang) {
  for (const ext of list.split(" ")) {
    EXT_KIND[ext] = kind;
    if (lang) EXT_LANG[ext] = lang(ext);
  }
}
add("markdown", "md markdown mdx", () => "markdown");
add("image", "png jpg jpeg gif webp avif bmp ico svg heic heif");
add("pdf", "pdf");
add("data", "json jsonc json5 jsonl ndjson geojson", () => "json");
add("data", "yaml yml", () => "yaml");
add("data", "csv tsv toml ini env");
add("code", "ts tsx js jsx mjs cjs mts cts", (e) => e);
add("code", "py pyi", () => "python");
add("code", "sh bash zsh", () => "bash");
add("code", "ps1 psm1", () => "powershell");
add("code", "css scss less", (e) => e);
add("code", "html htm xml svgz xhtml vue plist", () => "html");
add("code", "sql", () => "sql");
add("code", "go", () => "go");
add("code", "rs", () => "rust");
add("code", "diff patch", () => "diff");
add("code", "java kt kts c h cpp hpp cc cs rb php swift lua r dart scala gradle dockerfile makefile");
add("text", "txt text log out rst adoc");
function extOf(name) {
  const base = String(name ?? "").split(/[\\/]/).pop() ?? "";
  const dot = base.lastIndexOf(".");
  if (dot <= 0) return base.toLowerCase();
  return base.slice(dot + 1).toLowerCase();
}
function fileKindOf(name, mime) {
  const m = String(mime ?? "").toLowerCase().split(";")[0].trim();
  if (m.startsWith("image/")) return "image";
  if (m === "application/pdf") return "pdf";
  if (m === "text/markdown" || m === "text/x-markdown") return "markdown";
  if (m === "application/json" || m.endsWith("+json") || m === "text/csv") return "data";
  const byExt = EXT_KIND[extOf(name)];
  if (byExt) return byExt;
  if (m.startsWith("text/")) return "text";
  return "other";
}
function fileLangOf(name) {
  return EXT_LANG[extOf(name)] ?? "";
}
function fileExtLabel(name) {
  const base = String(name ?? "").split(/[\\/]/).pop() ?? "";
  const dot = base.lastIndexOf(".");
  if (dot <= 0 || base.length - dot - 1 > 5) return "";
  return base.slice(dot + 1).toUpperCase();
}
export {
  fileExtLabel,
  fileKindOf,
  fileLangOf
};
