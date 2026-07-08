import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      streak: number;
      longestStreak: number;
    } & DefaultSession["user"];
  }

  interface User {
    streak?: number;
    longestStreak?: number;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    streak: number;
    longestStreak: number;
  }
}
