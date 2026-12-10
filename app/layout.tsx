import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import "./glass.css";
import "./motion.css";
import GlassLight from "@/components/GlassLight";
import Motion from "@/components/Motion";
import { profile } from "@/lib/data";

const sans = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: `${profile.name} — ${profile.role}`,
  description: `${profile.role} & ${profile.subRole}. ${profile.headline}`,
  keywords: [
    "Senior Backend Engineer",
    "Senior Blockchain Developer",
    "AI Engineer",
    "LLM agents",
    "RAG",
    "DevOps",
    "AWS EC2",
    "AWS S3",
    "Docker",
    "Kubernetes",
    "NestJS",
    "Solidity",
    "Web3",
    "React Native",
    "Remote",
    "Sri Lanka",
  ],
  openGraph: {
    title: `${profile.name} — ${profile.role}`,
    description: profile.headline,
    type: "profile",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0a0d12" },
    { media: "(prefers-color-scheme: light)", color: "#f7f8fa" },
  ],
};

// Sets the theme before first paint to avoid a flash.
const themeScript = `(function(){document.documentElement.classList.add('js');try{var t=localStorage.getItem('theme');if(!t){t=matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'}document.documentElement.dataset.theme=t}catch(e){document.documentElement.dataset.theme='dark'}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <div className="ambient" aria-hidden>
          <i />
          <i />
          <i />
          <i />
        </div>
        <GlassLight />
        <Motion />
        {children}
      </body>
    </html>
  );
}
