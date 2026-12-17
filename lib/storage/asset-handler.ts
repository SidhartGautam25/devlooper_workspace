import { NextResponse } from "next/server";
import path from "path";
import { storageService } from "@/lib/storage/StorageService";

export async function handleAssetRequest(
  request: Request,
  pathSegments?: string[],
) {
  if (request.method === "OPTIONS") {
    return new NextResponse(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
        "Access-Control-Max-Age": "86400",
      },
    });
  }

  const rawFilename = pathSegments?.[pathSegments.length - 1];
  if (!rawFilename) {
    return new NextResponse("File not found", {
      status: 404,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "text/plain; charset=utf-8",
      },
    });
  }

  // Prevent directory traversal attacks
  const filename = path.basename(rawFilename);

  // Extract subfolder from path segments or request URL pathname
  let subfolder =
    pathSegments && pathSegments.length > 1
      ? pathSegments.slice(0, -1).join("/")
      : undefined;

  if (!subfolder) {
    try {
      const url = new URL(request.url);
      const parts = url.pathname.split("/").filter(Boolean);
      if (parts.length > 1) {
        subfolder = parts.slice(0, -1).join("/");
      }
    } catch {}
  }

  const file = await storageService.downloadFile(filename, subfolder);
  if (!file) {
    return new NextResponse("File not found", {
      status: 404,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Content-Type": "text/plain; charset=utf-8",
      },
    });
  }

  const totalLength = file.buffer.length;
  const rangeHeader = request.headers.get("range");
  const baseHeaders = {
    "Content-Type": file.contentType,
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=31536000, immutable",
    "Access-Control-Allow-Origin": "*",
  };

  if (request.method === "HEAD") {
    return new NextResponse(null, {
      status: 200,
      headers: {
        ...baseHeaders,
        "Content-Length": String(totalLength),
      },
    });
  }

  if (rangeHeader && totalLength > 0) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
    if (match) {
      const start = match[1] ? Number.parseInt(match[1], 10) : 0;
      const end = match[2]
        ? Math.min(Number.parseInt(match[2], 10), totalLength - 1)
        : totalLength - 1;

      if (
        Number.isFinite(start) &&
        Number.isFinite(end) &&
        start >= 0 &&
        start <= end &&
        start < totalLength
      ) {
        const chunk = file.buffer.subarray(start, end + 1);
        return new NextResponse(new Uint8Array(chunk), {
          status: 206,
          headers: {
            ...baseHeaders,
            "Content-Range": `bytes ${start}-${end}/${totalLength}`,
            "Content-Length": String(chunk.length),
          },
        });
      }

      return new NextResponse(null, {
        status: 416,
        headers: {
          ...baseHeaders,
          "Content-Range": `bytes */${totalLength}`,
        },
      });
    }
  }

  return new NextResponse(new Uint8Array(file.buffer), {
    status: 200,
    headers: {
      ...baseHeaders,
      "Content-Length": String(totalLength),
    },
  });
}
