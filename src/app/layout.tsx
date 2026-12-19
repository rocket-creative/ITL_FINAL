import type { Metadata } from "next";
import Script from "next/script";
import { Poppins } from "next/font/google";
import "./globals.css";
import { AllPixels } from "@/components/analytics";
import { Analytics } from "@vercel/analytics/next";
import { CommercialCTATracker } from "@/components/UXUIDC";
import BuildAwarenessBanner from "@/components/UXUIDC/BuildAwarenessBanner";
import { BannerVisibilityProvider } from "@/components/UXUIDC/BannerVisibilityContext";
import { quoteRoutingMode } from "@/lib/catalog/quoteRoutingPolicy";
import { ROOT_CATALOG_FIRST_META } from "@/lib/seo";
import { organizationNode, webSiteNode } from "@/lib/seo/organization";

// Only load Vercel Analytics on Vercel (avoids 404 and MIME errors on localhost)
const isVercel = Boolean(process.env.NEXT_PUBLIC_VERCEL_ENV);

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  display: "swap",
  preload: true,
  adjustFontFallback: true,
});

const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || '';
const GOOGLE_ADS_ID = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID || '';
const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID || '';

export const metadata: Metadata = {
  title: {
    default: `${ROOT_CATALOG_FIRST_META.title} | ingenious targeting laboratory`,
    template: "%s | ingenious targeting laboratory"
  },
  description: ROOT_CATALOG_FIRST_META.description,
  keywords: undefined, // Explicitly not using keywords per instructions
  authors: [{ name: "Ingenious targeting laboratory" }],
  creator: "Ingenious targeting laboratory",
  publisher: "Ingenious targeting laboratory",
  robots: {
    index: true,
    follow: true,
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://www.genetargeting.com",
    siteName: "Ingenious targeting laboratory",
    title: `${ROOT_CATALOG_FIRST_META.title} | ingenious targeting laboratory`,
    description: ROOT_CATALOG_FIRST_META.description,
    images: [
      {
        url: "https://www.genetargeting.com/api/og?line1=Mouse%20Model%20Generation%20%26%20Catalog&line2=Generate%20Models%20%7C%20Study%20Ready%20Catalog&line3=2%2C800%2B%20Projects%20%7C%20800%2B%20Publications",
        width: 1200,
        height: 630,
        alt: "Mouse Model Generation and Catalog | ingenious targeting laboratory",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${ROOT_CATALOG_FIRST_META.title} | ingenious targeting laboratory`,
    description: ROOT_CATALOG_FIRST_META.description,
    images: ["https://www.genetargeting.com/api/og?line1=Mouse%20Model%20Generation%20%26%20Catalog&line2=Generate%20Models%20%7C%20Study%20Ready%20Catalog&line3=2%2C800%2B%20Projects%20%7C%20800%2B%20Publications"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Staging routing uses fictional contacts: keep analytics and HubSpot tracking
  // (including HubSpot collected forms) off so nothing reaches live systems.
  const loadTracking = quoteRoutingMode() !== "staging";
  return (
    <html lang="en" className={poppins.variable} suppressHydrationWarning>
      <head>
        {/* Resource hints for critical third-party origins */}
        <link rel="dns-prefetch" href="https://www.googletagmanager.com" />
        <link rel="dns-prefetch" href="https://js.hsforms.net" />
        <link rel="dns-prefetch" href="https://js.hs-scripts.com" />
        {/*
          Sitewide identity graph. This is the only place the full Organization
          and WebSite nodes are emitted; pages reference them by @id through
          organizationRef / organizationProviderNode.
        */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@graph': [organizationNode, webSiteNode],
            }),
          }}
        />
        {/* Google Tag Manager - container loader. Must initialize dataLayer before gtag.js
            so any early dataLayer.push calls are queued for the GTM container. */}
        {loadTracking && GTM_ID && (
          <Script
            id="gtm-loader"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');`,
            }}
          />
        )}
        {/* Google tag (gtag.js) - single loader for GA4 + Google Ads */}
        {loadTracking && (GA_MEASUREMENT_ID || GOOGLE_ADS_ID) && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID || GOOGLE_ADS_ID}`}
              strategy="afterInteractive"
            />
            <Script
              id="google-tag"
              strategy="afterInteractive"
              dangerouslySetInnerHTML={{
                __html: `
                  window.dataLayer = window.dataLayer || [];
                  function gtag(){dataLayer.push(arguments);}
                  gtag('js', new Date());
                  ${GA_MEASUREMENT_ID ? `gtag('config', '${GA_MEASUREMENT_ID}');` : ''}
                  ${GOOGLE_ADS_ID ? `gtag('config', '${GOOGLE_ADS_ID}');` : ''}
                `,
              }}
            />
          </>
        )}
      </head>
      <body className="antialiased">
        {/* GTM noscript fallback - required by GTM install spec */}
        {loadTracking && GTM_ID && (
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
              height="0"
              width="0"
              style={{ display: 'none', visibility: 'hidden' }}
            />
          </noscript>
        )}
        {/* Additional Tracking Pixels: HubSpot, etc */}
        {loadTracking && <AllPixels />}
        {loadTracking && isVercel ? <Analytics /> : null}
        {/* Funnel attribution: cta_click via the existing gtag.js tag */}
        {loadTracking && <CommercialCTATracker />}

        {/* Skip to main content link for accessibility */}
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <BannerVisibilityProvider>
          <BuildAwarenessBanner />
          {children}
        </BannerVisibilityProvider>
      </body>
    </html>
  );
}
