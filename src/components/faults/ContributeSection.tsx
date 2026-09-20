import { motion } from "framer-motion";
import {
  Check,
  Cloud,
  CloudDownload,
  Plus,
  Send,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { BRANDS } from "@/data/brands";
import {
  fetchUserFaultCodes,
  submitUserFaultCode,
  toFaultEntry,
} from "@/services/userFaultCodeService";
import type { FaultEntry } from "@/data/brands";

const SEVERITY_OPTIONS = ["提示", "警告", "严重", "致命"] as const;

/** 用户补充故障码 + 云同步区块 */
export function ContributeSection({
  onCloudSync,
}: {
  onCloudSync: (entries: FaultEntry[]) => void;
}) {
  const [open, openForm] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);

  const [brandId, setBrandId] = useState(BRANDS[0].id);
  const [seriesId, setSeriesId] = useState(BRANDS[0].series[0].id);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [severity, setSeverity] = useState<string>("警告");
  const [reaction, setReaction] = useState("");
  const [causes, setCauses] = useState("");
  const [checks, setChecks] = useState("");
  const [params, setParams] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const brand = BRANDS.find((b) => b.id === brandId) ?? BRANDS[0];

  const syncCloud = async () => {
    setSyncing(true);
    setSyncMsg(null);
    try {
      let cursor: string | undefined;
      const collected: FaultEntry[] = [];
      for (let page = 0; page < 5; page++) {
        const res = await fetchUserFaultCodes(20, cursor);
        collected.push(...res.rows.map(toFaultEntry));
        if (res.rows.length < 20) break;
        cursor = res.rows[res.rows.length - 1].$id;
      }
      onCloudSync(collected);
      setSyncMsg(
        collected.length > 0
          ? `已同步 ${collected.length} 条云用户补充故障码`
          : "云端暂无用户补充的故障码",
      );
    } catch (e) {
      setSyncMsg(
        e instanceof Error ? `云同步失败：${e.message}` : "云同步失败",
      );
    } finally {
      setSyncing(false);
    }
  };

  const submit = async () => {
    setFormError(null);
    setSubmitting(true);
    try {
      await submitUserFaultCode({
        brandId,
        seriesId,
        code,
        name,
        severity,
        reaction,
        causes: causes.split("\n").filter((s) => s.trim()),
        checks: checks.split("\n").filter((s) => s.trim()),
        params: params.split(/[\n,，]/).filter((s) => s.trim()),
      });
      setCode("");
      setName("");
      setCauses("");
      setChecks("");
      setParams("");
      setFormError(null);
      setSyncMsg("已提交，感谢补充！点击「云同步」可立即在本地生效");
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "提交失败，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mt-6 rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/15 to-transparent p-4">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-1.5 font-mono text-[11px] tracking-wider text-primary">
          <Cloud className="h-3.5 w-3.5" />
          共建故障码库
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void syncCloud()}
            disabled={syncing}
            className="flex h-9 items-center gap-1 rounded-lg border border-border bg-background/60 px-3 text-[12px] text-muted-foreground"
          >
            <CloudDownload
              className={`h-3.5 w-3.5 ${syncing ? "animate-pulse" : ""}`}
            />
            {syncing ? "同步中…" : "云同步"}
          </button>
          <button
            type="button"
            onClick={() => openForm((v) => !v)}
            className="flex h-9 items-center gap-1 rounded-lg border border-primary/50 bg-primary/15 px-3 text-[12px] font-medium text-primary"
          >
            <Plus className="h-3.5 w-3.5" />
            {open ? "收起" : "补充故障码"}
          </button>
        </div>
      </div>

      {syncMsg && (
        <p className="mt-2.5 rounded-lg border border-border bg-background/50 px-3 py-2 text-[12px] text-muted-foreground">
          {syncMsg}
        </p>
      )}

      {open && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-3 space-y-3"
        >
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-[12px]">品牌</Label>
              <Select
                value={brandId}
                onValueChange={(v) => {
                  setBrandId(v);
                  const b = BRANDS.find((x) => x.id === v);
                  if (b) setSeriesId(b.series[0].id);
                }}
              >
                <SelectTrigger className="text-[15px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BRANDS.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[12px]">系列</Label>
              <Select value={seriesId} onValueChange={setSeriesId}>
                <SelectTrigger className="text-[15px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {brand.series.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="cf-code" className="text-[12px]">故障代码</Label>
              <Input
                id="cf-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="如 F07452"
                className="font-mono text-[15px]"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[12px]">严重等级</Label>
              <Select value={severity} onValueChange={setSeverity}>
                <SelectTrigger className="text-[15px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SEVERITY_OPTIONS.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cf-name" className="text-[12px]">故障名称</Label>
            <Input
              id="cf-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="如 跟随误差过大"
              className="text-[15px]"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cf-reaction" className="text-[12px]">系统反应（可选）</Label>
            <Input
              id="cf-reaction"
              value={reaction}
              onChange={(e) => setReaction(e.target.value)}
              placeholder="如 立即关断"
              className="text-[15px]"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cf-causes" className="text-[12px]">可能原因（每行一条，可选）</Label>
            <Textarea
              id="cf-causes"
              value={causes}
              onChange={(e) => setCauses(e.target.value)}
              placeholder={"编码器反馈异常\n方向极性错误"}
              className="min-h-20 text-[15px]"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cf-checks" className="text-[12px]">排查步骤（每行一条，可选）</Label>
            <Textarea
              id="cf-checks"
              value={checks}
              onChange={(e) => setChecks(e.target.value)}
              placeholder={"检查编码器接线\n核对 P2546"}
              className="min-h-20 text-[15px]"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cf-params" className="text-[12px]">相关参数（逗号或换行分隔，可选）</Label>
            <Textarea
              id="cf-params"
              value={params}
              onChange={(e) => setParams(e.target.value)}
              placeholder="P2546, P0410"
              className="min-h-16 text-[15px]"
            />
          </div>

          {formError && (
            <p className="text-[12px] text-destructive">{formError}</p>
          )}

          <Button
            className="h-12 w-full gap-2"
            onClick={() => void submit()}
            disabled={submitting || !code.trim() || !name.trim()}
          >
            {submitting ? (
              "提交中…"
            ) : (
              <>
                <Send className="h-4 w-4" />
                提交到云端
              </>
            )}
          </Button>
          <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
            提交后保存在 QMuse 云服务，其他用户「云同步」后即可在本地查到
          </p>
        </motion.div>
      )}
    </section>
  );
}
