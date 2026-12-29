import {
    Alert,
    AlertDialog,
    Button,
    EmptyNotice,
    Page,
    Section,
    Stack,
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
    readonly detail: string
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
    detail: id,
    soft: "var(--color-blue-100)",
    ink: "var(--color-blue-800)",
    isCurrent: false,
    menuLabel: id,
}))

const rowOf = ({ props, on }: ProfileChooserBaseProps, profile: ChooserProfile, isOnly: boolean): ListRowData => ({
    id: profile.id,
    title: profile.name,
    description: profile.detail,
    leading: { avatar: { name: profile.name, seed: profile.id, tone: { soft: profile.soft, ink: profile.ink } } },
    ...(profile.isCurrent
        ? { badges: [{ label: props.words.current, tone: "accent" }] }
        : { action: { label: props.words.choose, press: () => on.choose(profile.id), variant: "border" } }),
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
                caption={props.props.words.shared}
                count={profiles.length}
                isLoading={isLoading}
                items={profiles.map((profile) => rowOf(props, profile, profiles.length === 1))}
                empty={props.props.words.empty}
            />
        )}
    />
)

/** The played people: choose who you are, and make, change or delete one. */
export const ProfileChooserBase = (props: ProfileChooserBaseProps): ReactElement => {
    const { props: view, on } = props
    const isNobody = "items" in view.profiles && view.profiles.items?.length === 0
    const hasCreate = !isNobody && view.profiles.isError !== true
    return (
        <Page
            header={{
                title: view.words.pageTitle,
                description: view.words.intro,
                breadcrumbs: "root",
                ...(hasCreate
                    ? {
                          actions: (
                              <Button variant="primary" onPress={on.create}>
                                  {view.words.create}
                              </Button>
                          ),
                      }
                    : {}),
            }}
            measure="reading"
        >
            <Stack gap="section">
                {view.isChoosingFirst && !isNobody ? <Alert kind="callout" title={view.words.chooseFirst} /> : null}
                {isNobody ? (
                    <EmptyNotice message={view.words.empty} actionLabel={view.words.create} onAction={on.create} />
                ) : (
                    <People {...props} />
                )}
            </Stack>
            <ProfileDialog
                form={view.form}
                words={view.words}
                colorOptions={view.colorOptions}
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
            />
        </Page>
    )
}
