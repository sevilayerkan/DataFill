import type { Metadata } from "next"
import { LandingPageView } from "@/components/LandingPageView"
import { findLandingPage, landingMetadata, type LandingPage } from "@/lib/pages"

const page = findLandingPage("tr") as LandingPage

export const metadata: Metadata = landingMetadata(page)

export default function TrHome() {
  return <LandingPageView page={page} />
}
