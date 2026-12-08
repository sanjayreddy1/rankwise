import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import "../styles/globals.css";
import { auth, type AppSession } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "RankWise AI — Next-Gen Technical Interviews & Live Video Meetings",
  description:
    "RankWise powers AI mock interviews, face-to-face WebRTC video meetings, ATS resume parsing, live coding, and real-time attentiveness tracking.",
  keywords: [
    "RankWise",
    "interview practice",
    "mock interview",
    "AI interview coach",
    "WebRTC video meeting",
    "software engineer interview",
    "technical interview",
    "STAR method interview",
    "face tracking attentiveness",
  ],
  icons: {
    icon: "/logo.svg",
  },
  robots: "index, follow",
};

export const viewport: Viewport = {
  themeColor: "#061B3D",
  colorScheme: "light dark",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  let user = null;
  try {
    const session = await auth();
    if (session) {
      const appSession = session as unknown as AppSession;
      user = appSession.user;
    }
  } catch {
    // Session load fallback
  }

  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <div className="app-container">
          <Navbar user={user} />
          <div className="main-content">{children}</div>
          <Footer />
        </div>
      </body>
    </html>
  );
}
