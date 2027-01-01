import { Button, Form, Input } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { EntryTask } from "@/components/frames/EntryTask"
import type { EntryTaskView } from "@/modules/types"

/** The words of the sign-in form and whether a request runs. */
export interface SignInFormView {
    readonly task: EntryTaskView
    readonly formId: string
    readonly emailLabel: string
    readonly emailPlaceholder: string
    readonly passwordLabel: string
    readonly passwordHint: string
    readonly revealLabel: string
    readonly hideLabel: string
    readonly submitLabel: string
    readonly isPending: boolean
}

/** What the sign-in form reports. */
export interface SignInFormActions {
    readonly submit: (input: FormData) => void
    readonly retry: () => void
    readonly startGoogle: () => void
}

/** Props for {@link SignInFormBase}. */
export type SignInFormBaseProps = {
    readonly props: SignInFormView
    readonly on: SignInFormActions
}

const SignInFormFace = ({ props, on }: SignInFormBaseProps): ReactElement => (
    <EntryTask {...props.task} onGoogle={on.startGoogle} onRetry={on.retry}>
        <Form id={props.formId} label={props.task.title} isPending={props.isPending} onSubmit={on.submit}>
            <Input
                id="sign-in-email"
                name="email"
                kind="email"
                label={props.emailLabel}
                placeholder={props.emailPlaceholder}
                isRequired
            />
            <Input
                id="sign-in-password"
                name="password"
                kind="password"
                label={props.passwordLabel}
                description={props.passwordHint}
                revealLabel={props.revealLabel}
                hideLabel={props.hideLabel}
                isRequired
            />
            <Button type="submit" variant="primary" width="fill" isPending={props.isPending}>
                {props.submitLabel}
            </Button>
        </Form>
    </EntryTask>
)

/** Draws the sign-in form without reading the session, the address or the server. */
export const SignInFormBase = (props: SignInFormBaseProps): ReactElement => <SignInFormFace {...props} />
