import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { LandingPageView } from "@/components/LandingPageView"
import { LANDING_PAGES, findLandingPage, landingMetadata } from "@/lib/pages"

type Params = { tool: string }

export const dynamicParams = false

export function generateStaticParams(): Params[] {
  return LANDING_PAGES.filter((page) => page.lang === "en").map((page) => ({ tool: page.path }))
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const page = findLandingPage((await params).tool)
  return page ? landingMetadata(page) : {}
}

export default async function ToolPage({ params }: { params: Promise<Params> }) {
  const page = findLandingPage((await params).tool)
  if (!page || page.lang !== "en") notFound()
  return <LandingPageView page={page} />
}
