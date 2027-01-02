import { Alert, Button, Cluster, Divider, EntryHead, Link, SocialSignIn, Stack, Text } from "@starci/grammar/common"
import { useId, type ReactElement, type ReactNode } from "react"
import { AppMark } from "@/components/leaves/AppMark"
import type { EntryGoogleView, EntryProblemView, EntryTaskView } from "@/modules/types"

/** What the page draws around the form, the form itself and what its buttons do. */
type EntryTaskProps = EntryTaskView & {
    readonly children: ReactNode
    readonly onGoogle: () => void
    readonly onRetry: () => void
}

/** The sentence of the last failure and the button that tries again. */
type EntryProblemProps = EntryProblemView & { readonly onRetry: () => void }

/** The way in with Google and what its button does. */
type EntryGoogleProps = EntryGoogleView & { readonly onChoose: () => void }

/** The side of the mark over the title, in pixels. */
const MARK_SIZE = 40

/** The word under the form and Google's button; while the server is asked, their place, so that the form does not move when the button comes. */
const EntryGoogle = (props: EntryGoogleProps): ReactElement =>
    props.isWaiting ? (
        <Stack gap="row">
            <Divider label={props.divider} />
            <Button variant="border" width="fill" startBrand="google" isLoading>
                {props.label}
            </Button>
        </Stack>
    ) : (
        <SocialSignIn
            providers={[{ id: "google", label: props.label }]}
            dividerLabel={props.divider}
            pendingLabel={props.pendingLabel}
            pendingId={props.isPending ? "google" : undefined}
            onChoose={props.onChoose}
        />
    )

const EntryProblem = (props: EntryProblemProps): ReactElement => (
    <Alert
        tone="negative"
        title={props.message}
        {...(props.retryLabel === undefined ? {} : { action: { label: props.retryLabel, onAction: props.onRetry } })}
    />
)

/**
 * The one task of an entry page, straight on the ground: the mark over the title, what went wrong, the form, Google when it is on and the way to
 * the other page. The entry frame spaces them.
 */
export const EntryTask = (props: EntryTaskProps): ReactElement => {
    const cutId = useId()
    return (
        <>
            <EntryHead
                identity={<AppMark cutId={cutId} size={MARK_SIZE} />}
                title={props.title}
                {...(props.description === undefined ? {} : { description: props.description })}
            />
            {props.googleProblem === undefined ? null : <Alert tone="negative" title={props.googleProblem} />}
            {props.problem === undefined ? null : <EntryProblem {...props.problem} onRetry={props.onRetry} />}
            {props.children}
            {props.google === undefined ? null : <EntryGoogle {...props.google} onChoose={props.onGoogle} />}
            {props.door === undefined ? null : (
                <Cluster gap="inline" justify="center">
                    <Text tone="muted">{props.door.question}</Text>
                    <Link href={props.door.href}>{props.door.label}</Link>
                </Cluster>
            )}
        </>
    )
}
