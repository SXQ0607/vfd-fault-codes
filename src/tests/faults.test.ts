import { describe, expect, it } from "vitest";
import { BRANDS, SERIES_BRAND } from "@/data/brands";
import { FAULTS, TOTAL_FAULTS } from "@/data/faults";
import { SEVERITIES } from "@/data/types";
import { translateName } from "@/data/i18n";

describe("故障码数据完整性（1000 条）", () => {
  it("总数为 1000 条", () => {
    expect(TOTAL_FAULTS).toBe(1000);
    expect(FAULTS).toHaveLength(1000);
  });

  it("每条数据 code/name/severity/reaction/causes 完整", () => {
    for (const f of FAULTS) {
      expect(typeof f.code).toBe("string");
      expect(f.code.trim().length).toBeGreaterThan(0);
      expect(typeof f.name).toBe("string");
      expect(f.name.trim().length).toBeGreaterThan(0);
      expect(SEVERITIES).toContain(f.severity);
      expect(typeof f.reaction).toBe("string");
      expect(f.reaction.trim().length).toBeGreaterThan(0);
      expect(Array.isArray(f.causes)).toBe(true);
      expect(f.causes.length).toBeGreaterThan(0);
      f.causes.forEach((c) => expect(c.trim().length).toBeGreaterThan(0));
    }
  });

  it("checks 与 params 字段结构合法", () => {
    for (const f of FAULTS) {
      expect(Array.isArray(f.checks)).toBe(true);
      expect(f.checks.length).toBeGreaterThan(0);
      f.checks.forEach((c) => expect(c.trim().length).toBeGreaterThan(0));
      expect(Array.isArray(f.params)).toBe(true);
    }
  });

  it("所有品牌与系列均有效", () => {
    const brandIds = new Set(BRANDS.map((b) => b.id));
    for (const f of FAULTS) {
      expect(brandIds.has(f.brandId)).toBe(true);
      expect(SERIES_BRAND[f.seriesId]).toBe(f.brandId);
    }
  });

  it("无重复代码（同一系列内）", () => {
    const seen = new Set<string>();
    for (const f of FAULTS) {
      const key = `${f.brandId}/${f.seriesId}/${f.code}`;
      expect(seen.has(key)).toBe(false);
      seen.add(key);
    }
  });

  it("每个品牌均有收录", () => {
    for (const b of BRANDS) {
      expect(FAULTS.some((f) => f.brandId === b.id)).toBe(true);
    }
  });

  it("中文名称均有英文翻译或可推断", () => {
    for (const f of FAULTS) {
      const en = translateName(f.name);
      expect(en.trim().length).toBeGreaterThan(0);
    }
  });
});