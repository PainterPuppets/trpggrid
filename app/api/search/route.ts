import { NextResponse } from "next/server";

const DICECHO_MOD_LIST_URL = "https://api.dicecho.com/api/v2/mod/list";
const PAGE_SIZE = 10;
const TIMEOUT_MS = 8000;

type DicechoMod = {
  _id: string;
  title: string;
  coverUrl: string;
};

type DicechoModList = {
  data: {
    totalCount: number;
    data: DicechoMod[];
  };
};

async function searchMods(keyword: string): Promise<DicechoModList["data"]> {
  const response = await fetch(DICECHO_MOD_LIST_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      // 让标题返回中文本地化版本
      "Accept-Language": "zh-CN",
    },
    body: JSON.stringify({ keyword, pageSize: PAGE_SIZE }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new Error(`API 错误: ${response.status}`);
  }

  const json = (await response.json()) as DicechoModList;
  return json.data;
}

const line = (payload: unknown) =>
  new TextEncoder().encode(JSON.stringify(payload) + "\n");

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q");

  if (!query) {
    return NextResponse.json({ error: "搜索词不能为空" }, { status: 400 });
  }

  // 保持与前端约定的 NDJSON 流式协议：init → gameStart* → end / error
  const stream = new ReadableStream({
    async start(controller) {
      controller.enqueue(line({ type: "init", message: "正在搜索..." }));

      try {
        const { totalCount, data } = await searchMods(query);

        if (data.length === 0) {
          controller.enqueue(line({ type: "end", message: "没有找到任何模组" }));
          controller.close();
          return;
        }

        controller.enqueue(line({ type: "init", total: Math.min(totalCount, PAGE_SIZE) }));

        data.forEach((mod) =>
          controller.enqueue(
            line({
              type: "gameStart",
              game: { id: mod._id, name: mod.title, image: mod.coverUrl },
            })
          )
        );

        controller.enqueue(
          line({
            type: "end",
            message: "所有模组数据已发送完成",
            successCount: data.length,
          })
        );
      } catch (error) {
        console.error("搜索模组失败:", error);
        controller.enqueue(
          line({
            type: "error",
            message:
              error instanceof Error ? error.message : "搜索模组失败，请稍后再试",
          })
        );
      }

      controller.close();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
