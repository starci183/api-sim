import { BottomNav } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ICON_SOURCES } from "@/components/leaves/Icon"

/** The four places of the phone's bar. */
export interface SiteBottomBarView {
    readonly overview: string
    readonly overviewHref: string
    readonly vendors: string
    readonly logs: string
    readonly logsHref: string
    readonly more: string
    /** The place the reader is in; an empty string on an address the tool does not have. */
    readonly current: "overview" | "vendors" | "logs" | "more" | ""
}

/** What the bar reports. */
export interface SiteBottomBarActions {
    readonly openVendors: () => void
    readonly openMore: () => void
}

/** Props for {@link SiteBottomBarBase}. */
export type SiteBottomBarBaseProps = {
    readonly props: SiteBottomBarView
    readonly on: SiteBottomBarActions
}

const SiteBottomBarFace = ({ props, on }: SiteBottomBarBaseProps): ReactElement => (
    <BottomNav
        items={[
            { id: "overview", label: props.overview, href: props.overviewHref, source: ICON_SOURCES.overview },
            { id: "vendors", label: props.vendors, source: ICON_SOURCES.vendors },
            { id: "logs", label: props.logs, href: props.logsHref, source: ICON_SOURCES.logs },
            { id: "more", label: props.more, source: ICON_SOURCES.more },
        ]}
        selectedKey={props.current}
        onAction={(id) => {
            if (id === "vendors") on.openVendors()
            if (id === "more") on.openMore()
        }}
    />
)

/** The phone's bar: two places to go, and two sheets that hold the vendors and the rest. */
export const SiteBottomBarBase = (props: SiteBottomBarBaseProps): ReactElement => <SiteBottomBarFace {...props} />
