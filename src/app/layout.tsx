import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";
import { checkEnv } from "@/lib/env";

// Validate critical configuration once when the server module loads.
checkEnv();

export const metadata: Metadata = {
  title: "Learnbot — your student hub",
  description: "A self-hosted student hub and AI study dashboard.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
