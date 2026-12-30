/** What a text holds as JSON; `undefined` for a text that is no JSON. */
export const readJson = (text: string): unknown => {
    try {
        const value: unknown = JSON.parse(text)
        return value
    } catch (error) {
        return error instanceof SyntaxError ? undefined : Promise.reject(error)
    }
}
