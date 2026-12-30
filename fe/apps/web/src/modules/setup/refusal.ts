/** The words of `workbench.setup.errors` for a refused picture. */
type PictureWord = "pictureType" | "pictureSize" | "pictureSmall" | "pictureLarge"

/** The server's refusals of a picture, each by the words that mark it, and the sentence said for it here. */
const PICTURE_REFUSALS: ReadonlyArray<readonly [string, PictureWord]> = [
    ["PNG, JPEG or WebP", "pictureType"],
    ["at most 1 MB", "pictureSize"],
    ["at least", "pictureSmall"],
    ["pixels on each side", "pictureLarge"],
]

/** A refused picture said in the page's language; the server's own words where it says something else. */
export const pictureSentence = (message: string, t: (key: string) => string): string => {
    const known = PICTURE_REFUSALS.find(([mark]) => message.includes(mark))
    return known === undefined ? message : t(known[1])
}
