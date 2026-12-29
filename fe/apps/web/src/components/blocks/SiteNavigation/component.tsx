import {
    Divider,
    ListBox,
    PlainPressable,
    Popover,
    Section,
    Sidebar,
    Stack,
    Tabs,
    Text,
    type AvatarProps,
    type SidebarGroup,
    type PrimaryTabItems,
} from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PersonLine } from "@/components/composites/PersonLine"
import { Icon, ICON_SOURCES } from "@/components/leaves/Icon"
import { vendorLogoSources } from "@/components/leaves/VendorLogo"
import type { VendorId } from "@/modules/config"

/** One vendor of the side bar. */
interface VendorPlace {
    readonly id: VendorId
    readonly label: string
    readonly href: string
}

/** The words and places of the side bar. */
export interface SiteNavigationView {
    readonly label: string
    readonly overview: string
    readonly overviewHref: string
    readonly logs: string
    readonly logsHref: string
    readonly vendorsLabel: string
    readonly vendors: ReadonlyArray<VendorPlace>
    readonly linkLabel: string
    readonly connect: string
    readonly connectHref: string
    /** The place the page lies in; an empty string on a page the bar does not list. */
    readonly current: string
    /** A signed-in reader has the person they play at the foot. */
    readonly isSignedIn: boolean
    readonly isAccountOpen: boolean
    readonly accountMenu: string
    readonly name: string
    readonly role: string
    readonly tone: AvatarProps["tone"] | undefined
    readonly personEmail: string
    readonly playingLabel: string
    readonly switchPerson: string
    readonly switchHref: string
    readonly docs: string
    readonly docsHref: string
    readonly languageLabel: string
    readonly languages: PrimaryTabItems
    readonly language: string
    readonly accountLabel: string
    readonly account: string
    readonly signOut: string
}

/** What the side bar reports. */
export interface SiteNavigationActions {
    readonly setAccountOpen: (isOpen: boolean) => void
    readonly changeLanguage: (locale: string) => void
    readonly signOut: () => void
}

/** Props for {@link SiteNavigationBase}. */
export type SiteNavigationBaseProps = {
    readonly props: SiteNavigationView
    readonly on: SiteNavigationActions
}

const groupsOf = (props: SiteNavigationView): ReadonlyArray<SidebarGroup> => [
    {
        id: "tool",
        items: [
            { id: "overview", label: props.overview, href: props.overviewHref, source: ICON_SOURCES.overview },
            { id: "logs", label: props.logs, href: props.logsHref, source: ICON_SOURCES.logs },
        ],
    },
    {
        id: "vendors",
        label: props.vendorsLabel,
        items: props.vendors.map((vendor) => ({ ...vendor, source: vendorLogoSources[vendor.id] })),
    },
    {
        id: "link",
        label: props.linkLabel,
        items: [{ id: "connect", label: props.connect, href: props.connectHref, source: ICON_SOURCES.assistant }],
    },
]

/** Two people who are never mixed: the one being played, who is made up, and the reader's own account with the way out. */
const accountPanel = ({ props, on }: SiteNavigationBaseProps): ReactElement => (
    <Stack gap="section">
        <Stack gap="row">
            <Text role="caption" tone="muted">
                {props.playingLabel}
            </Text>
            <PersonLine name={props.name} caption={props.personEmail} tone={props.tone} />
            <ListBox
                label={props.playingLabel}
                selectionMode="none"
                size="sm"
                items={[
                    {
                        id: "switch",
                        label: props.switchPerson,
                        leading: <Icon name="switch" />,
                        href: props.switchHref,
                    },
                    { id: "docs", label: props.docs, leading: <Icon name="document" />, href: props.docsHref },
                ]}
                onAction={() => on.setAccountOpen(false)}
            />
        </Stack>
        <Section
            kind="list"
            layout="settings"
            ariaLabel={props.languageLabel}
            empty={null}
            items={[
                {
                    id: "language",
                    title: props.languageLabel,
                    control: (
                        <Tabs
                            appearance="primary"
                            label={props.languageLabel}
                            items={props.languages}
                            selectedKey={props.language}
                            onSelect={on.changeLanguage}
                        />
                    ),
                },
            ]}
        />
        <Divider semantics="presentation" />
        <Stack gap="row">
            <Stack gap="identity">
                <Text role="caption" tone="muted">
                    {props.accountLabel}
                </Text>
                <Text>{props.account}</Text>
            </Stack>
            <ListBox
                label={props.accountLabel}
                selectionMode="none"
                size="sm"
                items={[{ id: "signOut", label: props.signOut, leading: <Icon name="signOut" /> }]}
                onAction={on.signOut}
            />
        </Stack>
    </Stack>
)

const personMenu = ({ props, on }: SiteNavigationBaseProps): ReactElement => (
    <Popover
        label={props.accountMenu}
        size="sm"
        placement="top"
        isOpen={props.isAccountOpen}
        onOpenChange={on.setAccountOpen}
        trigger={
            <PlainPressable size="control">
                <PersonLine name={props.name} caption={props.role} tone={props.tone} />
            </PlainPressable>
        }
    >
        {accountPanel({ props, on })}
    </Popover>
)

const SiteNavigationFace = ({ props, on }: SiteNavigationBaseProps): ReactElement => (
    <Sidebar
        label={props.label}
        groups={groupsOf(props)}
        selectedKey={props.current}
        footer={props.isSignedIn ? personMenu({ props, on }) : undefined}
    />
)

/** The side bar of the tool: its places in three groups, and the person being played at its foot. */
export const SiteNavigationBase = (props: SiteNavigationBaseProps): ReactElement => <SiteNavigationFace {...props} />
