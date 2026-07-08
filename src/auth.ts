import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";

import { authConfig } from "@/auth.config";
import { prisma } from "@/lib/prisma";
import { credentialsSchema } from "@/lib/validation";
import { computeStreak } from "@/lib/streak";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),
  // Credentials requires JWT sessions even with an adapter present.
  session: { strategy: "jwt" },
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
      // Let a Google login attach to an existing account with the same email.
      allowDangerousEmailAccountLinking: true,
    }),
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;

        const { email, password } = parsed.data;
        const user = await prisma.user.findUnique({ where: { email } });
        // No user, or an OAuth-only user without a password set.
        if (!user || !user.passwordHash) return null;

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) return null;

        // Streak is updated centrally in the jwt callback below, so we just
        // return the identity here.
        return { id: user.id, email: user.email, name: user.name };
      },
    }),
  ],
  callbacks: {
    // Keep the edge-safe authorized/session callbacks from auth.config, and
    // override jwt with a Node version that updates the streak in the DB.
    ...authConfig.callbacks,
    async jwt({ token, user }) {
      // `user` is only populated on the initial sign-in (either provider).
      if (user?.id) {
        const dbUser = await prisma.user.findUnique({ where: { id: user.id } });
        if (dbUser) {
          const now = new Date();
          const { streak, longestStreak } = computeStreak(
            dbUser.lastLoginAt,
            dbUser.streak,
            dbUser.longestStreak,
            now,
          );
          await prisma.user.update({
            where: { id: dbUser.id },
            data: { streak, longestStreak, lastLoginAt: now },
          });
          token.id = dbUser.id;
          token.streak = streak;
          token.longestStreak = longestStreak;
        }
      }
      return token;
    },
  },
});
