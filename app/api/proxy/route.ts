import { NextResponse } from "next/server";

// 只代理 Dicecho 的图片，避免被当成开放代理
const ALLOWED_HOSTS = new Set(["file.dicecho.com"]);

const EXTENSION_TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
};

// 部分 Dicecho 老文件的 Content-Type 是 application/octet-stream，按扩展名补上
function resolveImageType(url: URL, contentType: string | null): string {
  if (contentType?.startsWith("image/")) return contentType;
  const extension = url.pathname.split(".").pop()?.toLowerCase() ?? "";
  return EXTENSION_TYPES[extension] ?? "image/jpeg";
}

function parseAllowedUrl(raw: string | null): URL | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" && ALLOWED_HOSTS.has(url.hostname)
      ? url
      : null;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const imageUrl = parseAllowedUrl(searchParams.get("url"));

  if (!imageUrl) {
    return new NextResponse("Invalid or disallowed URL", { status: 400 });
  }

  try {
    const response = await fetch(imageUrl, { redirect: "error" });

    if (!response.ok) {
      return new NextResponse("Error fetching image", {
        status: response.status,
      });
    }

    return new NextResponse(await response.arrayBuffer(), {
      headers: {
        "Content-Type": resolveImageType(
          imageUrl,
          response.headers.get("Content-Type")
        ),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    return new NextResponse(`Failed to fetch image: ${error}`, { status: 502 });
  }
}
