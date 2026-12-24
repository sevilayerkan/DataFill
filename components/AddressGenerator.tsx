"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { randomInt } from "@/lib/random"
import { useTranslation } from "@/hooks/useTranslation"
import { copyTextToClipboard } from "@/lib/clipboard"
import { addressData as enAddressData } from "@/data/en/address-data"
import { addressData as trAddressData } from "@/data/tr/address-data"

interface AddressGeneratorProps {
  language: "en" | "tr"
  onCopy: (message: string) => void
}

export function AddressGenerator({ language, onCopy }: AddressGeneratorProps) {
  const { t } = useTranslation(language)
  const [address, setAddress] = useState("")

  const generateAddress = () => {
    try {
      if (language === "tr") {
        const fullAddresses = (trAddressData as { fullAddresses?: string[] }).fullAddresses
        if (fullAddresses && fullAddresses.length > 0) {
          const picked = fullAddresses[randomInt(fullAddresses.length)]
          setAddress(picked)
          return
        }

        // Fallback: JSON boşsa parça parça Türkçe formatında üret
        const { streets, cities } = trAddressData
        const districts = (trAddressData as { districts?: string[] }).districts ?? cities
        const number = randomInt(200) + 1
        const street = streets[randomInt(streets.length)]
        const district = districts[randomInt(districts.length)]
        const city = cities[randomInt(cities.length)]
        setAddress(`${street} No: ${number}, ${district}, ${city}`)
        return
      }

      const { streets, cities, states } = enAddressData

      const number = randomInt(1000) + 1
      const street = streets[randomInt(streets.length)]
      const city = cities[randomInt(cities.length)]
      const state = states[randomInt(states.length)]
      const zip = randomInt(90000) + 10000

      setAddress(`${number} ${street}\n${city}, ${state} ${zip}`)
    } catch (error) {
      console.error("Error generating address:", error)
      onCopy("Error generating address")
    }
  }

  const copyToClipboard = async () => {
    if (address) {
      const ok = await copyTextToClipboard(address)
      onCopy(t(ok ? "addressCopied" : "copyFailed"))
    } else {
      onCopy(t("noAddressToCopy"))
    }
  }

  return (
    <div className="space-y-4">
      <Button onClick={generateAddress} className="w-full">
        {t("generateAddress")}
      </Button>
      <label htmlFor="generated-address" className="sr-only">{t("address")}</label>
      <Textarea id="generated-address" value={address} readOnly aria-label={t("address")} className="h-24" />
      <Button variant="outline" className="w-full bg-transparent" onClick={copyToClipboard}>
        {t("copyToClipboard")}
      </Button>
    </div>
  )
}
