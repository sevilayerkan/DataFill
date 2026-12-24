import DataFillUI from "@/components/DataFillUI"
import { pagePath, type LandingPage } from "@/lib/pages"
import { siteUrl } from "@/lib/site"

/** Server shell for a landing page: JSON-LD, page H1 and the app opened on the page's tool. */
export function LandingPageView({ page }: { page: LandingPage }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: page.title,
    url: `${siteUrl}${pagePath(page.path)}`,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript",
    inLanguage: page.lang,
    description: page.description,
    isPartOf: { "@type": "WebSite", name: "DataFill", url: `${siteUrl}/` },
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <h1 className="sr-only">{page.title}</h1>
      <DataFillUI
        initialLanguage={page.lang}
        initialTab={page.tab}
        initialMiscType={page.miscType}
        initialTool={page.tool}
      />
    </>
  )
}
