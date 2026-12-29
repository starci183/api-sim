import { EmptyNotice } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BrowserWindow } from "@/components/frames/BrowserWindow"
import { DeskMotion } from "@/components/frames/DeskMotion"
import { IosPhone } from "@/components/frames/IosPhone"
import type { DeskSkin, DeskSkinActions, DeskSkinScreen, DeskSkinView, PhoneScreen } from "@/modules/types"

/** The skin, the screen it stands on, and what the screen is given. */
export interface DeskStageView {
    /** Undefined for a vendor without one. */
    readonly skin: DeskSkin | undefined
    /** True while the simulated vendor does not answer: nothing stands there. */
    readonly isDown: boolean
    readonly screen: DeskSkinScreen
    /** Null while the records are read, and when they could not be. */
    readonly view: DeskSkinView | null
    /** What stands in the frame then. */
    readonly notice: string
    /** Changes whenever another screen comes in; null before the first move. */
    readonly moveKey: string | null
    /** What the phone shows round the app. */
    readonly phone: PhoneScreen
}

/** Props for {@link DeskStageBase}. */
export type DeskStageBaseProps = { readonly props: DeskStageView; readonly on: DeskSkinActions }

/** One screen of a vendor's own look, in its frame. */
export const DeskStageBase = (props: DeskStageBaseProps): ReactElement | null => {
    const { skin, isDown, screen, view, notice, phone, moveKey } = props.props
    if (isDown || skin === undefined) return null
    // a form and a dialog come over the screen that was there; a page of the skin stands in front of the records
    const isOver = screen === "form" || screen === "dialog"
    const Screen = (isOver ? undefined : skin.pages?.[view?.page ?? ""]) ?? skin.screens[screen]
    const Under = skin.screens[view?.row === null ? "list" : "record"]
    const app =
        view === null ? (
            <EmptyNotice message={notice} />
        ) : (
            <>
                {isOver ? <Under props={view} on={props.on} /> : null}
                <DeskMotion key={moveKey} isOver={isOver} motion={moveKey === null ? undefined : skin.motion}>
                    <Screen props={view} on={props.on} />
                </DeskMotion>
            </>
        )
    return skin.frame === "window" ? (
        <BrowserWindow address={view?.desk.address ?? ""}>{app}</BrowserWindow>
    ) : (
        <IosPhone screen={phone} tone="light">
            {app}
        </IosPhone>
    )
}
