import { Input, RadioGroup, Stack } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** One input of the profile form: its value, its words and what it reports. */
interface ProfileInput {
    readonly label: string
    readonly value: string
    readonly errorMessage?: string | undefined
    readonly onChange: (value: string) => void
}

/** One avatar colour to pick. */
export interface ProfileColorOption {
    readonly id: string
    readonly label: string
    readonly color: string
}

/** What the profile form draws. */
type ProfileFieldsProps = {
    readonly name: ProfileInput
    /** The part of the address before the fixed ending. */
    readonly emailName: ProfileInput
    /** The sentence that says how the address ends. */
    readonly emailEnding: string
    readonly phone: ProfileInput
    readonly color: ProfileInput
    readonly colorOptions: ReadonlyArray<ProfileColorOption>
}

/** The fields of a profile: name, address, phone and avatar colour. There is no password. */
export const ProfileFields = (props: ProfileFieldsProps): ReactElement => (
    <Stack gap="row">
        <Input
            id="profile-name"
            name="name"
            label={props.name.label}
            autoComplete="off"
            value={props.name.value}
            onValueChange={props.name.onChange}
            {...(props.name.errorMessage ? { errorMessage: props.name.errorMessage, isInvalid: true } : {})}
        />
        <Input
            id="profile-email"
            name="emailName"
            label={props.emailName.label}
            description={props.emailEnding}
            autoComplete="off"
            value={props.emailName.value}
            onValueChange={props.emailName.onChange}
            {...(props.emailName.errorMessage ? { errorMessage: props.emailName.errorMessage, isInvalid: true } : {})}
        />
        <Input
            id="profile-phone"
            name="phone"
            kind="tel"
            label={props.phone.label}
            autoComplete="off"
            value={props.phone.value}
            onValueChange={props.phone.onChange}
            {...(props.phone.errorMessage ? { errorMessage: props.phone.errorMessage, isInvalid: true } : {})}
        />
        <RadioGroup
            label={props.color.label}
            options={props.colorOptions.map((each) => ({ value: each.id, label: each.label, color: each.color }))}
            value={props.color.value}
            onValueChange={props.color.onChange}
        />
    </Stack>
)
