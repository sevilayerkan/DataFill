/** External links shown in the UI. Single source so they never drift apart. */
export const GITHUB_URL = "https://github.com/sevilayerkan/datafill"
export const COFFEE_URL = "https://buymeacoffee.com/notdepressedeveloper"

// Stored in parts so the address is not a plain `mailto:` in the static HTML
// (cheap protection against naive scraper bots). Assembled on click.
const SUPPORT_EMAIL_USER = "notdepressedeveloper"
const SUPPORT_EMAIL_DOMAIN = "gmail.com"

export function supportMailto(): string {
  return `mailto:${SUPPORT_EMAIL_USER}@${SUPPORT_EMAIL_DOMAIN}`
}
