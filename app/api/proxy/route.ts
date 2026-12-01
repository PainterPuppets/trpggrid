import { NextResponse } from "next/server";

// 只代理 Dicecho 的图片，避免被当成开放代理
const ALLOWED_HOSTS = new Set(["file.dicecho.com"]);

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
    const contentType = response.headers.get("Content-Type") ?? "";

    if (!response.ok || !contentType.startsWith("image/")) {
      return new NextResponse("Error fetching image", {
        status: response.ok ? 415 : response.status,
      });
    }

    return new NextResponse(await response.arrayBuffer(), {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch (error) {
    return new NextResponse(`Failed to fetch image: ${error}`, { status: 502 });
  }
}
