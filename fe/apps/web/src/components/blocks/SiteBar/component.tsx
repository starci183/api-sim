import { Button, DropdownMenu, Text, TopBar, type TopBarNavigationItem } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** The words and places of the bar. */
export interface SiteBarView {
    readonly brand: string
    readonly overflow: string
    /** The button that shows who the reader is, or asks them to choose. */
    readonly account: string
    readonly switchProfile: string
    readonly signOut: string
    readonly navigation: ReadonlyArray<TopBarNavigationItem>
    /** A signed-in reader has the menu of their profile; anyone else sees the brand alone. */
    readonly isSignedIn: boolean
}

/** What the bar reports. */
export interface SiteBarActions {
    readonly switchProfile: () => void
    readonly signOut: () => void
}

/** Props for {@link SiteBarBase}. */
export type SiteBarBaseProps = {
    readonly props: SiteBarView
    readonly on: SiteBarActions
}

const SiteBarView = ({ props, on }: SiteBarBaseProps): ReactElement => (
    <TopBar
        brand={<Text isStrong>{props.brand}</Text>}
        fit={{ navigationItems: [...props.navigation], overflowLabel: props.overflow }}
        actions={
            props.isSignedIn ? (
                <DropdownMenu
                    trigger={<Button variant="border">{props.account}</Button>}
                    entries={[
                        { id: "switch", label: props.switchProfile, onAction: on.switchProfile },
                        { id: "signOut", label: props.signOut, onAction: on.signOut, tone: "danger" },
                    ]}
                />
            ) : undefined
        }
    />
)

/** The bar of the simulator: its places, and the current profile's menu. */
export const SiteBarBase = (props: SiteBarBaseProps): ReactElement => <SiteBarView {...props} />
