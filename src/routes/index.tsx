import { createFileRoute } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import {
  BarChart3,
  Clock,
  Database,
  FileJson,
  FileSpreadsheet,
  FileText,
  Gauge,
  Link2,
  Plus,
  Search,
  SearchX,
  Star,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { CommunitySection } from "@/components/faults/CommunitySection";
import { ContributeSection } from "@/components/faults/ContributeSection";
import { DetailDialog } from "@/components/faults/DetailDialog";
import {
  SEVERITY_ORDER,
  SEVERITY_STYLE,
  type FaultEntryUI,
  type Lang,
} from "@/components/faults/shared";
import { BRANDS, type FaultEntry } from "@/data/brands";
import { FAULTS, TOTAL_FAULTS } from "@/data/faults";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import {
  categorizeFaults,
  exportFavoritesCsv,
  exportFavoritesPdf,
} from "@/lib/favorites";
import {
  buildShareUrl,
  copyToClipboard,
  exportCsv,
  exportJson,
  faultDisplayName,
  fuzzyScore,
  readShareParams,
} from "@/lib/export";

export const Route = createFileRoute("/")({
  component: Index,
});

const ALL = "all";
const FAV_KEY = "vfd-fav-groups";
const FILTER_SESSION_KEY = "vfd-filter-session";

interface FavGroup {
  id: string;
  name: string;
  items: string[]; // `${brandId}${code}` keys
}
const HIST_KEY = "vfd-history";
const LANG_KEY = "vfd-lang";

interface HistoryRecord {
  brandId: string;
  seriesId: string;
  code: string;
  viewedAt: number;
}

function Index() {
  const [lang, setLang] = useLocalStorage<Lang>(LANG_KEY, "zh");
  const [favGroups, setFavGroups] = useLocalStorage<FavGroup[]>(FAV_KEY, [
    { id: "default", name: "默认分组", items: [] },
  ]);
  const [activeGroupId, setActiveGroupId] = useLocalStorage<string>(
    "vfd-active-group",
    "default",
  );
  const [history, setHistory] = useLocalStorage<HistoryRecord[]>(HIST_KEY, []);

  const [brandId, setBrandId] = useState<string>(ALL);
  const [seriesId, setSeriesId] = useState<string>(ALL);
  const [query, setQuery] = useState("");
  const [selectedCode, setSelectedCode] = useState<string | null>(null);
  const [showSuggest, setShowSuggest] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [cloudFaults, setCloudFaults] = useState<FaultEntry[]>([]);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 读取分享链接中的筛选状态；无分享参数时恢复会话内持久化的筛选
  useEffect(() => {
    const p = readShareParams();
    if (p.brand !== ALL || p.series !== ALL || p.q) {
      if (p.brand !== ALL) setBrandId(p.brand);
      if (p.series !== ALL) setSeriesId(p.series);
      if (p.q) setQuery(p.q);
      return;
    }
    try {
      const saved = window.sessionStorage.getItem(FILTER_SESSION_KEY);
      if (saved) {
        const s = JSON.parse(saved) as {
          brand: string;
          series: string;
          q: string;
        };
        if (s.brand) setBrandId(s.brand);
        if (s.series) setSeriesId(s.series);
        if (s.q) setQuery(s.q);
      }
    } catch {
      // 忽略损坏的会话数据
    }
  }, []);

  // 筛选状态在会话内持久化
  useEffect(() => {
    try {
      window.sessionStorage.setItem(
        FILTER_SESSION_KEY,
        JSON.stringify({ brand: brandId, series: seriesId, q: query }),
      );
    } catch {
      // 存储不可用时静默降级
    }
  }, [brandId, seriesId, query]);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  };

  // 带运行时状态的故障列表（本地 1000 条 + 云端用户补充，按系列+代码去重）
  const allFaults: FaultEntryUI[] = useMemo(() => {
    const favSet = new Set(
      favGroups.flatMap((g) => (g.id === activeGroupId ? g.items : g.items)),
    );
    const histMap = new Map(history.map((h) => [h.code + h.brandId, h.viewedAt]));
    const merged = [...FAULTS, ...cloudFaults];
    const seen = new Set<string>();
    const unique: FaultEntry[] = [];
    for (const f of merged) {
      const key = `${f.brandId}/${f.seriesId}/${f.code}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(f);
      }
    }
    return unique.map((f) => ({
      ...f,
      __fav: favSet.has(f.brandId + f.code),
      __viewedAt: histMap.get(f.brandId + f.code),
    }));
  }, [favGroups, activeGroupId, history, cloudFaults]);

  const activeBrand = BRANDS.find((b) => b.id === brandId);
  const activeSeries =
    brandId !== ALL ? activeBrand!.series : BRANDS.flatMap((b) => b.series);

  const filtered = useMemo(() => {
    const q = query.trim();
    return allFaults.filter((f) => {
      if (brandId !== ALL && f.brandId !== brandId) return false;
      if (seriesId !== ALL && f.seriesId !== seriesId) return false;
      if (!q) return true;
      const zh = faultDisplayName(f, "zh");
      const en = faultDisplayName(f, "en");
      return (
        f.code.toLowerCase().includes(q.toLowerCase()) ||
        zh.includes(q) ||
        fuzzyScore(q, en) > 0
      );
    });
  }, [allFaults, brandId, seriesId, query]);

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 1) return [];
    return allFaults
      .map((f) => {
        const codeScore = f.code.toLowerCase().includes(q) ? 200 : 0;
        const zhScore = f.name.includes(query.trim()) ? 150 : 0;
        const enScore = fuzzyScore(q, faultDisplayName(f, "en"));
        return { f, score: Math.max(codeScore, zhScore, enScore) };
      })
      .filter((s) => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 6)
      .map((s) => s.f);
  }, [allFaults, query]);

  const historyEntries = useMemo(() => {
    return [...history]
      .sort((a, b) => b.viewedAt - a.viewedAt)
      .slice(0, 8)
      .map((h) => {
        const fault = allFaults.find(
          (f) => f.brandId === h.brandId && f.code === h.code,
        );
        return fault ? { record: h, fault } : null;
      })
      .filter((x): x is { record: HistoryRecord; fault: FaultEntryUI } => !!x);
  }, [history, allFaults]);

  const stats = useMemo(() => {
    const count: Record<string, number> = { 提示: 0, 警告: 0, 严重: 0, 致命: 0 };
    for (const f of filtered) count[f.severity]++;
    return count;
  }, [filtered]);

  // 故障类型分类统计（当前筛选范围）
  const categoryStats = useMemo(
    () => categorizeFaults(filtered),
    [filtered],
  );

  // 收藏明细（按收藏时间倒序近似：以收藏 key 顺序）
  const favEntries = useMemo(
    () => allFaults.filter((f) => f.__fav),
    [allFaults],
  );

  const selected = selectedCode
    ? filtered.find((f) => f.brandId + f.code === selectedCode) ??
      allFaults.find((f) => f.brandId + f.code === selectedCode) ?? null
    : null;

  const selectBrand = (id: string) => {
    setBrandId(id);
    setSeriesId(ALL);
  };

  const openDetail = (f: FaultEntryUI) => {
    setSelectedCode(f.brandId + f.code);
    const now = Date.now();
    setHistory((prev) => {
      const rest = prev.filter(
        (h) => !(h.brandId === f.brandId && h.code === f.code),
      );
      return [{ brandId: f.brandId, seriesId: f.seriesId, code: f.code, viewedAt: now }, ...rest].slice(0, 20);
    });
  };

  const toggleFavorite = (f: FaultEntry) => {
    const key = f.brandId + f.code;
    setFavGroups((prev) =>
      prev.map((g) =>
        g.id === activeGroupId
          ? {
              ...g,
              items: g.items.includes(key)
                ? g.items.filter((k) => k !== key)
                : [key, ...g.items],
            }
          : { ...g, items: g.items.filter((k) => k !== key) },
      ),
    );
  };

  const addGroup = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const id = "g" + Date.now().toString(36);
    setFavGroups((prev) => [...prev, { id, name: trimmed, items: [] }]);
    setActiveGroupId(id);
  };

  const removeGroup = (id: string) => {
    if (id === "default") return;
    setFavGroups((prev) => prev.filter((g) => g.id !== id));
    if (activeGroupId === id) setActiveGroupId("default");
  };

  const activeGroup =
    favGroups.find((g) => g.id === activeGroupId) ?? favGroups[0];

  const exportAs = (fmt: "csv" | "json") => {
    if (filtered.length === 0) {
      showToast(lang === "zh" ? "当前无筛选结果可导出" : "No results to export");
      return;
    }
    const stamp = new Date().toISOString().slice(0, 10);
    const fname = `vfd-faults-${stamp}.${fmt}`;
    if (fmt === "csv") exportCsv(filtered, lang, fname);
    else exportJson(filtered, lang, fname);
    showToast(
      lang === "zh"
        ? `已导出 ${filtered.length} 条为 ${fmt.toUpperCase()}`
        : `Exported ${filtered.length} entries as ${fmt.toUpperCase()}`,
    );
  };

  const shareLink = async () => {
    const url = buildShareUrl(brandId, seriesId, query);
    const ok = await copyToClipboard(url);
    showToast(
      ok
        ? lang === "zh"
          ? "分享链接已复制到剪贴板"
          : "Share link copied"
        : lang === "zh"
          ? "复制失败，请手动复制地址栏链接"
          : "Copy failed, use the address bar",
    );
  };

  return (
    <div className="tech-grid relative min-h-full">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-[radial-gradient(60%_100%_at_50%_0%,oklch(0.4_0.15_250/0.28),transparent)]" />

      <main className="relative mx-auto flex min-h-[100dvh] w-full max-w-md flex-col px-5 pb-10 pt-[calc(env(safe-area-inset-top)+1.25rem)]">
        <header className="flex items-center gap-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-primary/40 bg-primary/15 text-primary">
            <Gauge className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[11px] tracking-widest text-primary">
              VFD FAULT DATABASE
            </p>
            <h1 className="font-display text-lg font-bold leading-tight tracking-wide">
              {lang === "zh" ? "变频器故障码速查平台" : "VFD Fault Code Lookup"}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setLang(lang === "zh" ? "en" : "zh")}
            className="grid h-9 shrink-0 place-items-center rounded-lg border border-primary/30 bg-primary/10 px-3 font-mono text-xs font-bold text-primary"
            aria-label="切换语言"
          >
            {lang === "zh" ? "EN" : "中"}
          </button>
        </header>

        {/* 搜索 + 联想 */}
        <div className="relative mt-6">
          <label className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 focus-within:border-primary/60">
            <Search className="h-5 w-5 shrink-0 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setShowSuggest(true);
              }}
              onFocus={() => setShowSuggest(true)}
              onBlur={() => setTimeout(() => setShowSuggest(false), 180)}
              placeholder={
                lang === "zh"
                  ? "搜索代码或名称，如 F0001 / 过流 / OC"
                  : "Search code or name, e.g. F0001 / Overcurrent"
              }
              className="min-w-0 flex-1 bg-transparent text-[16px] text-foreground placeholder:text-muted-foreground focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="grid h-8 w-8 shrink-0 place-items-center text-muted-foreground"
                aria-label="清空搜索"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </label>

          {showSuggest && suggestions.length > 0 && (
            <div className="absolute inset-x-0 top-full z-20 mt-2 overflow-hidden rounded-xl border border-border bg-popover shadow-xl">
              {suggestions.map((s) => (
                <button
                  key={s.brandId + s.code}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    openDetail(s);
                    setShowSuggest(false);
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-muted/50"
                >
                  <span className="font-mono text-[13px] font-bold text-primary">
                    {s.code}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[14px] text-foreground">
                    {faultDisplayName(s, lang)}
                  </span>
                  <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                    {BRANDS.find((b) => b.id === s.brandId)?.name}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 统计栏 */}
        <section className="mt-4 grid grid-cols-5 gap-2">
          <StatCell
            value={filtered.length}
            label={lang === "zh" ? "结果" : "Found"}
            highlight
          />
          {SEVERITY_ORDER.map((s) => (
            <StatCell
              key={s}
              value={stats[s]}
              label={lang === "zh" ? s : s}
              dot={SEVERITY_STYLE[s].dot}
            />
          ))}
        </section>

        {/* 导出 / 分享工具行 */}
        <section className="mt-4 flex gap-2">
          <ToolButton icon={FileSpreadsheet} label="CSV" onClick={() => exportAs("csv")} />
          <ToolButton icon={FileJson} label="JSON" onClick={() => exportAs("json")} />
          <ToolButton icon={Link2} label={lang === "zh" ? "分享" : "Share"} onClick={shareLink} primary />
        </section>

        {/* 品牌 Tab */}
        <section className="mt-5">
          <SectionLabel
            icon={Database}
            text={lang === "zh" ? "选择品牌" : "Brand"}
          />
          <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
            <BrandTab
              active={brandId === ALL}
              name={lang === "zh" ? "全部" : "All"}
              count={TOTAL_FAULTS}
              onClick={() => selectBrand(ALL)}
            />
            {BRANDS.map((b) => (
              <BrandTab
                key={b.id}
                active={brandId === b.id}
                name={b.name}
                count={FAULTS.filter((f) => f.brandId === b.id).length}
                onClick={() => selectBrand(b.id)}
              />
            ))}
          </div>
        </section>

        {/* 系列 Tab */}
        <section className="mt-4">
          <SectionLabel
            icon={Gauge}
            text={lang === "zh" ? "选择系列" : "Series"}
          />
          <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1">
            <SeriesTab
              active={seriesId === ALL}
              name={lang === "zh" ? "全部系列" : "All"}
              onClick={() => setSeriesId(ALL)}
            />
            {activeSeries.map((s) => (
              <SeriesTab
                key={s.id}
                active={seriesId === s.id}
                name={s.name}
                onClick={() => setSeriesId(s.id)}
              />
            ))}
          </div>
        </section>

        {/* 收藏 + 历史 */}
        <section className="mt-5 grid grid-cols-1 gap-4">
          <div className="rounded-2xl border border-border bg-card/60 p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-1.5 font-mono text-[11px] tracking-wider text-muted-foreground">
                <Star className="h-3.5 w-3.5 text-primary" />
                {lang === "zh" ? "我的收藏" : "Favorites"}
              </p>
              {favEntries.length > 0 && (
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      exportFavoritesCsv(favEntries, lang, activeGroup.name);
                      showToast(
                        lang === "zh"
                          ? `「${activeGroup.name}」CSV 报告已导出`
                          : "Group CSV exported",
                      );
                    }}
                    className="flex h-9 items-center gap-1 rounded-lg border border-border bg-background/60 px-2.5 text-[11px] text-muted-foreground"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      exportFavoritesPdf(favEntries, lang, activeGroup.name);
                      showToast(
                        lang === "zh"
                          ? "分组报告已生成，可在打印窗口另存为 PDF"
                          : "Report opened; save as PDF from print dialog",
                      );
                    }}
                    className="flex h-9 items-center gap-1 rounded-lg border border-primary/50 bg-primary/15 px-2.5 text-[11px] font-medium text-primary"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    PDF
                  </button>
                </div>
              )}
            </div>

            {/* 分组 Tab + 新建 */}
            <div className="mt-2.5 flex items-center gap-2 overflow-x-auto pb-1">
              {favGroups.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setActiveGroupId(g.id)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
                    g.id === activeGroupId
                      ? "border-primary bg-primary/15 text-primary"
                      : "border-border bg-background/50 text-muted-foreground"
                  }`}
                >
                  {g.name}
                  <span className="font-mono text-[10px]">{g.items.length}</span>
                  {g.id !== "default" && (
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.stopPropagation();
                        removeGroup(g.id);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.stopPropagation();
                          removeGroup(g.id);
                        }
                      }}
                      className="grid h-4 w-4 place-items-center rounded text-muted-foreground hover:text-destructive"
                      aria-label={`删除分组 ${g.name}`}
                    >
                      <X className="h-3 w-3" />
                    </span>
                  )}
                </button>
              ))}
              <AddGroupButton onAdd={addGroup} />
            </div>

            {favEntries.length === 0 ? (
              <p className="mt-2.5 text-[12px] text-muted-foreground">
                {lang === "zh"
                  ? `当前分组为空，点击卡片星标收藏到「${activeGroup.name}」`
                  : `Star cards to add to "${activeGroup.name}"`}
              </p>
            ) : (
              <div className="mt-2.5 flex flex-wrap gap-2">
                {favEntries.map((f) => (
                  <button
                    key={f.brandId + f.code}
                    type="button"
                    onClick={() => openDetail(f)}
                    className="flex items-center gap-2 rounded-lg border border-border bg-background/60 px-3 py-2 transition-colors hover:border-primary/50"
                  >
                    <span className="font-mono text-[12px] font-bold text-primary">
                      {f.code}
                    </span>
                    <span className="max-w-32 truncate text-[12px] text-foreground">
                      {faultDisplayName(f, lang)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <FavHistoryBlock
            icon={Clock}
            title={lang === "zh" ? "最近查看" : "Recent"}
            emptyText={lang === "zh" ? "暂无查看记录" : "No history yet"}
            entries={historyEntries.map((h) => h.fault)}
            lang={lang}
            onOpen={openDetail}
          />
        </section>

        {/* 故障码卡片列表 */}
        <section className="mt-5">
          <div className="flex items-center justify-between">
            <SectionLabel
              icon={Search}
              text={query ? (lang === "zh" ? "搜索结果" : "Results") : lang === "zh" ? "故障代码" : "Fault Codes"}
            />
            <span className="font-mono text-[11px] text-muted-foreground">
              {brandId === ALL ? (lang === "zh" ? "全品牌" : "All") : activeBrand!.name}
              {" / "}
              {seriesId === ALL
                ? lang === "zh"
                  ? "全系列"
                  : "All"
                : activeSeries.find((s) => s.id === seriesId)?.name}
            </span>
          </div>

          {filtered.length === 0 ? (
            <div className="mt-4 flex flex-col items-center gap-2 rounded-2xl border border-border bg-card/60 px-6 py-12 text-center">
              <SearchX className="h-8 w-8 text-muted-foreground" />
              <p className="text-[15px] font-semibold text-foreground">
                {lang === "zh" ? "未找到匹配故障码" : "No matching codes"}
              </p>
              <p className="text-[13px] text-muted-foreground">
                {lang === "zh" ? "试试更换关键词或切换品牌" : "Try another keyword or brand"}
              </p>
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              <AnimatePresence initial={false}>
                {filtered.map((f) => (
                  <FaultCard
                    key={f.brandId + f.code}
                    fault={f}
                    lang={lang}
                    onClick={() => openDetail(f)}
                    onToggleFavorite={() => toggleFavorite(f)}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}
        </section>

        {/* 故障类型分类统计 */}
        <section className="mt-6">
          <SectionLabel
            icon={BarChart3}
            text={lang === "zh" ? "故障类型分布" : "Fault Category Distribution"}
          />
          <div className="mt-2.5 rounded-2xl border border-border bg-card/60 p-4">
            {categoryStats.map((c) => {
              const pct = filtered.length
                ? Math.round((c.count / filtered.length) * 100)
                : 0;
              return (
                <div key={c.category} className="mb-3 last:mb-0">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-medium text-foreground">
                      {c.category}
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {c.count} · {pct}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 用户补充故障码 + 云同步 */}
        <ContributeSection
          onCloudSync={(entries) => {
            setCloudFaults(entries);
            showToast(
              lang === "zh"
                ? `已合并 ${entries.length} 条云端补充故障码`
                : `Merged ${entries.length} cloud entries`,
            );
          }}
        />

        {/* 社区求助 */}
        <CommunitySection />

        <footer className="mt-10 border-t border-border pt-4 text-center">
          <p className="text-[12px] text-muted-foreground">
            {lang === "zh"
              ? `共收录 ${TOTAL_FAULTS} 条故障码 · 维修排查请以官方手册为准`
              : `${TOTAL_FAULTS} fault codes indexed · Refer to official manuals`}
          </p>
        </footer>
      </main>

      <DetailDialog
        fault={selected}
        lang={lang}
        onClose={() => setSelectedCode(null)}
        onToggleFavorite={toggleFavorite}
      />

      <Toast message={toast} />
    </div>
  );
}

function StatCell({
  value,
  label,
  dot,
  highlight,
}: {
  value: number;
  label: string;
  dot?: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 ${
        highlight ? "border-primary/40 bg-primary/15" : "border-border bg-card/60"
      }`}
    >
      <span
        className={`font-display text-base font-bold leading-none ${
          highlight ? "text-primary" : "text-foreground"
        }`}
      >
        {value}
      </span>
      <span className="flex items-center gap-1 font-mono text-[10px] text-muted-foreground">
        {dot && <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />}
        {label}
      </span>
    </div>
  );
}

function ToolButton({
  icon: Icon,
  label,
  onClick,
  primary,
}: {
  icon: typeof FileSpreadsheet;
  label: string;
  onClick: () => void;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border text-[13px] font-medium transition-colors ${
        primary
          ? "border-primary/50 bg-primary/15 text-primary"
          : "border-border bg-card text-muted-foreground"
      }`}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}

function SectionLabel({
  icon: Icon,
  text,
}: {
  icon: typeof Database;
  text: string;
}) {
  return (
    <p className="flex items-center gap-1.5 font-mono text-[11px] tracking-wider text-muted-foreground">
      <Icon className="h-3.5 w-3.5 text-primary" />
      {text}
    </p>
  );
}

function BrandTab({
  active,
  name,
  count,
  onClick,
}: {
  active: boolean;
  name: string;
  count: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-2 text-[13px] font-medium transition-colors ${
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-card text-muted-foreground"
      }`}
    >
      {name}
      <span
        className={`rounded px-1 font-mono text-[10px] ${
          active ? "bg-primary-foreground/20" : "bg-muted"
        }`}
      >
        {count}
      </span>
    </button>
  );
}

function SeriesTab({
  active,
  name,
  onClick,
}: {
  active: boolean;
  name: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 rounded-lg border px-3.5 py-2 font-mono text-[13px] transition-colors ${
        active
          ? "border-accent bg-accent text-accent-foreground"
          : "border-border bg-card text-muted-foreground"
      }`}
    >
      {name}
    </button>
  );
}

function FaultCard({
  fault,
  lang,
  onClick,
  onToggleFavorite,
}: {
  fault: FaultEntryUI;
  lang: Lang;
  onClick: () => void;
  onToggleFavorite: () => void;
}) {
  const st = SEVERITY_STYLE[fault.severity];
  const brand = BRANDS.find((b) => b.id === fault.brandId);
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="flex items-center gap-3.5 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-primary/50"
    >
      <button
        type="button"
        onClick={onClick}
        className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
      >
        <div className="grid h-12 w-14 shrink-0 place-items-center rounded-lg border border-border bg-muted/50">
          <span className="font-mono text-[13px] font-bold text-primary">
            {fault.code}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] text-muted-foreground">
              {brand?.name} ·{" "}
              {brand?.series.find((s) => s.id === fault.seriesId)?.name}
            </span>
            <span
              className={`rounded-full border px-1.5 py-px font-mono text-[9px] ${st.badge}`}
            >
              {fault.severity}
            </span>
          </div>
          <p className="mt-1 truncate text-[15px] font-bold text-foreground">
            {faultDisplayName(fault, lang)}
          </p>
        </div>
      </button>
      <button
        type="button"
        onClick={onToggleFavorite}
        className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg border transition-colors ${
          fault.__fav
            ? "border-chart-5/50 bg-chart-5/15 text-chart-5"
            : "border-border bg-muted/40 text-muted-foreground"
        }`}
        aria-label={fault.__fav ? "取消收藏" : "收藏"}
      >
        <Star
          className="h-4 w-4"
          fill={fault.__fav ? "currentColor" : "none"}
        />
      </button>
    </motion.div>
  );
}

/** 新建收藏分组按钮（弹出行内输入） */
function AddGroupButton({ onAdd }: { onAdd: (name: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");

  const commit = () => {
    if (name.trim()) onAdd(name);
    setName("");
    setEditing(false);
  };

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-dashed border-border text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
        aria-label="新建收藏分组"
      >
        <Plus className="h-4 w-4" />
      </button>
    );
  }

  return (
    <div className="flex shrink-0 items-center gap-1">
      <input
        autoFocus
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
          if (e.key === "Escape") {
            setName("");
            setEditing(false);
          }
        }}
        onBlur={commit}
        placeholder="分组名"
        className="h-8 w-24 rounded-lg border border-primary/50 bg-background/60 px-2 text-[13px] text-foreground focus:outline-none"
      />
    </div>
  );
}

function FavHistoryBlock({
  icon: Icon,
  title,
  emptyText,
  entries,
  lang,
  onOpen,
}: {
  icon: typeof Star;
  title: string;
  emptyText: string;
  entries: FaultEntryUI[];
  lang: Lang;
  onOpen: (f: FaultEntryUI) => void;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card/60 p-4">
      <p className="flex items-center gap-1.5 font-mono text-[11px] tracking-wider text-muted-foreground">
        <Icon className="h-3.5 w-3.5 text-primary" />
        {title}
      </p>
      {entries.length === 0 ? (
        <p className="mt-2.5 text-[12px] text-muted-foreground">{emptyText}</p>
      ) : (
        <div className="mt-2.5 flex flex-wrap gap-2">
          {entries.map((f) => (
            <button
              key={f.brandId + f.code}
              type="button"
              onClick={() => onOpen(f)}
              className="flex items-center gap-2 rounded-lg border border-border bg-background/60 px-3 py-2 transition-colors hover:border-primary/50"
            >
              <span className="font-mono text-[12px] font-bold text-primary">
                {f.code}
              </span>
              <span className="max-w-32 truncate text-[12px] text-foreground">
                {faultDisplayName(f, lang)}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Toast({ message }: { message: string | null }) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+1.5rem)] z-50 mx-auto w-max max-w-[80%] rounded-xl border border-primary/40 bg-popover px-4 py-3 text-center text-[13px] font-medium text-popover-foreground shadow-xl"
        >
          {message}
        </motion.div>
      )}
    </AnimatePresence>
  );
}