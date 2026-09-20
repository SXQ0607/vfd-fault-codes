import type { FaultEntry } from "@/data/brands";
import type { Severity } from "@/data/types";

export type Lang = "zh" | "en";

export interface FaultEntryUI extends FaultEntry {
  /** 运行时附加：是否已收藏 */
  __fav: boolean;
  /** 运行时附加：最近查看时间戳 */
  __viewedAt?: number;
}

export const SEVERITY_STYLE: Record<
  Severity,
  { badge: string; dot: string }
> = {
  提示: {
    badge: "bg-chart-3/15 border-chart-3/40 text-chart-3",
    dot: "bg-chart-3",
  },
  警告: {
    badge: "bg-chart-5/15 border-chart-5/40 text-chart-5",
    dot: "bg-chart-5",
  },
  严重: {
    badge: "bg-chart-1/15 border-chart-1/40 text-chart-1",
    dot: "bg-chart-1",
  },
  致命: {
    badge: "bg-destructive/15 border-destructive/40 text-destructive",
    dot: "bg-destructive",
  },
};

export const SEVERITY_ORDER: Severity[] = ["致命", "严重", "警告", "提示"];
