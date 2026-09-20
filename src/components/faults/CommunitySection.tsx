import { AnimatePresence, motion } from "framer-motion";
import {
  MessageSquarePlus,
  RefreshCw,
  Send,
  ThumbsUp,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BRANDS } from "@/data/brands";
import {
  createPost,
  listPosts,
  type CommunityPostRow,
} from "@/services/communityService";

/** 社区求助帖区块 */
export function CommunitySection() {
  const [posts, setPosts] = useState<CommunityPostRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listPosts(undefined, 20);
      setPosts(res.rows);
    } catch (e) {
      setError(
        e instanceof Error ? `加载失败：${e.message}` : "社区帖加载失败",
      );
      setPosts(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <section className="mt-6">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-1.5 font-mono text-[11px] tracking-wider text-muted-foreground">
          <MessageSquarePlus className="h-3.5 w-3.5 text-primary" />
          社区求助
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="flex h-9 items-center gap-1 rounded-lg border border-border bg-card px-3 text-[12px] text-muted-foreground"
            aria-label="刷新求助帖"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            刷新
          </button>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="flex h-9 items-center gap-1 rounded-lg border border-primary/50 bg-primary/15 px-3 text-[12px] font-medium text-primary"
          >
            <Send className="h-3.5 w-3.5" />
            {showForm ? "收起" : "发帖求助"}
          </button>
        </div>
      </div>

      {showForm && (
        <PostForm
          onSubmitted={() => {
            setShowForm(false);
            void load();
          }}
        />
      )}

      {error && (
        <p className="mt-3 rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-3 text-[13px] text-destructive">
          {error}
        </p>
      )}

      {!error && posts === null && (
        <p className="mt-3 rounded-xl border border-border bg-card/60 px-3.5 py-6 text-center text-[13px] text-muted-foreground">
          正在加载社区帖…
        </p>
      )}

      {posts !== null && posts.length === 0 && (
        <p className="mt-3 rounded-xl border border-border bg-card/60 px-3.5 py-6 text-center text-[13px] text-muted-foreground">
          暂无助帖，点击「发帖求助」提出你的问题
        </p>
      )}

      {posts !== null && posts.length > 0 && (
        <div className="mt-3 space-y-2.5">
          {posts.map((p) => (
            <div
              key={p.$id}
              className="rounded-2xl border border-border bg-card p-4"
            >
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-primary/15 px-2 py-0.5 font-mono text-[10px] text-primary">
                  {p.brand}
                </span>
                {p.faultCode && (
                  <span className="font-mono text-[11px] font-bold text-chart-1">
                    {p.faultCode}
                  </span>
                )}
                {p.resolved && (
                  <span className="rounded-full bg-success/15 px-2 py-0.5 font-mono text-[10px] text-success">
                    已解决
                  </span>
                )}
              </div>
              <h4 className="mt-1.5 text-[15px] font-bold text-foreground">
                {p.title}
              </h4>
              <p className="mt-1 line-clamp-3 text-[13px] leading-relaxed text-muted-foreground">
                {p.content}
              </p>
              <p className="mt-2 font-mono text-[10px] text-muted-foreground">
                {new Date(p.$createdAt).toLocaleString("zh-CN")}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function PostForm({ onSubmitted }: { onSubmitted: () => void }) {
  const [title, setTitle] = useState("");
  const [brand, setBrand] = useState("西门子");
  const [faultCode, setFaultCode] = useState("");
  const [content, setContent] = useState("");
  const [contact, setContact] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const submit = async () => {
    setFormError(null);
    setSubmitting(true);
    try {
      await createPost({ title, brand, faultCode, content, contact });
      onSubmitted();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : "发布失败，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="mt-3 space-y-3 rounded-2xl border border-primary/30 bg-card p-4"
    >
      <div className="space-y-1.5">
        <Label htmlFor="post-title" className="text-[12px]">标题</Label>
        <Input
          id="post-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="例如：G120 上电报 F07452 求排查思路"
          className="text-[15px]"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-[12px]">品牌</Label>
          <Select value={brand} onValueChange={setBrand}>
            <SelectTrigger className="text-[15px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {BRANDS.map((b) => (
                <SelectItem key={b.id} value={b.name}>
                  {b.name}
                </SelectItem>
              ))}
              <SelectItem value="其他">其他</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="post-code" className="text-[12px]">故障代码（可选）</Label>
          <Input
            id="post-code"
            value={faultCode}
            onChange={(e) => setFaultCode(e.target.value)}
            placeholder="如 F07452"
            className="font-mono text-[15px]"
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="post-content" className="text-[12px]">问题描述</Label>
        <Textarea
          id="post-content"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="故障现象、工况、已尝试的排查步骤…（至少 10 字）"
          className="min-h-24 text-[15px]"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="post-contact" className="text-[12px]">联系方式（可选）</Label>
        <Input
          id="post-contact"
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          placeholder="昵称 / 邮箱，方便回帖者联系你"
          className="text-[15px]"
        />
      </div>
      {formError && (
        <p className="text-[12px] text-destructive">{formError}</p>
      )}
      <Button
        className="h-12 w-full gap-2"
        onClick={() => void submit()}
        disabled={submitting || !title.trim() || !content.trim()}
      >
        <ThumbsUp className="h-4 w-4" />
        {submitting ? "发布中…" : "发布求助帖"}
      </Button>
    </motion.div>
  );
}
