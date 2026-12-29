import { Button, Stack, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** The words of a request that cannot be answered. */
export interface ConsentNoticeWords {
    readonly failedBody: string
    readonly retry: string
    readonly unusableBody: string
    readonly fixTitle: string
    readonly fixes: ReadonlyArray<string>
    readonly openLog: string
}

/** Why nothing can be answered, and what to do about it. */
type ConsentNoticeProps = {
    readonly words: ConsentNoticeWords
    /** `server`: the server did not answer. `request`: the request is missing, wrong or used. */
    readonly cause: "server" | "request"
    readonly logHref: string
    readonly onRetry: () => void
}

/** The body of the card when there is nothing to answer: nothing has been sent to the app. */
export const ConsentNotice = (props: ConsentNoticeProps): ReactElement => {
    const { words } = props
    if (props.cause === "server") {
        return (
            <>
                <Text>{words.failedBody}</Text>
                <Button variant="border" width="fill" onPress={props.onRetry}>
                    {words.retry}
                </Button>
            </>
        )
    }
    return (
        <>
            <Text>{words.unusableBody}</Text>
            <Stack gap="inline">
                <Text isStrong>{words.fixTitle}</Text>
                {words.fixes.map((fix) => (
                    <Text key={fix}>{fix}</Text>
                ))}
            </Stack>
            <Button variant="primary" width="fill" href={props.logHref}>
                {words.openLog}
            </Button>
        </>
    )
}
