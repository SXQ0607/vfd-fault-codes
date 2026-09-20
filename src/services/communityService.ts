import { createQmuseRow, listQmuseRows, Query, type Models } from "./appwrite";

export interface CommunityPostRow extends Models.Row {
  title: string;
  brand: string;
  faultCode: string;
  content: string;
  contact: string;
  resolved: boolean;
}

/** 发布求助帖 */
export async function createPost(input: {
  title: string;
  brand: string;
  faultCode?: string;
  content: string;
  contact?: string;
}): Promise<CommunityPostRow> {
  const title = input.title.trim();
  const content = input.content.trim();
  if (!title) throw new Error("标题不能为空");
  if (!content) throw new Error("正文不能为空");
  if (content.length < 10) throw new Error("请补充更详细的问题描述（至少 10 字）");
  return createQmuseRow<CommunityPostRow>({
    tableId: "community_posts",
    data: {
      title: title.slice(0, 200),
      brand: input.brand.trim().slice(0, 64) || "其他",
      faultCode: (input.faultCode ?? "").trim().slice(0, 32),
      content,
      contact: (input.contact ?? "").trim().slice(0, 200),
      resolved: false,
    },
  });
}

/** 按品牌过滤的求助帖列表（默认全量，最新在前） */
export async function listPosts(brand?: string, limit = 20, cursor?: string) {
  return listQmuseRows<CommunityPostRow>({
    tableId: "community_posts",
    queries: brand && brand !== "all" ? [Query.equal("brand", brand)] : [],
    limit,
    cursor,
  });
}
