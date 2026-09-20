import type { BrandMeta, FaultCode } from "./types";

/** 为某品牌/系列的一组故障码批量附加归属标识 */
export function define(
  brandId: string,
  seriesId: string,
  list: FaultCode[],
): FaultEntry[] {
  return list.map((c) => ({ ...c, brandId, seriesId }));
}

export const BRANDS: BrandMeta[] = [  { id: "siemens", name: "西门子", series: [{ id: "g120", name: "G120" }, { id: "mm440", name: "MM440" }, { id: "v20", name: "V20" }, { id: "s120", name: "S120" }, { id: "v90", name: "V90" }] },
  { id: "abb", name: "ABB", series: [{ id: "acs580", name: "ACS580" }] },
  { id: "yaskawa", name: "安川", series: [{ id: "a1000", name: "A1000" }] },
  { id: "delta", name: "台达", series: [{ id: "ms300", name: "MS300" }] },
  { id: "invt", name: "汇川", series: [{ id: "md500", name: "MD500" }] },
  { id: "fuji", name: "富士", series: [{ id: "ace", name: "FRENIC-Ace" }] },
  { id: "mitsubishi", name: "三菱", series: [{ id: "fr-a800", name: "FR-A800" }] },
  { id: "danfoss", name: "丹佛斯", series: [{ id: "fc302", name: "FC302" }] },
  { id: "schneider", name: "施耐德", series: [{ id: "atv630", name: "ATV630" }] },
  { id: "rockwell", name: "AB 罗克韦尔", series: [{ id: "powerflex", name: "PowerFlex" }] },
  { id: "lenze", name: "伦茨", series: [{ id: "l84", name: "8400" }, { id: "l94", name: "9400" }] },
];

export const BRAND_MAP: Record<string, BrandMeta> = Object.fromEntries(
  BRANDS.map((b) => [b.id, b]),
);

export const SERIES_BRAND: Record<string, string> = BRANDS.reduce(
  (acc, b) => {
    for (const s of b.series) acc[s.id] = b.id;
    return acc;
  },
  {} as Record<string, string>,
);

export interface FaultEntry extends FaultCode {
  brandId: string;
  seriesId: string;
}
