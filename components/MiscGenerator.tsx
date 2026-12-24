"use client"

import { useEffect, useRef, useState } from "react"
import { Copy, Share2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { phoneCountries } from "@/data/phone-data"
import { copyTextToClipboard } from "@/lib/clipboard"
import { parseNumericDraft } from "@/lib/numeric-input"
import { randomUUID } from "@/lib/random"
import {
  DEFAULT_RANDOM_PASSWORD_OPTIONS,
  MAX_COUNT,
  RANDOM_PASSWORD_MAX_LENGTH,
  RANDOM_PASSWORD_MIN_LENGTH,
  buildMiscValues,
  clampPasswordLength,
  formatMiscRows,
  parseMiscUrlParams,
  syncShareUrl,
  type DataType,
  type ExportFormat,
  type NameGender,
  type OutputFormat,
  type PasswordSource,
  type RandomPasswordOptions,
} from "@/lib/misc-data"
import { useTranslation } from "@/hooks/useTranslation"
import {
  buildExportFilename,
  downloadTextFile,
  formatCsv,
  formatJson,
  type ExportRow,
} from "@/lib/export"

type Props = {
  onCopy: (message: string) => void
  language: "en" | "tr"
  /** Controlled data-type (hamburger menu deep-links). Uncontrolled when omitted. */
  selectedType?: DataType
  onSelectedTypeChange?: (type: DataType) => void
}

export function MiscGenerator({ onCopy, language, selectedType, onSelectedTypeChange }: Props) {
  const { t } = useTranslation(language)
  const [internalType, setInternalType] = useState<DataType>("fullName")
  // Controlled when the hamburger menu drives the selection; otherwise local state.
  const type = selectedType ?? internalType
  const setType = (next: DataType) => {
    setInternalType(next)
    onSelectedTypeChange?.(next)
  }
  const [count, setCount] = useState(1)
  // Raw input draft: clearing the field must not push 0/NaN into state.
  // Committed (clamped) on blur/Generate instead.
  const [countDraft, setCountDraft] = useState("1")
  const [format, setFormat] = useState<OutputFormat>("text")
  const [phoneCountryCode, setPhoneCountryCode] = useState(language === "tr" ? "TR" : "US")
  const [nameGender, setNameGender] = useState<NameGender>("all")
  const [exportFormat, setExportFormat] = useState<ExportFormat>("json")
  const [passwordSource, setPasswordSource] = useState<PasswordSource>("wordlist")
  const [randomPasswordOptions, setRandomPasswordOptions] = useState<RandomPasswordOptions>(
    DEFAULT_RANDOM_PASSWORD_OPTIONS,
  )
  // Raw length draft: clearing the field must not snap the value to the min.
  // Committed (clamped) on blur; valid keystrokes regenerate live.
  const [passwordLengthDraft, setPasswordLengthDraft] = useState(String(DEFAULT_RANDOM_PASSWORD_OPTIONS.length))
  const [exportRows, setExportRows] = useState<ExportRow[]>([])
  const [value, setValue] = useState("")

  // Keep the phone default aligned with the UI language until the user
  // picks a country explicitly (or opens a share link pinning one).
  const countryTouched = useRef(false)

  // Row ids/values need client-side randomness: populate after mount so the
  // SSR/prerender output stays deterministic and hydration matches.
  // A share link (`?type=email&count=10&country=TR`) restores the settings here.
  const didInit = useRef(false)
  useEffect(() => {
    const params = parseMiscUrlParams(window.location.search)
    // Controlled (hamburger menu) is the source of truth for the data type:
    // TabsContent unmounts inactive panels, so a menu deep-link remounts this
    // component — generating with the prop keeps display and rows consistent
    // even when the URL was cleaned by an intermediate tab switch.
    const effType = selectedType ?? params.type ?? "fullName"
    const effFormat = params.format ?? "text"
    const effCountry = params.phoneCountryCode ?? (language === "tr" ? "TR" : "US")
    const effGender = params.nameGender ?? "all"
    const effCount = params.count ?? 1
    if (selectedType === undefined) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setType(effType)
    }
    setFormat(effFormat)
    setPhoneCountryCode(effCountry)
    setNameGender(effGender)
    setCount(effCount)
    setCountDraft(String(effCount))
    if (params.phoneCountryCode) countryTouched.current = true
    const rows: ExportRow[] = buildMiscValues({
      type: effType,
      count: effCount,
      language,
      phoneCountryCode: effCountry,
      nameGender: effGender,
      passwordSource: "wordlist",
      randomPasswordOptions: DEFAULT_RANDOM_PASSWORD_OPTIONS,
    }).map((item) => ({ id: randomUUID(), value: item }))
    setExportRows(rows)
    setValue(formatMiscRows(rows, effFormat))
    didInit.current = true
    // Initial language only; later changes apply on the next generate.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Keep the phone default aligned with the UI language until the user
  // picks a country explicitly (or opens a share link pinning one).
  // Runs after the init effect above, which marks URL-pinned countries touched.
  useEffect(() => {
    if (!countryTouched.current) {
      setPhoneCountryCode(language === "tr" ? "TR" : "US")
    }
  }, [language])

  /** Normalize the count draft into state; returns the effective count. */
  const commitCount = (): number => {
    const parsed = parseNumericDraft(countDraft)
    if (parsed === null) {
      // Empty/invalid: keep editing, revert the field to the last good value.
      setCountDraft(String(count))
      return count
    }
    const safeCount = Math.min(MAX_COUNT, Math.max(1, Math.floor(parsed)))
    setCount(safeCount)
    setCountDraft(String(safeCount))
    return safeCount
  }

  const generate = (
    nextType = type,
    nextFormat = format,
    nextPhoneCountryCode = phoneCountryCode,
    nextNameGender = nameGender,
    nextPasswordSource = passwordSource,
    nextRandomPasswordOptions = randomPasswordOptions,
  ) => {
    const safeCount = commitCount()
    const values = buildMiscValues({
      type: nextType,
      count: safeCount,
      language,
      phoneCountryCode: nextPhoneCountryCode,
      nameGender: nextNameGender,
      passwordSource: nextPasswordSource,
      randomPasswordOptions: nextRandomPasswordOptions,
    })
    const rows: ExportRow[] = values.map((item) => ({ id: randomUUID(), value: item }))
    setExportRows(rows)
    setValue(formatMiscRows(rows, nextFormat))
    syncShareUrl({
      type: nextType,
      count: safeCount,
      format: nextFormat,
      phoneCountryCode: nextPhoneCountryCode,
      nameGender: nextNameGender,
    })
  }
  const copyValue = async () => {
    const ok = await copyTextToClipboard(value)
    onCopy(ok ? t("miscCopied") : t("copyFailed"))
  }
  const copyLine = async (line: string) => {
    const ok = await copyTextToClipboard(line)
    onCopy(ok ? t("miscCopied") : t("copyFailed"))
  }
  const shareLink = async () => {
    const ok = await copyTextToClipboard(window.location.href)
    onCopy(ok ? t("miscLinkCopied") : t("copyFailed"))
  }

  const reformat = (nextFormat: OutputFormat) => {
    setFormat(nextFormat)
    setValue(formatMiscRows(exportRows, nextFormat))
  }

  // Hamburger menu deep-link: regenerating when the parent picks a new type
  // mirrors the in-panel Select behavior (fresh values + shareable URL).
  // Skipped on mount — the init effect above already generated once.
  const prevExternalType = useRef(selectedType)
  useEffect(() => {
    if (selectedType === undefined || !didInit.current) return
    if (prevExternalType.current === selectedType) return
    prevExternalType.current = selectedType
    generate(selectedType, format, phoneCountryCode, nameGender, passwordSource, randomPasswordOptions)
    // Only the type drives this; other settings are read fresh via generate args.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedType])

  const exportFile = () => {
    const withId = exportFormat === "jsonWithId" || exportFormat === "csvWithId"
    const isJson = exportFormat === "json" || exportFormat === "jsonWithId"
    const ext = isJson ? "json" : "csv"
    const content = isJson ? formatJson(exportRows, withId) : formatCsv(exportRows, withId)
    downloadTextFile(
      buildExportFilename(`datafill-${type}-${exportRows.length}`, ext),
      content,
      isJson ? "application/json" : "text/csv",
    )
    onCopy(isJson ? t("miscExportedJson") : t("miscExportedCsv"))
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-lg border bg-muted/20 p-3 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm font-medium">
          <span>{t("miscCount")}</span>
          <input
            className="h-10 rounded-md border bg-background px-3 font-normal outline-none focus:ring-2 focus:ring-ring"
            type="number"
            inputMode="numeric"
            min={1}
            max={MAX_COUNT}
            step={1}
            value={countDraft}
            onChange={(event) => setCountDraft(event.target.value)}
            onBlur={() => {
              commitCount()
            }}
          />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">
          <span>{t("miscFormat")}</span>
          <Select value={format} onValueChange={(next) => {
        reformat(next as OutputFormat)
      }}>
            <SelectTrigger aria-label={t("miscFormat")}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="text">{t("miscPlainText")}</SelectItem>
              <SelectItem value="json">{t("miscJson")}</SelectItem>
              <SelectItem value="jsonWithId">{t("miscJsonWithId")}</SelectItem>
              <SelectItem value="csv">{t("miscCsv")}</SelectItem>
              <SelectItem value="csvWithId">{t("miscCsvWithId")}</SelectItem>
            </SelectContent>
          </Select>
        </label>
      </div>
      <Select value={type} onValueChange={(next) => {
        const nextType = next as DataType
        setType(nextType)
        generate(nextType, format)
      }}>
        <SelectTrigger aria-label={t("miscSelectDataType")}>
          <SelectValue placeholder={t("miscSelectDataType")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="fullName">{t("miscFullName")}</SelectItem>
          <SelectItem value="email">{t("miscEmail")}</SelectItem>
          <SelectItem value="address">{t("miscAddress")}</SelectItem>
          <SelectItem value="password">{t("miscPassword")}</SelectItem>
          <SelectItem value="phone">{t("miscPhone")}</SelectItem>
          <SelectItem value="uuid">{t("miscUuid")}</SelectItem>
          <SelectItem value="date">{t("miscDate")}</SelectItem>
          <SelectItem value="tckn">{t("miscTckn")}</SelectItem>
          <SelectItem value="iban">{t("miscIban")}</SelectItem>
          <SelectItem value="vkn">{t("miscVkn")}</SelectItem>
          <SelectItem value="plate">{t("miscPlate")}</SelectItem>
          <SelectItem value="username">{t("miscUsername")}</SelectItem>
          <SelectItem value="company">{t("miscCompany")}</SelectItem>
          <SelectItem value="jobTitle">{t("miscJobTitle")}</SelectItem>
          <SelectItem value="creditCard">{t("miscCreditCard")}</SelectItem>
          <SelectItem value="slug">{t("miscSlug")}</SelectItem>
          <SelectItem value="color">{t("miscColor")}</SelectItem>
          <SelectItem value="ipv4">{t("miscIpv4")}</SelectItem>
          <SelectItem value="ipv6">{t("miscIpv6")}</SelectItem>
          <SelectItem value="mac">{t("miscMac")}</SelectItem>
          <SelectItem value="coordinates">{t("miscCoordinates")}</SelectItem>
          <SelectItem value="hash">{t("miscHash")}</SelectItem>
          <SelectItem value="barcode">{t("miscBarcode")}</SelectItem>
          <SelectItem value="boolean">{t("miscBoolean")}</SelectItem>
          <SelectItem value="sentence">{t("miscSentence")}</SelectItem>
          <SelectItem value="paragraph">{t("miscParagraph")}</SelectItem>
        </SelectContent>
      </Select>
      {type === "fullName" && (
        <label className="grid gap-1.5 text-sm font-medium">
          <span>{t("miscGender")}</span>
          <Select value={nameGender} onValueChange={(next) => {
            const nextGender = next as NameGender
            setNameGender(nextGender)
            generate("fullName", format, phoneCountryCode, nextGender)
          }}>
            <SelectTrigger aria-label={t("miscGender")}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="male">{t("miscMan")}</SelectItem>
              <SelectItem value="female">{t("miscWoman")}</SelectItem>
              <SelectItem value="all">{t("miscAll")}</SelectItem>
            </SelectContent>
          </Select>
        </label>
      )}
      {type === "password" && (
        <div className="grid gap-3 rounded-lg border bg-muted/20 p-3">
          <label className="grid gap-1.5 text-sm font-medium">
            <span>{t("miscPasswordSource")}</span>
            <Select value={passwordSource} onValueChange={(next) => {
              const nextSource = next as PasswordSource
              setPasswordSource(nextSource)
              generate("password", format, phoneCountryCode, nameGender, nextSource, randomPasswordOptions)
            }}>
              <SelectTrigger aria-label={t("miscPasswordSource")}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="wordlist">{t("miscWordlist")}</SelectItem>
                <SelectItem value="random">{t("miscFullyRandom")}</SelectItem>
              </SelectContent>
            </Select>
          </label>
          {passwordSource === "random" && (
            <>
              <label className="grid gap-1.5 text-sm font-medium">
                <span>{t("miscPasswordLength")}</span>
                <input
                  className="h-10 rounded-md border bg-background px-3 font-normal outline-none focus:ring-2 focus:ring-ring"
                  type="number"
                  inputMode="numeric"
                  min={RANDOM_PASSWORD_MIN_LENGTH}
                  max={RANDOM_PASSWORD_MAX_LENGTH}
                  step={1}
                  value={passwordLengthDraft}
                  aria-label={t("miscPasswordLength")}
                  onChange={(event) => {
                    const raw = event.target.value
                    setPasswordLengthDraft(raw)
                    const parsed = parseNumericDraft(raw)
                    if (parsed === null) return // Empty/partial: keep editing.
                    const nextOptions = {
                      ...randomPasswordOptions,
                      length: clampPasswordLength(parsed),
                    }
                    setRandomPasswordOptions(nextOptions)
                    generate("password", format, phoneCountryCode, nameGender, "random", nextOptions)
                  }}
                  onBlur={() => {
                    const parsed = parseNumericDraft(passwordLengthDraft)
                    if (parsed === null) {
                      setPasswordLengthDraft(String(randomPasswordOptions.length))
                      return
                    }
                    const nextOptions = {
                      ...randomPasswordOptions,
                      length: clampPasswordLength(parsed),
                    }
                    setRandomPasswordOptions(nextOptions)
                    setPasswordLengthDraft(String(nextOptions.length))
                  }}
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { key: "lowercase" as const, label: t("miscLowercase") },
                    { key: "uppercase" as const, label: t("miscUppercase") },
                    { key: "digits" as const, label: t("miscDigits") },
                    { key: "symbols" as const, label: t("miscSymbols") },
                  ]
                ).map((option) => (
                  <label key={option.key} className="flex items-center gap-2 text-sm font-normal">
                    <Checkbox
                      checked={randomPasswordOptions[option.key]}
                      aria-label={option.label}
                      onCheckedChange={(checked) => {
                        const nextOptions = { ...randomPasswordOptions, [option.key]: checked === true }
                        // Keep at least one charset enabled.
                        if (!nextOptions.lowercase && !nextOptions.uppercase && !nextOptions.digits && !nextOptions.symbols) {
                          nextOptions[option.key] = true
                          return
                        }
                        setRandomPasswordOptions(nextOptions)
                        generate("password", format, phoneCountryCode, nameGender, "random", nextOptions)
                      }}
                    />
                    <span aria-hidden="true">{option.label}</span>
                  </label>
                ))}
              </div>
            </>
          )}
        </div>
      )}
      {type === "phone" && (
        <label className="grid gap-1.5 text-sm font-medium">
          <span>{t("miscCountry")}</span>
          <Select value={phoneCountryCode} onValueChange={(next) => {
            countryTouched.current = true
            setPhoneCountryCode(next)
            generate("phone", format, next)
          }}>
            <SelectTrigger aria-label={t("miscCountry")}><SelectValue /></SelectTrigger>
            <SelectContent>
              {phoneCountries.map((c) => (
                <SelectItem key={c.code} value={c.code}>
                  {c.name} ({c.phoneCode})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
      )}
      {format === "text" ? (
        <>
          <span className="sr-only" role="status">{t("miscResultsCount", { count: exportRows.length })}</span>
          <ul className="max-h-[400px] space-y-1 overflow-auto rounded-md border bg-muted/30 px-3 py-2 font-mono text-sm" aria-live="polite" aria-label={t("miscResults")}>
          {exportRows.map((row, index) => (
            <li key={row.id} className="flex items-center justify-between gap-2">
              <span className="flex min-w-0 items-center gap-2">
                {type === "color" && (
                  <span
                    role="img"
                    aria-label={row.value}
                    className="h-5 w-5 shrink-0 rounded-sm border border-border shadow-sm"
                    style={{ backgroundColor: row.value }}
                    title={row.value}
                  />
                )}
                <span className="whitespace-pre-wrap break-all">{row.value}</span>
              </span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0"
                aria-label={`${t("miscCopyLine")} ${index + 1}`}
                onClick={() => copyLine(row.value)}
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
              {index < exportRows.length - 1 ? "\n" : null}
            </li>
          ))}
          </ul>
        </>
      ) : (
        <pre className="max-h-[400px] overflow-auto rounded-md border bg-muted/30 px-3 py-2 font-mono text-sm whitespace-pre-wrap break-all" aria-live="polite" aria-label={t("miscResults")}>{value}</pre>
      )}
      <div className="flex gap-2">
        <Button type="button" onClick={() => generate()}>{t("miscGenerate")}</Button>
        <Button type="button" variant="outline" onClick={copyValue}>{t("miscCopy")}</Button>
        <Button type="button" variant="outline" onClick={shareLink}>
          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
          {t("miscShare")}
        </Button>
      </div>
      <div className="grid gap-3 rounded-lg border bg-muted/20 p-3 sm:grid-cols-[1fr_auto] sm:items-end">
        <label className="grid gap-1.5 text-sm font-medium">
          <span>{t("miscExportFormat")}</span>
          <Select value={exportFormat} onValueChange={(next) => setExportFormat(next as ExportFormat)}>
            <SelectTrigger aria-label={t("miscExportFormat")}><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="json">{t("miscJson")}</SelectItem>
              <SelectItem value="jsonWithId">{t("miscJsonWithId")}</SelectItem>
              <SelectItem value="csv">{t("miscCsv")}</SelectItem>
              <SelectItem value="csvWithId">{t("miscCsvWithId")}</SelectItem>
            </SelectContent>
          </Select>
        </label>
        <Button type="button" variant="outline" onClick={exportFile}>{t("miscExport")}</Button>
      </div>
    </div>
  )
}

