import type { Metadata, Viewport } from "next";
import { Sora, Fraunces } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { MotionProvider } from "@/components/motion/motion-provider";
import { PageTransition } from "@/components/motion/page-transition";
import { CompareProvider } from "@/components/compare/compare-context";
import { CompareBar } from "@/components/compare/compare-bar";
import { AssistantPanel } from "@/components/assistant/assistant-panel";
import { ThemeScript } from "@/components/theme/theme-script";

const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["opsz"],
});

const title = "AI Real Estate — Inteligencia de inversión inmobiliaria";
const description =
  "Explora propiedades en México con rentabilidad, comparables de zona y un asistente de IA que explica cada número. Invierte con datos, no con intuición.";

export const viewport: Viewport = {
  width: "device-width",
  // Next adds initial-scale=1 by default; undefined removes it so the tag is only width=device-width.
  initialScale: undefined,
  // Lets the page use the whole screen on notched iPhones; globals.css keeps content clear of the notch.
  viewportFit: "cover",
};

// Vercel sets VERCEL_PROJECT_PRODUCTION_URL by itself (without https://), so link previews work there unconfigured.
// `||`, not `??`: an empty NEXT_PUBLIC_SITE_URL= (as copied from .env.example) must fall back too.
const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || (vercelHost ? `https://${vercelHost}` : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title,
  description,
  openGraph: {
    title,
    description,
    siteName: "AI Real Estate",
    locale: "es_MX",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // ThemeScript adds .dark to <html> before hydration, so its class differs from the server's on purpose.
    <html
      lang="es-MX"
      className={`${sora.variable} ${fraunces.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <ThemeScript />
        <MotionProvider>
          <CompareProvider>
            <Navbar />
            <main className="flex-1">
              <PageTransition>{children}</PageTransition>
            </main>
            <Footer />
            <CompareBar />
            <AssistantPanel />
          </CompareProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
