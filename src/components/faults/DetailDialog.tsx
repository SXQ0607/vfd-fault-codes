import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  ChevronRight,
  Settings2,
  ShieldAlert,
  Star,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { BRANDS, type FaultEntry } from "@/data/brands";
import { faultDisplayName, SEVERITY_EN, translateName } from "@/lib/export";
import { SEVERITY_ORDER, SEVERITY_STYLE, type FaultEntryUI, type Lang } from "./shared";

export function DetailDialog({
  fault,
  lang,
  onClose,
  onToggleFavorite,
}: {
  fault: FaultEntryUI | null;
  lang: Lang;
  onClose: () => void;
  onToggleFavorite: (f: FaultEntryUI) => void;
}) {
  if (!fault) return null;
  const st = SEVERITY_STYLE[fault.severity];
  const brand = BRANDS.find((b) => b.id === fault.brandId);
  const seriesName = brand?.series.find((s) => s.id === fault.seriesId)?.name;
  const isFav = fault.__fav;

  return (
    <Dialog open={!!fault} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-[11px] tracking-wider text-muted-foreground">
                {brand?.name} · {seriesName}
              </p>
              <DialogTitle className="mt-1 flex flex-wrap items-center gap-2 text-left">
                <span className="font-mono text-primary">{fault.code}</span>
                <span className="text-lg">
                  {faultDisplayName(fault, lang)}
                  <span className="font-mono text-[12px] font-normal text-muted-foreground">
                    {lang === "zh"
                      ? translateName(fault.name)
                      : fault.name}
                  </span>
                </span>
              </DialogTitle>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-2">
              <span
                className={`rounded-lg border px-2 py-1 font-mono text-xs ${
                  st ? st.badge : ""
                }`}
              >
                {lang === "zh"
                  ? fault.severity
                  : SEVERITY_EN[fault.severity]}
              </span>
              <button
                type="button"
                onClick={() => onToggleFavorite(fault)}
                className={`grid h-9 w-9 place-items-center rounded-lg border transition-colors ${
                  isFav
                    ? "border-chart-5/50 bg-chart-5/15 text-chart-5"
                    : "border-border bg-muted/40 text-muted-foreground"
                }`}
                aria-label={isFav ? "取消收藏" : "收藏此故障码"}
              >
                <Star
                  className="h-4 w-4"
                  fill={isFav ? "currentColor" : "none"}
                />
              </button>
            </div>
          </div>
        </DialogHeader>

        <ScrollArea className="max-h-[55vh]">
          <div className="space-y-4 pr-1">
            <InfoBlock icon={ShieldAlert} title={lang === "zh" ? "系统反应" : "Reaction"} lines={[fault.reaction]} />
            <ListBlock
              icon={AlertTriangle}
              title={lang === "zh" ? "可能原因" : "Causes"}
              items={fault.causes}
              tone="destructive"
            />
            <ListBlock
              icon={Activity}
              title={lang === "zh" ? "排查步骤" : "Checks"}
              items={fault.checks}
              tone="primary"
            />
            <ListBlock
              icon={Settings2}
              title={lang === "zh" ? "相关参数" : "Parameters"}
              items={
                fault.params.length
                  ? fault.params
                  : [lang === "zh" ? "暂无相关参数，请参考设备手册" : "See manual"]
              }
              tone="neutral"
              mono
            />
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

function InfoBlock({
  icon: Icon,
  title,
  lines,
}: {
  icon: typeof ShieldAlert;
  title: string;
  lines: string[];
}) {
  return (
    <div className="rounded-xl border border-border bg-muted/30 p-3.5">
      <p className="flex items-center gap-1.5 font-mono text-[11px] tracking-wider text-muted-foreground">
        <Icon className="h-3.5 w-3.5 text-primary" />
        {title}
      </p>
      {lines.map((l, i) => (
        <p key={i} className="mt-1.5 text-[14px] font-medium text-foreground">
          {l}
        </p>
      ))}
    </div>
  );
}

function ListBlock({
  icon: Icon,
  title,
  items,
  tone,
  mono,
}: {
  icon: typeof AlertTriangle;
  title: string;
  items: string[];
  tone: "destructive" | "primary" | "neutral";
  mono?: boolean;
}) {
  const marker =
    tone === "destructive"
      ? "bg-destructive"
      : tone === "primary"
        ? "bg-primary"
        : "bg-muted-foreground";
  return (
    <div>
      <p className="flex items-center gap-1.5 font-mono text-[11px] tracking-wider text-muted-foreground">
        <Icon className="h-3.5 w-3.5 text-primary" />
        {title}
      </p>
      <ul className="mt-2 space-y-2">
        {items.map((item, i) => (
          <li key={i} className="flex items-start gap-2.5">
            <span
              className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${marker}`}
            />
            <span
              className={`text-[14px] leading-relaxed ${
                mono ? "font-mono text-[13px] text-primary" : "text-foreground"
              }`}
            >
              {item}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export { SEVERITY_ORDER };