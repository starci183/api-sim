import { Alert, Button, Dialog, Input, RadioGroup, Stack } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** One input of the open form. */
interface ProfileDialogInput {
    readonly value: string
    readonly errorMessage?: string | undefined
}

/** One avatar colour to pick. */
export interface ProfileColorOption {
    readonly id: string
    readonly label: string
    readonly color: string
}

/** The values of the open form. */
export interface ProfileDialogForm {
    readonly isEditing: boolean
    readonly name: ProfileDialogInput
    readonly emailName: ProfileDialogInput
    readonly emailEnding: string
    readonly phone: ProfileDialogInput
    readonly color: ProfileDialogInput
}

/** The words of the dialog. */
export interface ProfileDialogWords {
    readonly createTitle: string
    readonly editTitle: string
    readonly createSave: string
    readonly editSave: string
    readonly discard: string
    readonly close: string
    readonly name: string
    readonly email: string
    readonly phone: string
    readonly color: string
}

/** What the dialog draws: it is open while there is a form. */
type ProfileDialogProps = {
    readonly form: ProfileDialogForm | null
    readonly words: ProfileDialogWords
    readonly colorOptions: ReadonlyArray<ProfileColorOption>
    readonly isPending: boolean
    /** On a phone the footer's buttons stack, the primary one first. */
    readonly isPhone: boolean
    /** The sentence of a save the server refused; an empty string when there is none. */
    readonly problem: string
    readonly onChange: (key: string, value: string) => void
    readonly onSave: () => void
    readonly onClose: () => void
}

/** How a field with a fault is drawn. */
interface FieldFault {
    readonly errorMessage?: string
    readonly isInvalid?: boolean
}

const invalidOf = (input: ProfileDialogInput): FieldFault =>
    input.errorMessage ? { errorMessage: input.errorMessage, isInvalid: true } : {}

/** What the dialog's footer draws. */
type FooterProps = Pick<ProfileDialogProps, "words" | "isPending" | "isPhone" | "onSave" | "onClose"> & {
    readonly isEditing: boolean
}

/** Saving, and dropping the changes of a person being edited. */
const Footer = (props: FooterProps): ReactElement => {
    const { words } = props
    const discard = props.isEditing ? (
        <Button variant="border" onPress={props.onClose}>
            {words.discard}
        </Button>
    ) : null
    const save = (
        <Button variant="primary" onPress={props.onSave} isPending={props.isPending}>
            {props.isEditing ? words.editSave : words.createSave}
        </Button>
    )
    return (
        <>
            {props.isPhone ? save : discard}
            {props.isPhone ? discard : save}
        </>
    )
}

/** Making or changing one played person, over the screen it was asked from. There is no password. */
export const ProfileDialog = (props: ProfileDialogProps): ReactElement => {
    const { form, words } = props
    return (
        <Dialog
            title={form?.isEditing ? words.editTitle : words.createTitle}
            isOpen={form !== null}
            onOpenChange={(isOpen) => (isOpen ? undefined : props.onClose())}
            closeLabel={words.close}
            footer={
                <Footer
                    words={words}
                    isEditing={form?.isEditing === true}
                    isPending={props.isPending}
                    isPhone={props.isPhone}
                    onSave={props.onSave}
                    onClose={props.onClose}
                />
            }
        >
            {form === null ? null : (
                <Stack gap="row">
                    <Input
                        id="profile-name"
                        name="name"
                        label={words.name}
                        autoComplete="off"
                        value={form.name.value}
                        onValueChange={(value) => props.onChange("name", value)}
                        {...invalidOf(form.name)}
                    />
                    <Input
                        id="profile-email"
                        name="emailName"
                        description={form.emailEnding}
                        label={words.email}
                        autoComplete="off"
                        value={form.emailName.value}
                        onValueChange={(value) => props.onChange("emailName", value)}
                        {...invalidOf(form.emailName)}
                    />
                    <Input
                        id="profile-phone"
                        name="phone"
                        kind="tel"
                        label={words.phone}
                        autoComplete="off"
                        value={form.phone.value}
                        onValueChange={(value) => props.onChange("phone", value)}
                        {...invalidOf(form.phone)}
                    />
                    <RadioGroup
                        label={words.color}
                        options={props.colorOptions.map((each) => ({
                            value: each.id,
                            label: each.label,
                            color: each.color,
                        }))}
                        value={form.color.value}
                        onValueChange={(value) => props.onChange("color", value)}
                    />
                    {props.problem === "" ? null : <Alert tone="negative" title={props.problem} />}
                </Stack>
            )}
        </Dialog>
    )
}
