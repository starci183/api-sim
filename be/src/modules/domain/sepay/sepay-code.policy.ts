/** The first word of the content that starts with the prefix, or null. Guess: SePay does not publish its matching. */
export const paymentCode = (content: string, prefix: string): string | null => {
    if (!prefix) return null
    const literal = prefix.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)
    const found = new RegExp(`(?<![A-Za-z0-9])${literal}[A-Za-z0-9]+`, "i").exec(content)
    return found?.[0] ?? null
}
