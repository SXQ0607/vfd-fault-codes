export type Severity = "提示" | "警告" | "严重" | "致命";

export const SEVERITIES: readonly Severity[] = ["提示", "警告", "严重", "致命"];

export interface FaultCode {
  code: string;
  name: string;
  severity: Severity;
  reaction: string;
  causes: string[];
  checks: string[];
  params: string[];
}

export interface SeriesMeta {
  id: string;
  name: string;
}

export interface BrandMeta {
  id: string;
  name: string;
  series: SeriesMeta[];
}