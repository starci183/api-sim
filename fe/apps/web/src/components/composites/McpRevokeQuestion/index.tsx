import { AlertDialog, RelativeTime, Text, type ActOutcome } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { McpRevokeView } from "@/modules/types"

/** What the question draws and reports. */
type McpRevokeQuestionProps = McpRevokeView & {
    readonly onKeep: () => void
    readonly onRevoke: () => Promise<ActOutcome>
}

/** Asks before a key is revoked, naming when it was last used. */
export const McpRevokeQuestion = (props: McpRevokeQuestionProps): ReactElement => {
    const description =
        props.lastUsedAt === "" ? (
            props.description
        ) : (
            <>
                {props.description} <RelativeTime dateTime={props.lastUsedAt} locale={props.locale} />
                {props.afterTime}
            </>
        )
    return (
        <AlertDialog
            title={props.title}
            description={description}
            tone="negative"
            cancelLabel={props.keep}
            confirmLabel={props.confirm}
            isOpen={props.isOpen}
            onOpenChange={(isOpen) => (isOpen ? undefined : props.onKeep())}
            onConfirm={props.onRevoke}
        >
            {props.problem === "" ? null : (
                <Text tone="danger" live="assertive">
                    {props.problem}
                </Text>
            )}
        </AlertDialog>
    )
}
