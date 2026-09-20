import { createQmuseRow, listQmuseRows, Query, type Models } from "./appwrite";

export interface UserFaultCodeRow extends Models.Row {
  brandId: string;
  seriesId: string;
  faultCode: string;
  name: string;
  severity: string;
  reaction: string;
  causes: string;
  checks: string;
  params: string;
}

const SEVERITIES = ["提示", "警告", "严重", "致命"] as const;

function splitList(v: string | undefined): string[] {
  return (v ?? "")
    .split("|")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function toFaultEntry(row: UserFaultCodeRow) {
  return {
    brandId: row.brandId,
    seriesId: row.seriesId,
    code: row.faultCode,
    name: row.name,
    severity: (SEVERITIES.includes(row.severity as never)
      ? row.severity
      : "警告") as (typeof SEVERITIES)[number],
    reaction: row.reaction || "报警",
    causes: splitList(row.causes),
    checks: splitList(row.checks),
    params: splitList(row.params),
  };
}

/** 提交一条用户补充的故障码（字段合法性在应用层校验） */
export async function submitUserFaultCode(input: {
  brandId: string;
  seriesId: string;
  code: string;
  name: string;
  severity: string;
  reaction?: string;
  causes?: string[];
  checks?: string[];
  params?: string[];
}): Promise<UserFaultCodeRow> {
  const code = input.code.trim();
  const name = input.name.trim();
  if (!code) throw new Error("故障代码不能为空");
  if (!name) throw new Error("故障名称不能为空");
  if (!SEVERITIES.includes(input.severity as never)) {
    throw new Error("严重等级不合法");
  }
  return createQmuseRow<UserFaultCodeRow>({
    tableId: "user_fault_codes",
    data: {
      brandId: input.brandId,
      seriesId: input.seriesId,
      faultCode: code,
      name,
      severity: input.severity,
      reaction: (input.reaction ?? "").trim(),
      causes: (input.causes ?? []).filter(Boolean).join("|"),
      checks: (input.checks ?? []).filter(Boolean).join("|"),
      params: (input.params ?? []).filter(Boolean).join("|"),
    },
  });
}

/** 云同步：拉取其他用户补充的故障码（最新优先，分页由调用方处理） */
export async function fetchUserFaultCodes(limit = 20, cursor?: string) {
  return listQmuseRows<UserFaultCodeRow>({
    tableId: "user_fault_codes",
    queries: [],
    limit,
    cursor,
  });
}

export async function fetchFaultCodesByBrand(brandId: string, limit = 20) {
  return listQmuseRows<UserFaultCodeRow>({
    tableId: "user_fault_codes",
    queries: [Query.equal("brandId", brandId)],
    limit,
  });
}