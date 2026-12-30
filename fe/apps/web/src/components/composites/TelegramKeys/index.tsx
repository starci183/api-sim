import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import type { TelegramKey } from "@/modules/types"
import { TELEGRAM_KEYS } from "./classNames"

/** The buttons in their rows, what they are called together, and what a press on one does. */
type TelegramKeysProps = {
    readonly label: string
    readonly rows: ReadonlyArray<ReadonlyArray<TelegramKey>>
    /** The buttons of a sample take no press: there is no app behind them. */
    readonly isPressable: boolean
    readonly onPress: (key: TelegramKey) => void
}

/** One button and what a press on it does. */
type TelegramKeyFaceProps = Pick<TelegramKeysProps, "isPressable" | "onPress"> & { readonly face: TelegramKey }

const TelegramKeyFace = ({ face, isPressable, onPress }: TelegramKeyFaceProps): ReactElement => {
    if (face.href !== null) {
        return (
            <a className={TELEGRAM_KEYS.key} data-style={face.style} href={face.href} target="_blank" rel="noreferrer">
                {face.text}
                <PhoneGlyph name="telegram/open" />
            </a>
        )
    }
    const isLive = face.kind === "callback" || face.kind === "copy"
    return (
        <button
            type="button"
            className={TELEGRAM_KEYS.key}
            data-style={face.style}
            data-waiting={face.isWaiting}
            aria-busy={face.isWaiting}
            disabled={!isLive || !isPressable}
            onClick={() => onPress(face)}
        >
            {face.text}
            {face.kind === "copy" ? <PhoneGlyph name="telegram/copy" /> : null}
        </button>
    )
}

/** The buttons a bot puts under its message. */
export const TelegramKeys = (props: TelegramKeysProps): ReactElement => (
    <Fragment reason="external: Telegram">
        <div className={TELEGRAM_KEYS.keys} role="group" aria-label={props.label}>
            {props.rows.map((row) => (
                <div key={row[0]?.id} className={TELEGRAM_KEYS.row}>
                    {row.map((key) => (
                        <TelegramKeyFace
                            key={key.id}
                            face={key}
                            isPressable={props.isPressable}
                            onPress={props.onPress}
                        />
                    ))}
                </div>
            ))}
        </div>
    </Fragment>
)
