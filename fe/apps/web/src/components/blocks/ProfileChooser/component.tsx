import {
    Alert,
    AlertDialog,
    Button,
    EmptyNotice,
    Page,
    Pane,
    PaneGrid,
    PaneHeader,
    PaneSection,
    Section,
    Stack,
    Text,
    type ActOutcome,
    type ListRowData,
} from "@starci/grammar/common"
import type { ReactElement } from "react"
import {
    ProfileDialog,
    type ProfileColorOption,
    type ProfileDialogForm,
    type ProfileDialogWords,
} from "@/components/composites/ProfileDialog"
import { SlotView } from "@/components/composites/SlotView"
import { VendorColumn } from "@/components/frames/VendorColumn"
import type { DataSlot, SlotLabels } from "@/modules/types"

/** One person as the list shows them. */
export interface ChooserProfile {
    readonly id: string
    readonly name: string
    readonly email: string
    readonly phone: string
    /** The token of the avatar's plate. */
    readonly soft: `var(--${string})`
    /** The token of the avatar's letters. */
    readonly ink: `var(--${string})`
    readonly isCurrent: boolean
    /** False for a person everybody plays, whom only an operator changes: the row has no menu. */
    readonly canChange: boolean
    /** The name of the row's menu. */
    readonly menuLabel: string
}

/** The words of the page. */
export interface ProfileChooserWords extends ProfileDialogWords {
    readonly pageTitle: string
    readonly intro: string
    readonly create: string
    readonly chooseFirst: string
    /** Over the person in use. */
    readonly currentTitle: string
    /** Over everybody else. */
    readonly othersTitle: string
    readonly shared: string
    readonly choose: string
    readonly edit: string
    readonly remove: string
    readonly lastOne: string
    readonly empty: string
    readonly removeTitle: string
    readonly removeDescription: string
    readonly confirmRemove: string
    readonly cancel: string
}

/** What the page draws. */
export interface ProfileChooserView {
    readonly words: ProfileChooserWords
    readonly profiles: DataSlot<ReadonlyArray<ChooserProfile>>
    readonly labels: SlotLabels
    /** Nobody is chosen: the page says what to do. */
    readonly isChoosingFirst: boolean
    readonly form: ProfileDialogForm | null
    readonly colorOptions: ReadonlyArray<ProfileColorOption>
    readonly isRemoving: boolean
    readonly isPending: boolean
    readonly problem: string
    /** On a phone a row's email and phone stand on two lines. */
    readonly isPhone: boolean
}

/** What the page reports. */
export interface ProfileChooserActions {
    readonly choose: (id: string) => void
    readonly create: () => void
    readonly edit: (id: string) => void
    readonly askRemove: (id: string) => void
    readonly change: (key: string, value: string) => void
    readonly save: () => void
    readonly remove: () => Promise<ActOutcome>
    readonly close: () => void
    readonly retry: () => void
}

/** Props for {@link ProfileChooserBase}. */
export type ProfileChooserBaseProps = {
    readonly props: ProfileChooserView
    readonly on: ProfileChooserActions
}

/** The shape of the rows while the list is read. */
const PLACEHOLDER: ReadonlyArray<ChooserProfile> = ["1", "2", "3", "4", "5"].map((id) => ({
    id,
    name: id,
    email: id,
    phone: id,
    soft: "var(--color-blue-100)",
    ink: "var(--color-blue-800)",
    isCurrent: id === "1",
    canChange: true,
    menuLabel: id,
}))

/** The email and the phone of a row: one line on a wide screen, one under the other on a phone. */
const detailOf = (email: string, phone: string, isPhone: boolean): ListRowData["description"] =>
    isPhone ? (
        <Stack gap="identity">
            <Text role="caption" tone="muted">
                {email}
            </Text>
            <Text role="caption" tone="muted">
                {phone}
            </Text>
        </Stack>
    ) : (
        `${email} · ${phone}`
    )

/** One person as a row. The row of the person in use is marked and has no command of its own. */
const rowOf = ({ props, on }: ProfileChooserBaseProps, profile: ChooserProfile, isOnly: boolean): ListRowData => ({
    id: profile.id,
    title: profile.name,
    description: detailOf(profile.email, profile.phone, props.isPhone),
    leading: { avatar: { name: profile.name, seed: profile.id, tone: { soft: profile.soft, ink: profile.ink } } },
    ...(profile.isCurrent
        ? { isCurrent: true }
        : { action: { label: props.words.choose, press: () => on.choose(profile.id), variant: "border" } }),
    ...(profile.canChange
        ? {
              menu: {
                  label: profile.menuLabel,
                  entries: [
                      { id: "edit", label: props.words.edit, onAction: () => on.edit(profile.id) },
                      {
                          id: "remove",
                          label: props.words.remove,
                          tone: "danger",
                          isDisabled: isOnly,
                          ...(isOnly ? { description: props.words.lastOne } : {}),
                          onAction: () => on.askRemove(profile.id),
                      },
                  ],
              },
          }
        : {}),
})

