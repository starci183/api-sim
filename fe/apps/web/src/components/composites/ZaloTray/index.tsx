import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PhoneGlyph } from "@/components/branches/PhoneGlyph"
import { PhonePicture } from "@/components/leaves/PhonePicture"
import type { ZaloTrayItem, ZaloTrayView } from "@/modules/types"
import { ZALO_TRAY } from "./classNames"

/** What it holds, and what a press reports. */
type ZaloTrayProps = { readonly tray: ZaloTrayView; readonly onPick: (id: string) => void }

/** How large a sticker is in the tray. */
const STICKER = 72

type ItemProps = { readonly item: ZaloTrayItem }

const Item = ({ item }: ItemProps): ReactElement =>
    item.picture === undefined ? (
        <>
            <PhoneGlyph name={item.id === "location" ? "zalo/place" : "zalo/document"} />
            {item.label}
        </>
    ) : (
        <PhonePicture src={item.picture} width={STICKER} height={STICKER} label={item.label} shape="zaloSticker" />
    )

/** The row under the field: the stickers, or what else can be sent. One press sends it. */
export const ZaloTray = (props: ZaloTrayProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <div className={ZALO_TRAY} role="group" aria-label={props.tray.label}>
            {props.tray.items.map((item) => (
                <button key={item.id} type="button" onClick={() => props.onPick(item.id)}>
                    <Item item={item} />
                </button>
            ))}
        </div>
    </Fragment>
)
