import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

// Middleware runs on the edge runtime, so it uses the Prisma-free config.
export const { auth: middleware } = NextAuth(authConfig);

export const config = {
  // Protect everything except Next internals, the auth API, and static assets.
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico).*)"],
};
