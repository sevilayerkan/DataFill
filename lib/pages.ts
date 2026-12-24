import type { Metadata } from "next"
import type { Language } from "@/hooks/useTranslation"
import type { MainTab } from "@/components/AppMenu"
import type { DataType as MiscDataType } from "@/components/MiscGenerator"
import type { ToolId } from "@/lib/text-tools"

/**
 * Statically exported landing pages. Each one opens DataFill on a specific
 * tool with its own title / description / canonical URL, so search engines can
 * index "word counter", "password generator", ... as separate pages.
 *
 * `path` has no leading/trailing slash ("" = language home). `alternate` links
 * the same tool in the other language (emitted as hreflang).
 */
export interface LandingPage {
  path: string
  lang: Language
  title: string
  description: string
  tab: MainTab
  miscType?: MiscDataType
  tool?: ToolId
  alternate?: string
}

export const HOME_TITLE = "DataFill – Free Lorem Ipsum Generator, Word Counter & Fake Data Tools"
export const HOME_DESCRIPTION =
  "Free online text toolkit: lorem ipsum generator, character & word counter, case converter, password generator, and fake name, email, address & phone data. No sign-up, works in English and Turkish."

export const LANDING_PAGES: readonly LandingPage[] = [
  // English tool pages
  {
    path: "word-counter",
    lang: "en",
    title: "Word & Character Counter",
    description: "Count characters, words and lines instantly. Free online word counter that runs in your browser — your text never leaves your device.",
    tab: "counter",
    alternate: "tr/kelime-sayaci",
  },
  {
    path: "case-converter",
    lang: "en",
    title: "Case Converter – Upper, Lower, Title Case & Slug",
    description: "Convert text to UPPERCASE, lowercase, Title Case or a URL slug in one click. Free, no sign-up, works offline in your browser.",
    tab: "tools",
    tool: "case",
  },
  {
    path: "text-diff",
    lang: "en",
    title: "Text Diff – Compare Two Texts Online",
    description: "Compare two versions of a text and see what changed, line by line. Free online diff checker that runs locally in your browser.",
    tab: "tools",
    tool: "diff",
  },
  {
    path: "base64-encode-decode",
    lang: "en",
    title: "Base64 Encode & Decode",
    description: "Encode text to Base64 or decode Base64 back to text, with full Unicode support. Free and private: nothing is uploaded.",
    tab: "tools",
    tool: "b64",
  },
  {
    path: "password-generator",
    lang: "en",
    title: "Secure Password Generator",
    description: "Generate strong random passwords or memorable word-based passphrases with cryptographically secure randomness. Free, private, no sign-up.",
    tab: "misc",
    miscType: "password",
    alternate: "tr/sifre-olusturucu",
  },
  {
    path: "fake-name-generator",
    lang: "en",
    title: "Fake Name Generator",
    description: "Generate random fake full names for test data and mockups, with male / female options. Export as text, JSON or CSV.",
    tab: "misc",
    miscType: "fullName",
    alternate: "tr/isim-uretici",
  },
  {
    path: "email-generator",
    lang: "en",
    title: "Fake Email Generator",
    description: "Generate random fake email addresses for testing forms, databases and demos. Export as text, JSON or CSV.",
    tab: "misc",
    miscType: "email",
  },
  {
    path: "address-generator",
    lang: "en",
    title: "Fake Address Generator",
    description: "Generate random fake street addresses for test data and UI mockups. Export as text, JSON or CSV.",
    tab: "misc",
    miscType: "address",
  },
  {
    path: "phone-number-generator",
    lang: "en",
    title: "Fake Phone Number Generator",
    description: "Generate random fake phone numbers in country-specific formats for testing. Export as text, JSON or CSV.",
    tab: "misc",
    miscType: "phone",
  },
  {
    path: "uuid-generator",
    lang: "en",
    title: "UUID v4 Generator",
    description: "Generate random UUID v4 identifiers in bulk using secure browser randomness. Copy or export as JSON / CSV.",
    tab: "misc",
    miscType: "uuid",
  },
  {
    path: "dataset-builder",
    lang: "en",
    title: "Test Dataset Builder – JSON, CSV & SQL",
    description: "Build fake test datasets with names, emails, addresses and more, then export as JSON, CSV or SQL inserts. Free and runs in your browser.",
    tab: "dataset",
  },

  // Turkish pages
  {
    path: "tr",
    lang: "tr",
    title: "DataFill – Ücretsiz Lorem Ipsum, Karakter Sayacı ve Sahte Veri Araçları",
    description: "Ücretsiz çevrimiçi metin araçları: lorem ipsum üretici, karakter ve kelime sayacı, büyük/küçük harf dönüştürücü, şifre oluşturucu ve sahte isim, e-posta, adres, telefon verisi. Üyelik gerekmez.",
    tab: "generate",
    alternate: "",
  },
  {
    path: "tr/kelime-sayaci",
    lang: "tr",
    title: "Kelime ve Karakter Sayacı",
    description: "Metninizdeki karakter, kelime ve satır sayısını anında öğrenin. Ücretsiz, tarayıcıda çalışır; metniniz cihazınızdan çıkmaz.",
    tab: "counter",
    alternate: "word-counter",
  },
  {
    path: "tr/sifre-olusturucu",
    lang: "tr",
    title: "Güçlü Şifre Oluşturucu",
    description: "Kriptografik olarak güvenli rastgele şifreler veya akılda kalıcı kelime tabanlı parolalar oluşturun. Ücretsiz ve gizli.",
    tab: "misc",
    miscType: "password",
    alternate: "password-generator",
  },
  {
    path: "tr/isim-uretici",
    lang: "tr",
    title: "Rastgele İsim Üretici",
    description: "Test verisi ve tasarım taslakları için rastgele Türkçe ad soyad üretin. Metin, JSON veya CSV olarak dışa aktarın.",
    tab: "misc",
    miscType: "fullName",
    alternate: "fake-name-generator",
  },
  {
    path: "tr/tc-kimlik-no-uretici",
    lang: "tr",
    title: "Test Amaçlı TC Kimlik No Üretici",
    description: "Algoritmaya uygun, test amaçlı rastgele TC kimlik numaraları üretin. Yazılım testleri ve form doğrulama için ücretsiz.",
    tab: "misc",
    miscType: "tckn",
  },
  {
    path: "tr/iban-uretici",
    lang: "tr",
    title: "Test Amaçlı IBAN Üretici",
    description: "Kontrol basamağı geçerli, test amaçlı rastgele TR IBAN numaraları üretin. Yazılım testleri için ücretsiz.",
    tab: "misc",
    miscType: "iban",
  },
  {
    path: "tr/vergi-no-uretici",
    lang: "tr",
    title: "Test Amaçlı Vergi Kimlik No (VKN) Üretici",
    description: "Test amaçlı rastgele 10 haneli vergi kimlik numaraları üretin. Yazılım testleri, form doldurma ve demo verisi için ücretsiz.",
    tab: "misc",
    miscType: "vkn",
  },
]

