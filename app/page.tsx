import type { Metadata } from "next";
import DataFillUI from "@/components/DataFillUI";
import { HOME_LANGUAGES } from "@/lib/pages";
import { aboutFaqs } from "@/lib/about";
import { siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
    languages: HOME_LANGUAGES,
  },
};

const webAppJsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "DataFill",
  url: `${siteUrl}/`,
  applicationCategory: "UtilitiesApplication",
  operatingSystem: "Any",
  browserRequirements: "Requires JavaScript",
  inLanguage: ["en", "tr"],
  description:
    "Free online text toolkit: lorem ipsum generator, character and word counter, case converter, password generator, and fake name, email, address and phone data.",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
};

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: aboutFaqs.map((faq) => ({
    "@type": "Question",
    name: faq.question,
    acceptedAnswer: {
      "@type": "Answer",
      text: faq.answer,
    },
  })),
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webAppJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <h1 className="sr-only">
        DataFill – Free Lorem Ipsum Generator, Word Counter &amp; Fake Data
        Tools
      </h1>

      <DataFillUI />
    </>
  );
}
