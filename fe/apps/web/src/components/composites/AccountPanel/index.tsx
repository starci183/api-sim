import { Divider, ListBox, Section, Stack, Tabs, Text, type PrimaryTabItems } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { Icon } from "@/components/leaves/Icon"

/** The words and places of the panel. */
export interface AccountPanelWords {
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

/** The panel's words and what it reports. */
type AccountPanelProps = {
    readonly words: AccountPanelWords
    /** The played person, by picture, name and address. */
    readonly person: ReactElement
    /** A row of the panel led somewhere. */
    readonly onLeave: () => void
    readonly onLanguage: (locale: string) => void
    readonly onSignOut: () => void
}

/** Two people who are never mixed: the one being played, who is made up, and the reader's own account with the way out; the language stands between them. */
export const AccountPanel = (props: AccountPanelProps): ReactElement => (
    <Stack gap="section">
        <Stack gap="row">
            <Text role="caption" tone="muted">
                {props.words.playingLabel}
            </Text>
            {props.person}
            <ListBox
                label={props.words.playingLabel}
                selectionMode="none"
                size="sm"
                items={[
                    {
                        id: "switch",
                        label: props.words.switchPerson,
                        leading: <Icon name="switch" />,
                        href: props.words.switchHref,
                    },
                    {
                        id: "docs",
                        label: props.words.docs,
                        leading: <Icon name="document" />,
                        href: props.words.docsHref,
                    },
                ]}
                onAction={props.onLeave}
            />
        </Stack>
        <Section
            kind="list"
            layout="settings"
            ariaLabel={props.words.languageLabel}
            empty={null}
            items={[
                {
                    id: "language",
                    title: props.words.languageLabel,
                    control: (
                        <Tabs
                            appearance="primary"
                            label={props.words.languageLabel}
                            items={props.words.languages}
                            selectedKey={props.words.language}
                            onSelect={props.onLanguage}
                        />
                    ),
                },
            ]}
        />
        <Divider semantics="presentation" />
        <Stack gap="row">
            <Stack gap="identity">
                <Text role="caption" tone="muted">
                    {props.words.accountLabel}
                </Text>
                <Text>{props.words.account}</Text>
            </Stack>
            <ListBox
                label={props.words.accountLabel}
                selectionMode="none"
                size="sm"
                items={[{ id: "signOut", label: props.words.signOut, leading: <Icon name="signOut" /> }]}
                onAction={props.onSignOut}
            />
        </Stack>
    </Stack>
)
