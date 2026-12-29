import {
    Alert,
    AlertDialog,
    Button,
    Dialog,
    Section,
    Stack,
    type ActOutcome,
    type ListRowData,
} from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ProfileFields, type ProfileColorOption } from "@/components/composites/ProfileFields"
import { SlotView } from "@/components/composites/SlotView"
import type { DataSlot, SlotLabels } from "@/modules/types"

/** One profile as the list shows it. */
export interface ChooserProfile {
    readonly id: string
    readonly name: string
    readonly detail: string
    /** The token of the avatar's plate. */
    readonly soft: `var(--${string})`
    /** The token of the avatar's letters. */
    readonly ink: `var(--${string})`
    readonly isCurrent: boolean
}

/** The words of the chooser. */
export interface ProfileChooserWords {
    readonly title: string
    readonly choose: string
    readonly current: string
    readonly create: string
    readonly edit: string
    readonly remove: string
    readonly menu: string
    readonly empty: string
    readonly save: string
    readonly close: string
    readonly createTitle: string
    readonly editTitle: string
    readonly removeTitle: string
    readonly removeDescription: string
    readonly cancel: string
    readonly name: string
    readonly email: string
    readonly phone: string
    readonly color: string
}

/** One input of the open form. */
export interface ChooserInput {
    readonly value: string
    readonly errorMessage?: string | undefined
}

/** The open profile form. */
export interface ChooserForm {
    readonly isEditing: boolean
    readonly name: ChooserInput
    readonly emailName: ChooserInput
    readonly emailEnding: string
    readonly phone: ChooserInput
    readonly color: ChooserInput
}

/** What the chooser draws. */
export interface ProfileChooserView {
    readonly words: ProfileChooserWords
    readonly profiles: DataSlot<ReadonlyArray<ChooserProfile>>
    readonly labels: SlotLabels
    /** Rows carry edit and delete. */
    readonly isManageable: boolean
    /** No profile is chosen: making one stands before the list. */
    readonly isCreateFirst: boolean
    readonly form: ChooserForm | null
    readonly colorOptions: ReadonlyArray<ProfileColorOption>
    readonly isRemoving: boolean
    readonly isPending: boolean
    readonly problem: string
}

/** What the chooser reports. */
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

const rowOf = ({ props, on }: ProfileChooserBaseProps, profile: ChooserProfile): ListRowData => ({
    id: profile.id,
    title: profile.name,
    description: profile.detail,
    leading: { avatar: { name: profile.name, seed: profile.id, tone: { soft: profile.soft, ink: profile.ink } } },
    ...(profile.isCurrent ? { badges: [{ label: props.words.current, tone: "accent" }] } : {}),
    action: { label: props.words.choose, press: () => on.choose(profile.id), variant: "border" },
    ...(props.isManageable
        ? {
              menu: {
                  label: `${props.words.menu} ${profile.name}`,
                  entries: [
                      { id: "edit", label: props.words.edit, onAction: () => on.edit(profile.id) },
                      {
                          id: "remove",
                          label: props.words.remove,
                          tone: "danger",
                          onAction: () => on.askRemove(profile.id),
                      },
                  ],
              },
          }
        : {}),
})

const Editor = ({ props, on }: ProfileChooserBaseProps): ReactElement => (
    <Dialog
        title={props.form?.isEditing ? props.words.editTitle : props.words.createTitle}
        isOpen={props.form !== null}
        onOpenChange={(isOpen) => (isOpen ? undefined : on.close())}
        closeLabel={props.words.close}
        footer={
            <Button variant="primary" onPress={on.save} isPending={props.isPending}>
                {props.words.save}
            </Button>
        }
    >
        {props.form === null ? null : (
            <Stack gap="row">
                <ProfileFields
                    name={{
                        ...props.form.name,
                        label: props.words.name,
                        onChange: (value) => on.change("name", value),
                    }}
                    emailName={{
                        ...props.form.emailName,
                        label: props.words.email,
                        onChange: (value) => on.change("emailName", value),
                    }}
                    emailEnding={props.form.emailEnding}
                    phone={{
                        ...props.form.phone,
                        label: props.words.phone,
                        onChange: (value) => on.change("phone", value),
                    }}
                    color={{
                        ...props.form.color,
                        label: props.words.color,
                        onChange: (value) => on.change("color", value),
                    }}
                    colorOptions={props.colorOptions}
                />
                {props.problem === "" ? null : <Alert tone="negative" title={props.problem} />}
            </Stack>
        )}
    </Dialog>
)

const CreateRow = ({ props, on }: ProfileChooserBaseProps): ReactElement => (
    <Stack gap="inline" align="start">
        <Button variant={props.isCreateFirst ? "primary" : "border"} onPress={on.create}>
            {props.words.create}
        </Button>
    </Stack>
)

const ProfileChooserView = ({ props, on }: ProfileChooserBaseProps): ReactElement => (
    <Stack gap="section">
        {props.isCreateFirst ? <CreateRow props={props} on={on} /> : null}
        <SlotView
            slot={props.profiles}
            placeholder={[]}
            labels={props.labels}
            onRetry={on.retry}
            render={(profiles) => (
                <Section
                    kind="list"
                    title={props.words.title}
                    items={profiles.map((profile) => rowOf({ props, on }, profile))}
                    empty={props.words.empty}
                />
            )}
        />
        {props.isCreateFirst ? null : <CreateRow props={props} on={on} />}
        <Editor props={props} on={on} />
        <AlertDialog
            title={props.words.removeTitle}
            description={props.words.removeDescription}
            tone="negative"
            confirmLabel={props.words.remove}
            cancelLabel={props.words.cancel}
            isOpen={props.isRemoving}
            onOpenChange={(isOpen) => (isOpen ? undefined : on.close())}
            onConfirm={on.remove}
        />
    </Stack>
)

/** The list of profiles with a way to add one; where managing is on, each row can be changed or deleted. */
export const ProfileChooserBase = (props: ProfileChooserBaseProps): ReactElement => <ProfileChooserView {...props} />