type GroupsProps = ProfileChooserBaseProps & {
    readonly profiles: ReadonlyArray<ChooserProfile>
    readonly isLoading: boolean
}

/** The person in use, then everybody else with their count; a group with nobody in it is left out. */
const Groups = ({ profiles, isLoading, ...rest }: GroupsProps): ReactElement => {
    const { words } = rest.props
    const isOnly = profiles.length === 1
    const current = profiles.filter((profile) => profile.isCurrent)
    const others = profiles.filter((profile) => !profile.isCurrent)
    return (
        <Stack gap="section">
            {current.length === 0 ? null : (
                <Section
                    kind="list"
                    title={words.currentTitle}
                    isLoading={isLoading}
                    items={current.map((profile) => rowOf(rest, profile, isOnly))}
                    empty={null}
                />
            )}
            {others.length === 0 ? null : (
                <Section
                    kind="list"
                    title={words.othersTitle}
                    count={others.length}
                    // Between the head and the list: the sentence is read before the list it is about.
                    filter={
                        <Text role="caption" tone="muted">
                            {words.shared}
                        </Text>
                    }
                    isLoading={isLoading}
                    items={others.map((profile) => rowOf(rest, profile, isOnly))}
                    empty={null}
                />
            )}
        </Stack>
    )
}

const People = (props: ProfileChooserBaseProps): ReactElement => (
    <SlotView
        slot={props.props.profiles}
        placeholder={PLACEHOLDER}
        labels={props.props.labels}
        onRetry={props.on.retry}
        render={(profiles, isLoading) => <Groups profiles={profiles} isLoading={isLoading} {...props} />}
    />
)

/** True once the list is read and holds nobody. */
const isNobodyIn = (view: ProfileChooserView): boolean => "items" in view.profiles && view.profiles.items?.length === 0

/** The one heading of the page with the command that makes a person, then what a played person does. */
const Head = ({ props, on }: ProfileChooserBaseProps): ReactElement => {
    const hasCreate = !isNobodyIn(props) && props.profiles.isError !== true
    return (
        <Stack gap="inline">
            <PaneHeader
                headingLevel={1}
                title={props.words.pageTitle}
                {...(hasCreate
                    ? {
                          actions: (
                              <Button variant="primary" onPress={on.create}>
                                  {props.words.create}
                              </Button>
                          ),
                      }
                    : {})}
            />
            <Text tone="muted">{props.words.intro}</Text>
        </Stack>
    )
}

/** Under the head: the people, or the way to make the first one. */
const Body = (props: ProfileChooserBaseProps): ReactElement => (
    <Stack gap="section">
        <Head {...props} />
        {props.props.isChoosingFirst && !isNobodyIn(props.props) ? (
            <Alert kind="callout" title={props.props.words.chooseFirst} />
        ) : null}
        {isNobodyIn(props.props) ? (
            <EmptyNotice
                message={props.props.words.empty}
                actionLabel={props.props.words.create}
                onAction={props.on.create}
            />
        ) : (
            <People {...props} />
        )}
    </Stack>
)

/** The played people: choose who you are, and make, change or delete one. */
export const ProfileChooserBase = (props: ProfileChooserBaseProps): ReactElement => {
    const { props: view, on } = props
    return (
        <Page chrome="panes">
            <PaneGrid label={view.words.pageTitle} areas={["main"]}>
                <Pane area="main" content="full" scroll label={view.words.pageTitle}>
                    <PaneSection gap="section">
                        <VendorColumn>
                            <Body {...props} />
                        </VendorColumn>
                        <ProfileDialog
                            form={view.form}
                            words={view.words}
                            colorOptions={view.colorOptions}
                            isPhone={view.isPhone}
                            isPending={view.isPending}
                            problem={view.problem}
                            onChange={on.change}
                            onSave={on.save}
                            onClose={on.close}
                        />
                        <AlertDialog
                            title={view.words.removeTitle}
                            description={view.words.removeDescription}
                            tone="negative"
                            confirmLabel={view.words.confirmRemove}
                            cancelLabel={view.words.cancel}
                            isOpen={view.isRemoving}
                            onOpenChange={(isOpen) => (isOpen ? undefined : on.close())}
                            onConfirm={on.remove}
                        >
                            {view.problem === "" ? null : (
                                <Text tone="danger" live="assertive">
                                    {view.problem}
                                </Text>
                            )}
                        </AlertDialog>
                    </PaneSection>
                </Pane>
            </PaneGrid>
        </Page>
    )
}
