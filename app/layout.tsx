import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "@/styles/globals.css";
import { basePath } from "@/lib/base-path";
import { siteUrl } from "@/lib/site";
import { HOME_DESCRIPTION, HOME_TITLE, OG_IMAGE } from "@/lib/pages";
import { ThemeProvider } from "@/components/theme-provider";

const inter = Inter({ subsets: ["latin", "latin-ext"] });

const brand = "DataFill";
const title = HOME_TITLE;
const description = HOME_DESCRIPTION;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: title,
    template: `%s | ${brand}`,
  },
  description,
  keywords: [
    "lorem ipsum generator",
    "word counter",
    "character counter",
    "text tools",
    "case converter",
    "fake data generator",
    "fake name generator",
    "email generator",
    "password generator",
    "address generator",
    "phone number generator",
  ],
  authors: [{ name: brand }],
  creator: brand,
  publisher: brand,
  category: "technology",
  applicationName: brand,
  appleWebApp: {
    capable: true,
    title: brand,
    statusBarStyle: "default",
  },
  formatDetection: {
    telephone: false,
  },
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: [
      { url: `${basePath}/favicon.ico`, sizes: "48x48" },
      { url: `${basePath}/icon.svg`, type: "image/svg+xml" },
    ],
    apple: [{ url: `${basePath}/apple-icon.png`, sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    type: "website",
    siteName: brand,
    locale: "en_US",
    alternateLocale: ["tr_TR"],
    url: "/",
    title,
    description,
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    images: [OG_IMAGE.url],
  },
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#DDDAD0" },
    { media: "(prefers-color-scheme: dark)", color: "#202329" },
  ],
};

// GitHub Pages cannot send headers, so the policy ships as a <meta> tag.
// 'unsafe-inline' is required by Next's inline hydration and theme scripts.
// Production only: the dev server relies on eval for hot reloading.
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning className="bg-background">
      <head>
        {process.env.NODE_ENV === "production" && (
          <meta httpEquiv="Content-Security-Policy" content={contentSecurityPolicy} />
        )}
      </head>
      <body className={inter.className}>
        <noscript>
          <p className="p-4 text-center text-sm">
            DataFill runs entirely in your browser and needs JavaScript to work.
            Please enable JavaScript and reload the page.
          </p>
        </noscript>
        <ThemeProvider>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
        >
          Skip to main content
        </a>
        <main
          id="main-content"
          tabIndex={-1}
          className="flex min-h-screen flex-col items-center justify-center p-4 outline-none sm:p-8"
        >
          {children}
        </main>
        </ThemeProvider>
      </body>
    </html>
  );
}
