import type { FaultEntry } from "@/data/brands";
import { BRANDS } from "@/data/brands";
import { translateName } from "@/data/i18n";

export { translateName };
import type { Severity } from "@/data/types";

export const SEVERITY_EN: Record<Severity, string> = {
  提示: "Info",
  警告: "Warning",
  严重: "Severe",
  致命: "Fatal",
};

function brandName(brandId: string): string {
  return BRANDS.find((b) => b.id === brandId)?.name ?? brandId;
}

function seriesName(brandId: string, seriesId: string): string {
  const brand = BRANDS.find((b) => b.id === brandId);
  return brand?.series.find((s) => s.id === seriesId)?.name ?? seriesId;
}

export function faultDisplayName(f: FaultEntry, lang: "zh" | "en"): string {
  return lang === "zh" ? f.name : translateName(f.name);
}

/** 简易模糊评分：子串 > 顺序字符匹配 > 无匹配 */
export function fuzzyScore(query: string, text: string): number {
  const q = query.toLowerCase();
  const t = text.toLowerCase();
  if (!q) return 0;
  if (t.includes(q)) return 100 - t.indexOf(q);
  let ti = 0;
  let hits = 0;
  for (const ch of q) {
    const idx = t.indexOf(ch, ti);
    if (idx === -1) return 0;
    hits++;
    ti = idx + 1;
  }
  return hits;
}

export function buildShareUrl(
  brandId: string,
  seriesId: string,
  query: string,
): string {
  const url = new URL(window.location.href);
  url.hash = "";
  const params = new URLSearchParams();
  if (brandId !== "all") params.set("brand", brandId);
  if (seriesId !== "all") params.set("series", seriesId);
  if (query.trim()) params.set("q", query.trim());
  const qs = params.toString();
  const base = `${window.location.pathname}${window.location.search}`;
  return qs ? `${base}#${qs}` : base;
}

function csvCell(v: string): string {
  const s = v.replace(/"/g, '""');
  return `"${s}"`;
}

export function exportCsv(
  faults: FaultEntry[],
  lang: "zh" | "en",
  filename: string,
): void {
  const header = [
    "Brand",
    "Series",
    "Code",
    "Name",
    "Severity",
    "Reaction",
    "Causes",
    "Checks",
    "Params",
  ];
  const rows = faults.map((f) =>
    [
      brandName(f.brandId),
      seriesName(f.brandId, f.seriesId),
      f.code,
      faultDisplayName(f, lang),
      lang === "zh" ? f.severity : SEVERITY_EN[f.severity],
      f.reaction,
      f.causes.join(" | "),
      f.checks.join(" | "),
      f.params.join(" | "),
    ]
      .map(csvCell)
      .join(","),
  );
  const csv = "\uFEFF" + [header.map(csvCell).join(","), ...rows].join("\r\n");
  downloadBlob(csv, filename, "text/csv;charset=utf-8");
}

export function exportJson(
  faults: FaultEntry[],
  lang: "zh" | "en",
  filename: string,
): void {
  const data = faults.map((f) => ({
    brand: brandName(f.brandId),
    series: seriesName(f.brandId, f.seriesId),
    code: f.code,
    name: faultDisplayName(f, lang),
    severity: lang === "zh" ? f.severity : SEVERITY_EN[f.severity],
    reaction: f.reaction,
    causes: f.causes,
    checks: f.checks,
    params: f.params,
  }));
  downloadBlob(
    JSON.stringify(data, null, 2),
    filename,
    "application/json;charset=utf-8",
  );
}

function downloadBlob(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

export function readShareParams(): { brand: string; series: string; q: string } {
  const hash = window.location.hash.replace(/^#/, "");
  const params = new URLSearchParams(hash);
  return {
    brand: params.get("brand") ?? "all",
    series: params.get("series") ?? "all",
    q: params.get("q") ?? "",
  };
}