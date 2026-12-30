/** A JSON body as it reads; a body over `maxBytes` reads as nothing, and one that is no JSON as its cause. */
export const bookingJson = (rawBody: Buffer, maxBytes: number): unknown => {
    if (rawBody.length > maxBytes) return undefined
    try {
        const value: unknown = JSON.parse(rawBody.toString("utf8"))
        return value
    } catch (cause) {
        return { cause }
    }
}
