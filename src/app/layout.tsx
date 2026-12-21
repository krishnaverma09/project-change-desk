import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-chrome";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Project Change Desk", template: "%s | Project Change Desk" },
  description: "Compare project briefs, review evidence and share approved changes with real-estate teams.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main-content">Skip to content</a>
        <div className="site-content">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
