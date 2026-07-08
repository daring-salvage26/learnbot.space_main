import type { NextAuthConfig } from "next-auth";

// This config is imported by middleware, so it must NOT pull in Prisma,
// bcrypt, or anything Node-only. Providers with a Node `authorize` are added
// in auth.ts, which runs in the Node runtime.
export const authConfig = {
  pages: {
    signIn: "/login",
  },
  session: {
    // Credentials provider requires JWT sessions, even with the adapter added.
    strategy: "jwt",
  },
  providers: [],
  callbacks: {
    // Route protection: everything except auth pages requires a session.
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const publicPaths = ["/login", "/register"];
      const isPublic = publicPaths.some((p) => nextUrl.pathname.startsWith(p));

      if (isPublic) {
        // Bounce authenticated users away from the auth screens.
        if (isLoggedIn) return Response.redirect(new URL("/", nextUrl));
        return true;
      }
      return isLoggedIn;
    },
    // Edge-safe passthrough. The DB-aware jwt callback (which updates the
    // study streak) is defined in auth.ts and overrides this one at runtime.
    jwt({ token }) {
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.streak = (token.streak as number) ?? 0;
        session.user.longestStreak = (token.longestStreak as number) ?? 0;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
