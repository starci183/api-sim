import { EmptyNotice } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BrowserWindow } from "@/components/frames/BrowserWindow"
import { IosPhone } from "@/components/frames/IosPhone"
import type { DeskSkin, DeskSkinActions, DeskSkinScreen, DeskSkinView, PhoneScreen } from "@/modules/types"

/** The skin, the screen it stands on, and what the screen is given. */
export interface DeskStageView {
    readonly skin: DeskSkin
    readonly screen: DeskSkinScreen
    /** Null while the records are read, and when they could not be. */
    readonly view: DeskSkinView | null
    /** What stands in the frame then. */
    readonly notice: string
    /** What the phone shows round the app. */
    readonly phone: PhoneScreen
}

/** Props for {@link DeskStageBase}. */
export type DeskStageBaseProps = { readonly props: DeskStageView; readonly on: DeskSkinActions }

/** One screen of a vendor's own look, in its frame. */
export const DeskStageBase = (props: DeskStageBaseProps): ReactElement => {
    const { skin, screen, view, notice, phone } = props.props
    const Screen = skin.screens[screen]
    const app = view === null ? <EmptyNotice message={notice} /> : <Screen props={view} on={props.on} />
    return skin.frame === "window" ? (
        <BrowserWindow address={view?.desk.address ?? ""}>{app}</BrowserWindow>
    ) : (
        <IosPhone screen={phone} tone="light">
            {app}
        </IosPhone>
    )
}