/**
 * Social preview image (public/og.png). The path is resolved against
 * `metadataBase` (siteUrl, which already includes the base path).
 */
export const OG_IMAGE = { url: "/og.png", width: 1200, height: 630, alt: HOME_TITLE } as const

/** `"word-counter"` → `"/word-counter/"`, `""` → `"/"` (matches `trailingSlash: true`). */
export function pagePath(path: string): string {
  return path ? `/${path}/` : "/"
}

export function findLandingPage(path: string): LandingPage | undefined {
  return LANDING_PAGES.find((page) => page.path === path)
}

/** English home ↔ Turkish home hreflang pair. */
export const HOME_LANGUAGES = { en: "/", tr: "/tr/", "x-default": "/" } as const

/** Page-level metadata. Shared fields (icons, OG image, robots) come from the root layout. */
export function landingMetadata(page: LandingPage): Metadata {
  const url = pagePath(page.path)
  const languages: Record<string, string> = { [page.lang]: url }
  if (page.alternate !== undefined) {
    const other = page.lang === "en" ? "tr" : "en"
    languages[other] = pagePath(page.alternate)
    languages["x-default"] = page.lang === "en" ? url : pagePath(page.alternate)
  }
  // The Turkish home is a full title already; tool pages get the "| DataFill" template.
  const title = page.path === "tr" ? { absolute: page.title } : page.title
  return {
    title,
    description: page.description,
    alternates: { canonical: url, languages },
    openGraph: {
      type: "website",
      siteName: "DataFill",
      locale: page.lang === "tr" ? "tr_TR" : "en_US",
      url,
      title: page.title,
      description: page.description,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: page.title,
      description: page.description,
      images: [OG_IMAGE.url],
    },
  }
}
