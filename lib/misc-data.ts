/**
 * Pure fake-data logic behind the Misc generator and the dataset builder:
 * types, value pools, generators, share-URL helpers and output formatting.
 * No React here, so it can be unit-tested and reused without the UI.
 */
import { nameData as enNameData } from "@/data/en/name-data"
import { nameData as trNameData } from "@/data/tr/name-data"
import { passwordData as enPasswordData } from "@/data/en/password-data"
import { passwordData as trPasswordData } from "@/data/tr/password-data"
import { formatPhoneForDisplay, generatePhoneNumber, getPhoneCountry, phoneCountries } from "@/data/phone-data"
import { emailData as enEmailData } from "@/data/en/email-data"
import { emailData as trEmailData } from "@/data/tr/email-data"
import { addressData as enAddressData } from "@/data/en/address-data"
import { addressData as trAddressData } from "@/data/tr/address-data"
import { foldTrLower, generateTrIban, generateVkn, generatePlate } from "@/lib/tr-fake"
import {
  generateBooleanValue,
  generateCompanyName,
  generateCoordinates,
  generateCreditCardValue,
  generateEan13,
  generateHash,
  generateHexColor,
  generateIpv4,
  generateIpv6,
  generateJobTitle,
  generateMac,
  generateSlug,
} from "@/lib/fake-extra"
import { generateLoremParagraph, generateLoremSentence } from "@/lib/lorem"
import { randomInt, randomUUID, type RandomSource } from "@/lib/random"
import { formatCsv, formatJson, type ExportRow } from "@/lib/export"

export type DataType =
  | "fullName"
  | "email"
  | "address"
  | "password"
  | "phone"
  | "uuid"
  | "date"
  | "tckn"
  | "iban"
  | "vkn"
  | "plate"
  | "username"
  | "company"
  | "jobTitle"
  | "creditCard"
  | "slug"
  | "color"
  | "ipv4"
  | "ipv6"
  | "mac"
  | "coordinates"
  | "hash"
  | "barcode"
  | "boolean"
  | "sentence"
  | "paragraph"
export type OutputFormat = "text" | "json" | "jsonWithId" | "csv" | "csvWithId"
export type ExportFormat = Exclude<OutputFormat, "text">
export type NameGender = "male" | "female" | "all"
export type PasswordSource = "wordlist" | "random"

export interface RandomPasswordOptions {
  length: number
  lowercase: boolean
  uppercase: boolean
  digits: boolean
  symbols: boolean
}

export const RANDOM_PASSWORD_MIN_LENGTH = 4
export const RANDOM_PASSWORD_MAX_LENGTH = 128
export const DEFAULT_RANDOM_PASSWORD_OPTIONS: RandomPasswordOptions = {
  length: 16,
  lowercase: true,
  uppercase: true,
  digits: true,
  symbols: true,
}

const LOWER_CHARS = "abcdefghijklmnopqrstuvwxyz"
const UPPER_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
const DIGIT_CHARS = "0123456789"
const SYMBOL_CHARS = "!@#$%^&*()-_=+[]{};:,.<>?"


/** Maximum items per batch (also the Count input's max). Output is capped at the pool size when a pool is smaller (e.g. single-gender en names). */
export const MAX_COUNT = 1000

const fullNamePoolCache = new Map<string, string[]>()
let datePoolCache: { key: string; pool: string[] } | null = null
const passwordPoolCache = new Map<"en" | "tr", string[]>()

/**
 * Full-name pool per language and gender (all = male + female first names).
 * Built once per language/gender and cached: callers (generate-on-keystroke
 * handlers) must treat the result as read-only.
 */
export function fullNamePool(language: "en" | "tr", gender: NameGender = "all"): string[] {
  const key = `${language}:${gender}`
  const cached = fullNamePoolCache.get(key)
  if (cached) return cached
  const data = language === "tr" ? trNameData : enNameData
  // All merges both lists; a name can appear in both (e.g. TR "Deniz"),
  // so dedupe firsts to keep the pool duplicate-free and sampling unique.
  const firsts =
    gender === "male" ? data.maleNames : gender === "female" ? data.femaleNames : [...new Set([...data.maleNames, ...data.femaleNames])]
  const pool: string[] = []
  for (const first of firsts) {
    for (const last of data.lastNames) {
      pool.push(`${first} ${last}`)
    }
  }
  fullNamePoolCache.set(key, pool)
  return pool
}

