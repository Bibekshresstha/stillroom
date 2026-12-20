import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import localFont from "next/font/local";
import { CartProvider } from "@/components/cart/cart-context";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { DemoBanner } from "@/components/layout/demo-banner";
import { MotionRoot } from "@/components/motion/motion-root";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getCart } from "@/lib/shopify/cart";
import { OG_BASE, SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, siteUrl } from "@/lib/site";
import "./globals.css";

/**
 * Fraunces, self-hosted as a 32 KB instance: SOFT pinned at 100, weight
 * pinned at 360 (the only weight the design uses), Latin subset, optical
 * size still variable. The Google Fonts build with opsz + SOFT is 120 KB.
 * Built with fontTools; see README "Fonts". License: ./fonts/Fraunces-OFL.txt
 */
const fraunces = localFont({
  src: "./fonts/Fraunces-stillroom.woff2",
  variable: "--font-fraunces",
  weight: "360",
  style: "normal",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: {
    default: `${SITE_NAME}: ${SITE_TAGLINE}`,
    template: `%s | ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    ...OG_BASE,
    title: `${SITE_NAME}: ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    url: "/",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: "#f4f1eb",
  colorScheme: "light",
};

/**
 * Runs before first paint. Adds html.motion only when motion is allowed, so
 * pre-animation states (hero doors, hidden headline) never exist without JS
 * or with reduced motion. If the motion code hasn't started within 1.6 s,
 * html.motion-late lets CSS show the headline without it.
 */
const MOTION_BOOT = `(function(){try{var d=document.documentElement;if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;d.classList.add("motion");setTimeout(function(){if(!window.__stillroomMotion)d.classList.add("motion-late")},1600)}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  // Not awaited: the cart streams into the header and drawer without
  // holding back the static shell.
  const cartPromise = getCart();

  return (
    // suppressHydrationWarning: MOTION_BOOT adds classes to <html> before hydration.
    <html lang="en" className={`${fraunces.variable} ${geist.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: MOTION_BOOT }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        {/* Every product photo comes from Shopify's CDN; React hoists this into <head>. */}
        <link rel="preconnect" href="https://cdn.shopify.com" />
        <a
          href="#main"
          className="sr-only z-50 bg-ink px-4 py-3 text-paper focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          Skip to content
        </a>
        <DemoBanner />
        <CartProvider cartPromise={cartPromise}>
          <SiteHeader />
          <main id="main" tabIndex={-1} className="flex-1 outline-none">
            {children}
          </main>
          <SiteFooter />
          <CartDrawer />
        </CartProvider>
        <MotionRoot />
      </body>
    </html>
  );
}
