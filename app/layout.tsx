import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { AnalyticsTracker } from "@/components/analytics-tracker";
import { AnalyticsUnlock } from "@/components/analytics-unlock";
import { AdminProvider } from "@/components/admin-provider";

// Modern, friendly sans for body text
const geistSans = Plus_Jakarta_Sans({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// Clean mono for code snippets
const geistMono = JetBrains_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Distinct display font for headings
const displayFont = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
});

// Public share cards should resolve on the custom domain, even on Vercel.
const site = new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://tristanyi.com");
const title = "Tristan Yi · CS at Duke";
const description = "My software projects, photography, travels, and what I’m listening to.";
const shareImage = {
  url: new URL("/tristan-yi-night.png", site),
  alt: "Tristan Yi, CS at Duke and software engineer, under a red moon above Duke Chapel.",
  width: 1200,
  height: 630,
  type: "image/png",
};

export const metadata: Metadata = {
  metadataBase: site,
  title: "Tristan Yi's Portfolio",
  description: "Personal website of Tristan Yi - Computer Science and Statistics student at Duke University",
  icons: {
    icon: [{ url: "/icon.png", type: "image/png", sizes: "512x512" }],
    shortcut: "/icon.png",
    apple: [{ url: "/apple-icon.png", sizes: "512x512", type: "image/png" }],
  },
  openGraph: {
    title,
    description,
    url: site,
    siteName: "Tristan Yi",
    images: [shareImage],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [shareImage],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  userScalable: true,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} ${displayFont.variable} antialiased`}
      >
        <div className="mesh-gradient-bg hidden md:block" />
        <Providers>
          <AnalyticsTracker />
          <AnalyticsUnlock />
          <AdminProvider>
            {children}
          </AdminProvider>
        </Providers>
      </body>
    </html>
  );
}