/**
 * 2000 consecutive dates starting today, formatted in local time (no UTC day-shift).
 * Cached per calendar day; pass `now` in tests for deterministic output.
 */
export function datePool(now: Date = new Date()): string[] {
  const dayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`
  if (datePoolCache?.key === dayKey) return datePoolCache.pool
  const start = new Date(now.getTime())
  start.setHours(0, 0, 0, 0)
  const pool = Array.from({ length: 2 * MAX_COUNT }, (_, i) => {
    const d = new Date(start.getTime() + i * 86400000)
    const month = String(d.getMonth() + 1).padStart(2, "0")
    const day = String(d.getDate()).padStart(2, "0")
    return `${d.getFullYear()}-${month}-${day}`
  })
  datePoolCache = { key: dayKey, pool }
  return pool
}

/**
 * Dile göre üretim havuzu: yalnızca harf+rakam karışık şifreler (tek kelimeler elenmiş).
 * Cached per language; treat the result as read-only.
 */
export function passwordPool(language: "en" | "tr"): string[] {
  const cached = passwordPoolCache.get(language)
  if (cached) return cached
  const pool = [...(language === "tr" ? trPasswordData : enPasswordData).mixed]
  passwordPoolCache.set(language, pool)
  return pool
}

/** Unique passwords: shuffled pool first, then pool-based suffixed variants if n exceeds the pool. */
export function uniquePasswords(n: number, language: "en" | "tr", rand?: RandomSource): string[] {
  const pool = passwordPool(language)
  const values = takeUnique(pool, n, rand)
  if (values.length >= n) return values
  const seen = new Set(values)
  let guard = 0
  while (values.length < n && guard < n * 50 + 50) {
    guard += 1
    const candidate = `${pool[randomInt(pool.length, rand)]}-${randomDigits(6, rand)}`
    if (seen.has(candidate)) continue
    seen.add(candidate)
    values.push(candidate)
  }
  // Practically unreachable: index-suffixed fallback is unique by construction.
  while (values.length < n) {
    values.push(`${pool[values.length % pool.length]}-x${values.length}-${randomDigits(6, rand)}`)
  }
  return values
}

/** Charset for fully-random passwords. Falls back to lowercase when nothing is selected. */
export function buildPasswordCharset(options: RandomPasswordOptions): string {
  let charset = ""
  if (options.lowercase) charset += LOWER_CHARS
  if (options.uppercase) charset += UPPER_CHARS
  if (options.digits) charset += DIGIT_CHARS
  if (options.symbols) charset += SYMBOL_CHARS
  return charset || LOWER_CHARS
}

export function clampPasswordLength(length: number): number {
  if (!Number.isFinite(length)) return DEFAULT_RANDOM_PASSWORD_OPTIONS.length
  return Math.min(
    RANDOM_PASSWORD_MAX_LENGTH,
    Math.max(RANDOM_PASSWORD_MIN_LENGTH, Math.floor(length)),
  )
}

/**
 * Fully-random password: pure charset sampling, no words, no language dependence.
 * Guarantees at least one char from each enabled set when length allows it.
 */
export function generateRandomPassword(
  length: number,
  options: RandomPasswordOptions = DEFAULT_RANDOM_PASSWORD_OPTIONS,
  rand?: RandomSource,
): string {
  const safeLength = clampPasswordLength(length)
  const charset = buildPasswordCharset(options)
  const chars: string[] = Array.from({ length: safeLength }, () => charset[randomInt(charset.length, rand)])

  const required: string[] = []
  if (options.lowercase) required.push(LOWER_CHARS[randomInt(LOWER_CHARS.length, rand)])
  if (options.uppercase) required.push(UPPER_CHARS[randomInt(UPPER_CHARS.length, rand)])
  if (options.digits) required.push(DIGIT_CHARS[randomInt(DIGIT_CHARS.length, rand)])
  if (options.symbols) required.push(SYMBOL_CHARS[randomInt(SYMBOL_CHARS.length, rand)])

  // No charset selected -> charset already fell back to lowercase, nothing to force.
  const enabledSets = required.length
  if (enabledSets === 0 || safeLength < enabledSets) return chars.join("")

  const positions = new Set<number>()
  for (const char of required) {
    let pos = randomInt(safeLength, rand)
    while (positions.has(pos)) pos = randomInt(safeLength, rand)
    positions.add(pos)
    chars[pos] = char
  }
  return chars.join("")
}

/** Unique fully-random passwords via retry-with-set (effectively infinite space). */
export function generateRandomPasswords(
  n: number,
  options: RandomPasswordOptions = DEFAULT_RANDOM_PASSWORD_OPTIONS,
  rand?: RandomSource,
): string[] {
  const safeN = Math.min(MAX_COUNT, Math.max(1, Math.floor(n) || 1))
  const safeLength = clampPasswordLength(options.length)
  const seen = new Set<string>()
  const values: string[] = []
  let attempts = 0
  while (values.length < safeN && attempts < safeN * 20 + 20) {
    attempts += 1
    const candidate = generateRandomPassword(safeLength, options, rand)
    if (seen.has(candidate)) continue
    seen.add(candidate)
    values.push(candidate)
  }
  while (values.length < safeN) {
    values.push(generateRandomPassword(safeLength, { ...options, length: safeLength }, rand))
  }
  return values
}

/**
 * Uniform random sample of up to `n` pool items in random order, without
 * replacement. Index-based (Floyd's subset + partial shuffle): O(n) time and
 * memory, so taking 1 item from a 2000-entry pool no longer copies and
 * shuffles the whole pool. Never mutates `pool`.
 */
export function sampleUnique<T>(pool: readonly T[], n: number, rand?: RandomSource): T[] {
  const count = Math.min(Math.max(0, Math.floor(n) || 0), pool.length)
  if (count === 0) return []
  // Floyd's algorithm: uniform subset of `count` indices in O(count).
  const selected = new Set<number>()
  for (let i = pool.length - count; i < pool.length; i++) {
    const j = randomInt(i + 1, rand)
    selected.add(selected.has(j) ? i : j)
  }
  // Partial Fisher-Yates over the subset for random order.
  const indices = [...selected]
  for (let i = indices.length - 1; i > 0; i--) {
    const j = randomInt(i + 1, rand)
    ;[indices[i], indices[j]] = [indices[j], indices[i]]
  }
  return indices.map((i) => pool[i])
}

/**
 * Fisher-Yates shuffle + take: strict sampling without replacement.
 * Kept for compatibility; delegates to the O(n) {@link sampleUnique}.
 */
export function takeUnique<T>(pool: T[], n: number, rand?: RandomSource): T[] {
  return sampleUnique(pool, n, rand)
}

function randomDigits(length: number, rand?: RandomSource) {
  return Array.from({ length }, () => randomInt(10, rand)).join("")
}

export function generateTCKN(rand?: RandomSource) {
  // TCKN is formed from nine random digits and two check digits.
  // The first digit cannot be zero.
  const digits = [randomInt(9, rand) + 1, ...Array.from({ length: 8 }, () => randomInt(10, rand))]
  const oddSum = digits[0] + digits[2] + digits[4] + digits[6] + digits[8]
  const evenSum = digits[1] + digits[3] + digits[5] + digits[7]
  const tenthDigit = ((oddSum * 7 - evenSum) % 10 + 10) % 10
  const eleventhDigit = digits.reduce((sum, digit) => sum + digit, 0) + tenthDigit

  return [...digits, tenthDigit, eleventhDigit % 10].join("")
}

/**
 * Shared persona identity: one folded `first`/`last` pair (ASCII, lowercase)
 * plus the display name. Dataset rows reuse a single identity so `fullName`,
 * `email` and `username` stay mutually consistent.
 */
export interface PersonaIdentity {
  /** Display name with original casing, e.g. `Ahmet Yılmaz`. */
  display: string
  /** Folded, lowercase first name (TR chars folded), e.g. `ahmet`. */
  first: string
  /** Folded, lowercase last name, e.g. `yilmaz`. */
  last: string
}

export function pickPersonaIdentity(language: "en" | "tr", rand?: RandomSource): PersonaIdentity {
  const isTr = language === "tr"
  const data = isTr ? trNameData : enNameData
  const firstRaw = data.maleNames.concat(data.femaleNames)[randomInt(data.maleNames.length + data.femaleNames.length, rand)]
  const lastRaw = data.lastNames[randomInt(data.lastNames.length, rand)]
  return {
    display: `${firstRaw} ${lastRaw}`,
    first: isTr ? foldTrLower(firstRaw) : firstRaw.toLowerCase(),
    last: isTr ? foldTrLower(lastRaw) : lastRaw.toLowerCase(),
  }
}

/** E-mail local-part from an already-folded identity (`ad.soyad`, `adsoyad`, …). */
export function buildEmailLocal(first: string, last: string, rand?: RandomSource): string {
  const style = randomInt(100, rand);
  let local: string;
  if (style < 35) local = `${first}.${last}`;
  else if (style < 55) local = `${first}${last}`;
  else if (style < 65) local = `${first}_${last}`;
  else if (style < 75) local = `${first[0]}${last}`;
  else if (style < 85) local = `${first}.${last[0]}`;
  else local = `${first}-${last}`;
  const suffixRoll = randomInt(100, rand);
  if (suffixRoll >= 50) local += randomDigits(suffixRoll >= 80 ? 3 : 2, rand);
  return local;
}

/** Username handle from an already-folded identity (`adsoyad`, `ad.soyad`, …). */
export function buildUsernameHandle(first: string, last: string, rand?: RandomSource): string {
  const style = randomInt(100, rand);
  let handle: string;
  if (style < 30) handle = `${first}${last}`;
  else if (style < 50) handle = `${first}.${last}`;
  else if (style < 65) handle = `${first}_${last}`;
  else if (style < 75) handle = `${first}-${last}`;
  else if (style < 85) handle = `${first[0]}${last}`;
  else if (style < 93) handle = `${first}${last[0]}`;
  else handle = `${first[0]}_${last}`;
  const suffixRoll = randomInt(100, rand);
  if (suffixRoll >= 40) handle += randomDigits(suffixRoll >= 85 ? 4 : suffixRoll >= 60 ? 3 : 2, rand);
  return handle;
}

/**
 * Name-linked, realistic e-mail local-parts per language (never
 * `user12345678@example.com`): `ad.soyad`, `adsoyad`, `ad_soyad`,
 * `asoyad`, `ad.s` + an optional short numeric suffix (max 4 digits).
 */
export function generateEmailAddress(language: "en" | "tr", rand?: RandomSource): string {
  const pick = <T,>(pool: readonly T[]): T => pool[randomInt(pool.length, rand)];
  const identity = pickPersonaIdentity(language, rand);
  const local = buildEmailLocal(identity.first, identity.last, rand);
  const domains = language === "tr" ? trEmailData.domains : enEmailData.domains;
  return `${local}@${pick(domains)}`;
}

/** Language-aware address: TR picks a full `mahalle/ilçe/il` address, EN builds a US one. */
export function generateAddressValue(language: "en" | "tr", rand?: RandomSource): string {
  if (language === "tr") {
    const fullAddresses = (trAddressData as { fullAddresses?: string[] }).fullAddresses;
    if (fullAddresses && fullAddresses.length > 0) {
      return fullAddresses[randomInt(fullAddresses.length, rand)];
    }
    const streets = trAddressData.streets;
    const districts = (trAddressData as { districts?: string[] }).districts ?? trAddressData.cities;
    const number = randomInt(200, rand) + 1;
    return `${streets[randomInt(streets.length, rand)]} No: ${number}, ${districts[randomInt(districts.length, rand)]}, ${trAddressData.cities[randomInt(trAddressData.cities.length, rand)]}`;
  }
  const number = randomInt(1000, rand) + 1;
  const street = enAddressData.streets[randomInt(enAddressData.streets.length, rand)];
  const city = enAddressData.cities[randomInt(enAddressData.cities.length, rand)];
  const state = enAddressData.states[randomInt(enAddressData.states.length, rand)];
  const zip = randomInt(90000, rand) + 10000;
  return `${number} ${street}, ${city}, ${state} ${zip}`;
}

/** Phone per selected country; TR renders as national `05xx xxx xx xx`. */
export function generatePhoneValue(phoneCountryCode: string, rand?: RandomSource): string {
  const country = getPhoneCountry(phoneCountryCode, "US");
  const e164 = generatePhoneNumber(country, rand);
  if (country.code === "TR") return formatPhoneForDisplay(country, e164);
  return e164;
}

/**
 * Name-linked username per language (never `user12345678`): `adsoyad`,
 * `ad.soyad`, `ad_soyad`, `ad-soyad`, `asoyad` + an optional short numeric
 * suffix (max 4 digits). ASCII-only: TR names are folded.
 */
export function generateUsername(language: "en" | "tr", rand?: RandomSource): string {
  const identity = pickPersonaIdentity(language, rand);
  return buildUsernameHandle(identity.first, identity.last, rand);
}

/**
 * Shareable generator settings, e.g. `?type=email&count=10&country=TR`.
 * `parseMiscUrlParams` validates and ignores anything unknown;
 * `buildMiscUrlParams` renders the canonical query string.
 */
export interface MiscShareState {
  type: DataType
  count: number
  format: OutputFormat
  phoneCountryCode: string
  nameGender: NameGender
}

const SHARE_TYPES: readonly string[] = [
  "fullName",
  "email",
  "address",
  "password",
  "phone",
  "uuid",
  "date",
  "tckn",
  "iban",
  "vkn",
  "plate",
  "username",
  "company",
  "jobTitle",
  "creditCard",
  "slug",
  "color",
  "ipv4",
  "ipv6",
  "mac",
  "coordinates",
  "hash",
  "barcode",
  "boolean",
  "sentence",
  "paragraph",
]
const SHARE_FORMATS: readonly string[] = ["text", "json", "jsonWithId", "csv", "csvWithId"]
const SHARE_GENDERS: readonly string[] = ["male", "female", "all"]

export function parseMiscUrlParams(search: string): Partial<MiscShareState> {
  const params = new URLSearchParams(search)
  const parsed: Partial<MiscShareState> = {}
  const type = params.get("type")
  if (type && (SHARE_TYPES as readonly string[]).includes(type)) parsed.type = type as DataType
  const countRaw = params.get("count")
  if (countRaw !== null) {
    const count = Math.floor(Number(countRaw))
    if (Number.isFinite(count)) parsed.count = Math.min(MAX_COUNT, Math.max(1, count))
  }
  const format = params.get("format")
  if (format && (SHARE_FORMATS as readonly string[]).includes(format)) parsed.format = format as OutputFormat
  const country = params.get("country")
  if (country && phoneCountries.some((c) => c.code === country)) parsed.phoneCountryCode = country
  const gender = params.get("gender")
  if (gender === "unisex") parsed.nameGender = "all" // legacy share links
  else if (gender && (SHARE_GENDERS as readonly string[]).includes(gender)) parsed.nameGender = gender as NameGender
  return parsed
}

export function buildMiscUrlParams(state: MiscShareState): string {
  const params = new URLSearchParams()
  params.set("type", state.type)
  params.set("count", String(state.count))
  params.set("format", state.format)
  params.set("country", state.phoneCountryCode)
  // Gender only shapes full-name output: keep unrelated links clean.
  if (state.type === "fullName") params.set("gender", state.nameGender)
  return `?${params.toString()}`
}

/** Reflect the current generator settings in the address bar (no reload). Cleans stale `tool` param so `?type=username&tab=misc` stays consistent. */
export function syncShareUrl(state: MiscShareState): void {
  try {
    const params = new URLSearchParams(window.location.search)
    params.set("type", state.type)
    params.set("count", String(state.count))
    params.set("format", state.format)
    params.set("country", state.phoneCountryCode)
    if (state.type === "fullName") params.set("gender", state.nameGender)
    else params.delete("gender")
    params.delete("tool")
    params.set("tab", "misc")
    window.history.replaceState(null, "", `${window.location.pathname}?${params.toString()}`)
  } catch {
    // Non-browser or restricted contexts (SSR, some tests): sharing is a no-op.
  }
}

export interface BuildMiscValuesOptions {
  type: DataType
  count: number
  language: "en" | "tr"
  phoneCountryCode: string
  nameGender: NameGender
  passwordSource: PasswordSource
  randomPasswordOptions: RandomPasswordOptions
}

/** Pure value construction shared by interactive generate and URL-restored init. */
export function buildMiscValues(options: BuildMiscValuesOptions, rand?: RandomSource): string[] {
  const { type, count, language, phoneCountryCode, nameGender, passwordSource, randomPasswordOptions } = options
  const safeCount = Math.min(MAX_COUNT, Math.max(1, Math.floor(count) || 1))
  if (type === "fullName") {
    // Finite pool sampled without replacement:
    // uniqueness is structurally guaranteed for any reachable count.
    return takeUnique(fullNamePool(language, nameGender), safeCount, rand)
  }
  if (type === "date") {
    // Finite 2000-day pool sampled without replacement.
    return takeUnique(datePool(), safeCount, rand)
  }
  if (type === "password") {
    if (passwordSource === "random") {
      // Fully random: pure charset sampling, no words, language-independent.
      return generateRandomPasswords(safeCount, randomPasswordOptions, rand)
    }
    // Dile göre küratörlü havuzdan tekrarsız; havuz aşımında türevlerle tamamlanır.
    return uniquePasswords(safeCount, language, rand)
  }
  // Effectively infinite spaces (2^122 UUIDs, large email/address spaces, ...):
  // retry-with-set makes collisions practically impossible.
  const seen = new Set<string>()
  const values: string[] = []
  let attempts = 0
  while (values.length < safeCount && attempts < safeCount * 20 + 20) {
    attempts += 1
    const candidate = generateValue(type, language, phoneCountryCode, rand)
    if (seen.has(candidate)) continue
    seen.add(candidate)
    values.push(candidate)
  }
  while (values.length < safeCount) {
    values.push(generateValue(type, language, phoneCountryCode, rand))
  }
  return values
}

/** Pure row formatting shared by generate, reformat and URL-restored init. */
export function formatMiscRows(rows: ExportRow[], outputFormat: OutputFormat): string {
  if (outputFormat === "json") return formatJson(rows, false)
  if (outputFormat === "jsonWithId") return formatJson(rows, true)
  if (outputFormat === "csv") return formatCsv(rows, false)
  if (outputFormat === "csvWithId") return formatCsv(rows, true)
  return rows.map((row) => row.value).join("\n")
}

function generateValue(
  type: Exclude<DataType, "fullName" | "date" | "password">,
  language: "en" | "tr",
  phoneCountryCode = "US",
  rand?: RandomSource,
): string {
  switch (type) {
    case "email": return generateEmailAddress(language, rand)
    case "address": return generateAddressValue(language, rand)
    case "phone": return generatePhoneValue(phoneCountryCode, rand)
    case "uuid": return randomUUID()
    case "tckn": return generateTCKN(rand)
    case "iban": return generateTrIban(rand)
    case "vkn": return generateVkn(rand)
    case "plate": return generatePlate(rand)
    case "username": return generateUsername(language, rand)
    case "company": return generateCompanyName(language, rand)
    case "jobTitle": return generateJobTitle(language, rand)
    case "creditCard": return generateCreditCardValue(rand)
    case "slug": return generateSlug(language, rand)
    case "color": return generateHexColor(rand)
    case "ipv4": return generateIpv4(rand)
    case "ipv6": return generateIpv6(rand)
    case "mac": return generateMac(rand)
    case "coordinates": return generateCoordinates(rand)
    case "hash": return generateHash("sha256", rand)
    case "barcode": return generateEan13(rand)
    case "boolean": return generateBooleanValue(rand)
    case "sentence": return generateLoremSentence(language, rand)
    case "paragraph": return generateLoremParagraph(language, rand)
  }
}

// Re-exported for DatasetBuilder + tests so persona rows stay consistent.
export {
  generateBooleanValue,
  generateCompanyName,
  generateCoordinates,
  generateCreditCardValue,
  generateEan13,
  generateHash,
  generateHexColor,
  generateIpv4,
  generateIpv6,
  generateJobTitle,
  generateMac,
  generateSlug,
};
export { generateLoremParagraph, generateLoremSentence };
