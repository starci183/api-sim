import { ListBox, Sidebar, type SidebarGroup } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { Icon, ICON_SOURCES } from "@/components/leaves/Icon"
import { vendorLogoSources } from "@/components/leaves/VendorLogo"
import type { VendorId } from "@/modules/config"

/** One vendor of the side bar. */
interface VendorPlace {
    readonly id: VendorId
    readonly label: string
    readonly href: string
}

/** The vendors that stand under one heading. */
interface VendorPlaces {
    readonly id: string
    readonly label: string
    readonly vendors: ReadonlyArray<VendorPlace>
}

/** The words and places of the side bar. */
export interface SiteNavigationView {
    readonly label: string
    readonly overview: string
    readonly overviewHref: string
    readonly logs: string
    readonly logsHref: string
    readonly groups: ReadonlyArray<VendorPlaces>
    readonly connect: string
    readonly connectHref: string
    /** The place the page lies in; an empty string on a page the bar does not list. */
    readonly current: string
    readonly isFolded: boolean
    readonly fold: string
    readonly unfold: string
}

/** What the side bar reports. */
export interface SiteNavigationActions {
    readonly setFolded: (isFolded: boolean) => void
}

/** Props for {@link SiteNavigationBase}. */
export type SiteNavigationBaseProps = {
    readonly props: SiteNavigationView
    readonly on: SiteNavigationActions
}

/** What a part that only leads somewhere needs. */
type SiteNavigationPlaces = Pick<SiteNavigationBaseProps, "props">

const groupsOf = ({ props }: SiteNavigationPlaces): ReadonlyArray<SidebarGroup> => [
    {
        id: "tool",
        items: [
            { id: "overview", label: props.overview, href: props.overviewHref, source: ICON_SOURCES.overview },
            { id: "logs", label: props.logs, href: props.logsHref, source: ICON_SOURCES.logs },
        ],
    },
    ...props.groups.map((group) => ({
        id: group.id,
        label: group.label,
        items: group.vendors.map((vendor) => ({ ...vendor, source: vendorLogoSources[vendor.id] })),
    })),
    // a folded bar draws no foot, so the door to an AI ends its icons instead
    ...(props.isFolded
        ? [
              {
                  id: "end",
                  placement: "end" as const,
                  items: [
                      { id: "connect", label: props.connect, href: props.connectHref, source: ICON_SOURCES.assistant },
                  ],
              },
          ]
        : []),
]

/** The door to an AI at the foot, outside the list, so that it stays in view while the vendors scroll. */
const ConnectDoor = ({ props }: SiteNavigationPlaces): ReactElement => (
    <ListBox
        label={props.connect}
        selectionMode="none"
        items={[
            {
                id: "connect",
                label: props.connect,
                href: props.connectHref,
                labelLeading: <Icon name="assistant" />,
            },
        ]}
    />
)

const SiteNavigationFace = ({ props, on }: SiteNavigationBaseProps): ReactElement => (
    <Sidebar
        label={props.label}
        groups={groupsOf({ props })}
        selectedKey={props.current}
        isCollapsed={props.isFolded}
        collapseLabel={props.fold}
        expandLabel={props.unfold}
        toggleSource={props.isFolded ? ICON_SOURCES.expand : ICON_SOURCES.collapse}
        onCollapsedChange={on.setFolded}
        footer={<ConnectDoor props={props} />}
    />
)

/** The side bar of the tool: its two places, the vendors group by group and the door to an AI; it folds to its icons. */
export const SiteNavigationBase = (props: SiteNavigationBaseProps): ReactElement => <SiteNavigationFace {...props} />
