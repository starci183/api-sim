import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { KiotVietGlyphName } from "@/modules/config"
import { KiotVietGlyph } from "@/components/leaves/KiotVietGlyph"
import { KV } from "./classNames"

/** One thing that can be done; `isOff` for one the simulation does not play. */
interface KiotVietSheetItem {
    readonly id: string
    readonly label: string
    readonly icon: KiotVietGlyphName
    readonly isOff?: boolean
    readonly isDisabled?: boolean
    readonly onPress: () => void
}

/** What can be done, and how the sheet goes. */
type KiotVietSheetProps = {
    readonly closeLabel: string
    readonly onClose: () => void
    readonly items: ReadonlyArray<KiotVietSheetItem>
}

/** The sheet of the app that rises from below. */
export const KiotVietSheet = (props: KiotVietSheetProps): ReactElement => (
    <Fragment reason="external: the simulated KiotViet app">
        <button type="button" className={KV.veil} aria-label={props.closeLabel} onClick={props.onClose} />
        <div className={KV.sheet}>
            <div className={KV.grab} />
            {props.items.map((item) => (
                <button
                    key={item.id}
                    type="button"
                    className={KV.action}
                    data-off={item.isOff}
                    disabled={item.isDisabled}
                    onClick={item.onPress}
                >
                    <KiotVietGlyph name={item.icon} />
                    {item.label}
                </button>
            ))}
        </div>
    </Fragment>
)
