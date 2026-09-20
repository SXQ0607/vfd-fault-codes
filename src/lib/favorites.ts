import { BRANDS, type FaultEntry } from "@/data/brands";
import { exportCsv, faultDisplayName } from "./export";
import type { Lang } from "@/components/faults/shared";

/** 故障类型分类规则：按名称关键词归入统计类目 */
export interface FaultCategoryStat {
  category: string;
  count: number;
  icon: string;
}

const CATEGORIES: ReadonlyArray<{ key: string; icon: string; keywords: string[] }> = [
  { key: "过流", icon: "zap", keywords: ["过流", "短路"] },
  { key: "过压/欠压", icon: "volt", keywords: ["过压", "欠压", "停电", "电压"] },
  { key: "过热", icon: "thermo", keywords: ["过温", "过热", "超温", "过温"] },
  { key: "过载/堵转", icon: "weight", keywords: ["过载", "堵转", "失速", "转矩"] },
  { key: "缺相/接地", icon: "unplug", keywords: ["缺相", "接地", "断线"] },
  { key: "编码器/反馈", icon: "encode", keywords: ["编码器", "反馈", "位置", "速度偏差", "跟随", "过速"] },
  { key: "通信", icon: "signal", keywords: ["通信", "网络", "CAN", "USB"] },
  { key: "制动", icon: "brake", keywords: ["制动", "抱闸"] },
  { key: "硬件/存储", icon: "cpu", keywords: ["CPU", "EEPROM", "存储", "内存", "控制板", "控制卡", "风扇", "电源", "参数"] },
  { key: "其他", icon: "other", keywords: [] },
];

export function categorizeFaults(faults: FaultEntry[]): FaultCategoryStat[] {
  const stats = CATEGORIES.map((c) => ({ ...c, count: 0 }));
  for (const f of faults) {
    let matched = false;
    for (let i = 0; i < CATEGORIES.length - 1; i++) {
      if (CATEGORIES[i].keywords.some((kw) => f.name.includes(kw))) {
        stats[i].count++;
        matched = true;
        break;
      }
    }
    if (!matched) stats[stats.length - 1].count++;
  }
  return stats
    .map(({ key, count, icon }) => ({ category: key, count, icon }))
    .sort((a, b) => b.count - a.count);
}

/** 导出收藏报告（CSV） */
export function exportFavoritesCsv(
  favorites: FaultEntry[],
  lang: Lang,
  groupName = "收藏",
): void {
  const stamp = new Date().toISOString().slice(0, 10);
  exportCsv(favorites, lang, `vfd-favorites-${groupName}-${stamp}.csv`);
}

/** 导出收藏报告（可打印 PDF 视图） */
export function exportFavoritesPdf(
  favorites: FaultEntry[],
  lang: Lang,
  groupName = "收藏",
): void {
  const safeGroup = groupName.replace(/[\\/:*?"<>|]/g, "_");
  const rows = favorites
    .map((f, i) => {
      const brand = BRANDS.find((b) => b.id === f.brandId);
      const series = brand?.series.find((s) => s.id === f.seriesId)?.name ?? "";
      return `
      <div class="card">
        <div class="card-head">
          <span class="code">${f.code}</span>
          <span class="name">${faultDisplayName(f, lang)}</span>
          <span class="badge badge-${f.severity}">${f.severity}</span>
        </div>
        <p class="meta">${brand?.name ?? ""} ${series} · 系统反应：${f.reaction}</p>
        ${f.causes.length ? `<p class="sec"><b>可能原因：</b>${f.causes.join("；")}</p>` : ""}
        ${f.checks.length ? `<p class="sec"><b>排查步骤：</b>${f.checks.join("；")}</p>` : ""}
        ${f.params.length ? `<p class="sec"><b>相关参数：</b>${f.params.join("；")}</p>` : ""}
      </div>`;
    })
    .join("");

  const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<title>变频器故障码收藏报告</title>
<style>
  body { font-family: "Noto Sans SC", sans-serif; color: #1a2233; margin: 32px; }
  h1 { font-size: 22px; border-bottom: 2px solid #2563eb; padding-bottom: 8px; }
  .sub { color: #64748b; font-size: 12px; margin-bottom: 20px; }
  .card { border: 1px solid #dbe3f0; border-radius: 10px; padding: 12px 16px; margin-bottom: 12px; page-break-inside: avoid; }
  .card-head { display: flex; align-items: baseline; gap: 10px; }
  .code { font-family: ui-monospace, monospace; font-weight: 700; color: #2563eb; }
  .name { font-weight: 700; }
  .badge { font-size: 11px; padding: 1px 8px; border-radius: 999px; border: 1px solid; margin-left: auto; }
  .badge-严重 { color: #b45309; border-color: #f59e0b; }
  .badge-致命 { color: #b91c1c; border-color: #ef4444; }
  .badge-警告 { color: #92400e; border-color: #d97706; }
  .badge-提示 { color: #475569; border-color: #94a3b8; }
  .meta { font-size: 12px; color: #64748b; margin: 4px 0 6px; }
  .sec { font-size: 13px; margin: 3px 0; line-height: 1.6; }
  @media print { .no-print { display: none; } }
</style>
</head>
<body>
  <h1>变频器故障码收藏报告 · ${safeGroup}</h1>
  <p class="sub">生成时间：${new Date().toLocaleString("zh-CN")} · 共 ${favorites.length} 条</p>
  ${rows}
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`;

  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const w = window.open(url, "_blank");
  if (!w) URL.revokeObjectURL(url);
}