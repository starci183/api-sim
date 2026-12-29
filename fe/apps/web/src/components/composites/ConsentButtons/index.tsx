import { Alert, Button, Stack } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** The words of the two buttons. */
export interface ConsentButtonsWords {
    readonly allow: string
    readonly deny: string
    readonly sending: string
    readonly sendFailed: string
}

/** The answer the page gives the app. */
type ConsentButtonsProps = {
    readonly words: ConsentButtonsWords
    /** The answer on its way; both buttons are locked while it travels. */
    readonly sending: "allow" | "deny" | null
    readonly isSendFailed: boolean
    readonly canAllow: boolean
    readonly canDeny: boolean
    readonly onAllow: () => void
    readonly onDeny: () => void
}

/** One of the two answers as its button draws it. */
type AnswerButtonProps = {
    readonly variant: "primary" | "border"
    readonly label: string
    readonly sendingLabel: string
    readonly isSending: boolean
    readonly isDisabled: boolean
    readonly onPress: () => void
}

const AnswerButton = (props: AnswerButtonProps): ReactElement => (
    <Button
        variant={props.variant}
        width="fill"
        onPress={props.onPress}
        isPending={props.isSending}
        isDisabled={props.isDisabled}
    >
        {props.isSending ? props.sendingLabel : props.label}
    </Button>
)

/** Allow or deny, with the sentence of an answer that did not arrive standing above the buttons. */
export const ConsentButtons = (props: ConsentButtonsProps): ReactElement => (
    <Stack gap="inline">
        {props.isSendFailed ? <Alert tone="negative" title={props.words.sendFailed} /> : null}
        <AnswerButton
            variant="primary"
            label={props.words.allow}
            sendingLabel={props.words.sending}
            isSending={props.sending === "allow"}
            isDisabled={!props.canAllow || props.sending === "deny"}
            onPress={props.onAllow}
        />
        <AnswerButton
            variant="border"
            label={props.words.deny}
            sendingLabel={props.words.sending}
            isSending={props.sending === "deny"}
            isDisabled={!props.canDeny || props.sending === "allow"}
            onPress={props.onDeny}
        />
    </Stack>
)
