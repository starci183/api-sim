import { Button, Drawer, Section, Stack, Tabs, type ListRowData, type PrimaryTabItems } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ICON_SOURCES } from "@/components/leaves/Icon"
import type { personToneOf } from "@/modules/config"

/** What the sheet says. */
export interface SiteMoreDrawerView {
    readonly isOpen: boolean
    readonly title: string
    readonly closeLabel: string
    readonly connect: string
    readonly connectHref: string
    readonly person: string
    readonly personHref: string
    /** Who is played now, in words. */
    readonly personNow: string
    /** The name of the person played; an empty string while nobody is chosen. */
    readonly personName: string
    /** The colours of the person's picture, theirs everywhere. */
    readonly personTone: ReturnType<typeof personToneOf>
    readonly docs: string
    readonly docsHref: string
    readonly languageLabel: string
    readonly languages: PrimaryTabItems
    readonly language: string
    readonly accountLabel: string
    /** The email the reader signs in with; an empty string for somebody who is not signed in. */
    readonly account: string
    readonly signOut: string
}

/** What the sheet reports. */
export interface SiteMoreDrawerActions {
    readonly close: () => void
    readonly changeLanguage: (locale: string) => void
    readonly signOut: () => void
}

/** Props for {@link SiteMoreDrawerBase}. */
export type SiteMoreDrawerBaseProps = {
    readonly props: SiteMoreDrawerView
    readonly on: SiteMoreDrawerActions
}

const rowsOf = ({ props, on }: SiteMoreDrawerBaseProps): ReadonlyArray<ListRowData> => [
    {
        id: "connect",
        title: props.connect,
        href: props.connectHref,
        onFollow: on.close,
        leading: { icon: ICON_SOURCES.assistant, size: "sm" },
    },
    {
        id: "person",
        title: props.person,
        description: props.personNow,
        href: props.personHref,
        onFollow: on.close,
        // nobody is chosen: the initials of that sentence would name a person who is not there
        leading:
            props.personName === ""
                ? { icon: ICON_SOURCES.switch, size: "sm" }
                : { avatar: { name: props.personName, tone: props.personTone } },
    },
    {
        id: "docs",
        title: props.docs,
        href: props.docsHref,
        onFollow: on.close,
        leading: { icon: ICON_SOURCES.document, size: "sm" },
    },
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
    ...(props.account === "" ? [] : [{ id: "account", title: props.accountLabel, description: props.account }]),
]

const SiteMoreDrawerFace = ({ props, on }: SiteMoreDrawerBaseProps): ReactElement => (
    <Drawer
        placement="bottom"
        title={props.title}
        closeLabel={props.closeLabel}
        isOpen={props.isOpen}
        onOpenChange={(isOpen) => {
            if (!isOpen) on.close()
        }}
    >
        <Stack gap="section">
            <Section kind="list" ariaLabel={props.title} items={rowsOf({ props, on })} empty={null} />
            {props.account === "" ? null : (
                <Button variant="border" width="fill" onPress={on.signOut}>
                    {props.signOut}
                </Button>
            )}
        </Stack>
    </Drawer>
)

/** The places the phone's bar has no room for, the language, and the reader's own account with the way out. */
export const SiteMoreDrawerBase = (props: SiteMoreDrawerBaseProps): ReactElement => <SiteMoreDrawerFace {...props} />
