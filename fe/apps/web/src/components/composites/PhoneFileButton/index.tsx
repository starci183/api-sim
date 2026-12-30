import { Fragment } from "@starci/grammar/common"
import type { MouseEvent, ReactElement } from "react"
import { PhoneGlyph, type PhoneGlyphName } from "@/components/branches/PhoneGlyph"

/** What stands on the button, the words for it, and where the chosen picture goes, as a `data:` URL. */
type PhoneFileButtonProps = {
    readonly glyph: PhoneGlyphName
    readonly label: string
    /** Left out when a picture cannot be sent: the button stands there and takes no press. */
    readonly onPick?: (picture: string) => void
}

/** Opens the file field that stands after the button. */
const openField = (event: MouseEvent<HTMLButtonElement>): void => {
    const field = event.currentTarget.nextElementSibling
    if (field instanceof HTMLInputElement) field.click()
}

/** A button of a vendor's app that lets the person choose a picture from this computer. */
export const PhoneFileButton = (props: PhoneFileButtonProps): ReactElement => {
    const read = (file: File | undefined): void => {
        if (file === undefined) return
        const reader = new FileReader()
        reader.addEventListener("load", () => {
            if (typeof reader.result === "string") props.onPick?.(reader.result)
        })
        reader.readAsDataURL(file)
    }
    return (
        <Fragment reason="external: the simulated vendor's app">
            <button type="button" aria-label={props.label} disabled={props.onPick === undefined} onClick={openField}>
                <PhoneGlyph name={props.glyph} />
            </button>
            <input
                type="file"
                accept="image/jpeg,image/png"
                hidden
                onChange={(event) => {
                    read(event.target.files?.[0])
                    event.target.value = ""
                }}
            />
        </Fragment>
    )
}
