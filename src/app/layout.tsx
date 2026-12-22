import type { Metadata, Viewport } from "next";
import { Anek_Latin, STIX_Two_Text } from "next/font/google";
import profile from "@content/profile.json";
import "./globals.css";

const anek = Anek_Latin({ subsets: ["latin"], axes: ["wdth"], variable: "--font-anek", display: "swap" });
const stix = STIX_Two_Text({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-stix", display: "swap", preload: false });

export const metadata: Metadata = {
  title: { default: `${profile.name}. AI/ML engineer and web designer`, template: `%s. ${profile.name}` },
  description: "Ashirwad Pratap Singh builds AI systems that check their own work, and websites people remember. Open to roles and website projects.",
};
export const viewport: Viewport = { themeColor: "#3B3A8C", width: "device-width", initialScale: 1 };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${anek.variable} ${stix.variable}`} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
