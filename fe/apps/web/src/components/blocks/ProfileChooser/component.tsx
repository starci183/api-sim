import {
    Alert,
    AlertDialog,
    Button,
    Cluster,
    EmptyNotice,
    Page,
    PinnedActionBar,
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
    /** The name of the row's menu. */
    readonly menuLabel: string
}

/** The words of the page. */
export interface ProfileChooserWords extends ProfileDialogWords {
    readonly pageTitle: string
    readonly intro: string
    readonly create: string
    readonly chooseFirst: string
    readonly title: string
    readonly shared: string
    readonly choose: string
    readonly current: string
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
    /** On a phone the row's command stands under its text and the page's command at the lower end. */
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

/** What the line under the title needs. */
type LeadProps = ProfileChooserBaseProps & { readonly hasCreate: boolean }

/** The shape of the rows while the list is read. */
const PLACEHOLDER: ReadonlyArray<ChooserProfile> = ["1", "2", "3", "4", "5"].map((id) => ({
    id,
    name: id,
    email: id,
    phone: id,
    soft: "var(--color-blue-100)",
    ink: "var(--color-blue-800)",
    isCurrent: false,
    menuLabel: id,
}))

/** The email and the phone of a row: one line on a wide screen, one under the other on a phone. */
const detailOf = (email: string, phone: string, isPhone: boolean): ListRowData["description"] =>
    isPhone ? (
        <Stack gap="identity">
            <Text tone="muted">{email}</Text>
            <Text tone="muted">{phone}</Text>
        </Stack>
    ) : (
        `${email} · ${phone}`
    )

/** The row's command: at the row's end on a wide screen, under the row's text on a phone. */
const chooseOf = (label: string, choose: () => void, isPhone: boolean): Pick<ListRowData, "action" | "detail"> =>
    isPhone
        ? {
              detail: (
                  <Cluster gap="inline">
                      <Button variant="border" onPress={choose}>
                          {label}
                      </Button>
                  </Cluster>
              ),
          }
        : { action: { label, press: choose, variant: "border" } }

const rowOf = ({ props, on }: ProfileChooserBaseProps, profile: ChooserProfile, isOnly: boolean): ListRowData => ({
    id: profile.id,
    title: profile.name,
    description: detailOf(profile.email, profile.phone, props.isPhone),
    leading: { avatar: { name: profile.name, seed: profile.id, tone: { soft: profile.soft, ink: profile.ink } } },
    ...(profile.isCurrent
        ? { badges: [{ label: props.words.current, tone: "accent" }] }
        : chooseOf(props.words.choose, () => on.choose(profile.id), props.isPhone)),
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
})

const People = (props: ProfileChooserBaseProps): ReactElement => (
    <SlotView
        slot={props.props.profiles}
        placeholder={PLACEHOLDER}
        labels={props.props.labels}
        onRetry={props.on.retry}
        render={(profiles, isLoading) => (
            <Section
                kind="list"
                title={props.props.words.title}
                count={profiles.length}
                isLoading={isLoading}
                // Between the head and the card: the sentence is read before the list it is about.
                filter={
                    <Text role="caption" tone="muted">
                        {props.props.words.shared}
                    </Text>
                }
                items={profiles.map((profile) => rowOf(props, profile, profiles.length === 1))}
                empty={props.props.words.empty}
            />
        )}
    />
)

/** The line under the title with the command that makes a person beside it; on a phone the command is pinned below. */
const Lead = ({ props, on, hasCreate }: LeadProps): ReactElement => (
    <Cluster gap="row" justify="between" align="start" wrap={false}>
        <Text tone="muted">{props.words.intro}</Text>
        {hasCreate && !props.isPhone ? (
            <Button variant="primary" onPress={on.create}>
                {props.words.create}
            </Button>
        ) : null}
    </Cluster>
)

/** The page's command at the lower edge of a phone, as on the connect page. */
const PinnedCreate = ({ props, on }: ProfileChooserBaseProps): ReactElement => (
    <PinnedActionBar label={props.words.create}>
        <Button variant="primary" width="fill" onPress={on.create}>
            {props.words.create}
        </Button>
    </PinnedActionBar>
)

/** The played people: choose who you are, and make, change or delete one. */
export const ProfileChooserBase = (props: ProfileChooserBaseProps): ReactElement => {
    const { props: view, on } = props
    const isNobody = "items" in view.profiles && view.profiles.items?.length === 0
    const hasCreate = !isNobody && view.profiles.isError !== true
    return (
        <Page header={{ title: view.words.pageTitle, breadcrumbs: "root" }}>
            {/* The outer column stands on the title's start edge; the inner one keeps its full width inside it. */}
            <Stack gap="region" measure="reading" align="start">
                <Stack gap="section" measure="reading">
                    <Lead {...props} hasCreate={hasCreate} />
                    {view.isChoosingFirst && !isNobody ? <Alert kind="callout" title={view.words.chooseFirst} /> : null}
                    {isNobody ? (
                        <EmptyNotice message={view.words.empty} actionLabel={view.words.create} onAction={on.create} />
                    ) : (
                        <People {...props} />
                    )}
                </Stack>
            </Stack>
            {hasCreate && view.isPhone ? <PinnedCreate {...props} /> : null}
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
        </Page>
    )
}
