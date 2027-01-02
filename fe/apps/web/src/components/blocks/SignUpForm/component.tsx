import { Button, Form, Input } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { EntryTask } from "@/components/frames/EntryTask"
import type { EntryTaskView, EntryWayView } from "@/modules/types"

/** The words of the sign-up form, what the server said of a field and whether a request runs. */
export interface SignUpFormView {
    readonly task: EntryTaskView
    /** The way to sign-in, the one thing left to do when nobody can make an account; undefined while the form stands. */
    readonly closed: EntryWayView | undefined
    readonly formId: string
    readonly nameLabel: string
    readonly emailLabel: string
    readonly emailPlaceholder: string
    readonly passwordLabel: string
    readonly passwordHint: string
    readonly revealLabel: string
    readonly hideLabel: string
    readonly submitLabel: string
    readonly isPending: boolean
    /** What the server said of the email just sent, or undefined. */
    readonly emailError: string | undefined
    /** What the server said of the password just sent, or undefined. */
    readonly passwordError: string | undefined
}

/** What the sign-up form reports. */
export interface SignUpFormActions {
    readonly submit: (input: FormData) => void
    /** The reader changes the email, so what the server said of the last one is over. */
    readonly amendEmail: () => void
    /** The same for the password. */
    readonly amendPassword: () => void
    readonly retry: () => void
    readonly startGoogle: () => void
}

/** Props for {@link SignUpFormBase}. */
export type SignUpFormBaseProps = {
    readonly props: SignUpFormView
    readonly on: SignUpFormActions
}

const SignUpFields = ({ props, on }: SignUpFormBaseProps): ReactElement => (
    <Form id={props.formId} label={props.task.title} isPending={props.isPending} onSubmit={on.submit}>
        <Input id="sign-up-name" name="name" kind="text" autoComplete="name" label={props.nameLabel} />
        <Input
            id="sign-up-email"
            name="email"
            kind="email"
            label={props.emailLabel}
            placeholder={props.emailPlaceholder}
            errorMessage={props.emailError}
            onValueChange={on.amendEmail}
            isRequired
        />
        <Input
            id="sign-up-password"
            name="password"
            kind="newPassword"
            label={props.passwordLabel}
            description={props.passwordHint}
            errorMessage={props.passwordError}
            onValueChange={on.amendPassword}
            revealLabel={props.revealLabel}
            hideLabel={props.hideLabel}
            isRequired
        />
        <Button type="submit" variant="primary" width="fill" isPending={props.isPending}>
            {props.submitLabel}
        </Button>
    </Form>
)

const SignUpFormFace = ({ props, on }: SignUpFormBaseProps): ReactElement => (
    <EntryTask {...props.task} onGoogle={on.startGoogle} onRetry={on.retry}>
        {props.closed === undefined ? (
            <SignUpFields props={props} on={on} />
        ) : (
            <Button variant="primary" width="fill" href={props.closed.href}>
                {props.closed.label}
            </Button>
        )}
    </EntryTask>
)

/** Draws the sign-up form without reading the session, the address or the server. */
export const SignUpFormBase = (props: SignUpFormBaseProps): ReactElement => <SignUpFormFace {...props} />
