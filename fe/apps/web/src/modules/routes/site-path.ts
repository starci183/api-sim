/** An origin no real address has: a path that leaves it leaves this site too. */
const NOWHERE = "https://nowhere.invalid"

/** True for a character no address of this site holds: a browser drops some of them, and what is left can name another host. */
const isUnsafe = (character: string): boolean => {
    const code = character.codePointAt(0) ?? 0
    return character === "\\" || code < 0x20 || (code >= 0x7f && code <= 0x9f)
}

/**
 * The pathname of an address that stays on this site, or `undefined` for one that could lead a browser elsewhere: anything but
 * a path, a control character or a backslash in it, and a path that names a host once it is resolved.
 */
export const sitePathnameOf = (address: string): string | undefined => {
    if (!address.startsWith("/") || address.startsWith("//")) return undefined
    if ([...address].some((character) => isUnsafe(character))) return undefined
    const { origin, pathname } = new URL(address, NOWHERE)
    return origin === NOWHERE && !pathname.startsWith("//") ? pathname : undefined
}
