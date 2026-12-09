import createMiddleware from "next-intl/middleware";
import type { NextRequest } from "next/server";
import { initializeGuest } from "@/app/api/v1/_lib/guest";
import { routing } from "@/i18n/routing";

const localize = createMiddleware(routing);

export default function middleware(request: NextRequest) {
  const response = localize(request);
  if (request.method === "GET" && request.headers.get("accept")?.includes("text/html")) {
    const cookie = initializeGuest(request);
    if (cookie) {
      response.headers.append("Set-Cookie", cookie);
      response.headers.set("Cache-Control", "private, no-store");
    }
  }
  return response;
}

export const config = { matcher: ["/((?!api|media|_next|_vercel|.*\\..*).*)"] };
