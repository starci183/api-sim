import { Alert, Cluster, Heading, Link, SocialSignIn, Stack, SurfaceCard, Text } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import type { EntryCardView, EntryProblemView } from "@/modules/types"

/** What the card draws around the form, the form itself and what its buttons do. */
type EntryCardProps = EntryCardView & {
    readonly children: ReactNode
    readonly onGoogle: () => void
    readonly onRetry: () => void
}

/** The sentence of the last failure and the button that tries again. */
type EntryProblemProps = EntryProblemView & { readonly onRetry: () => void }

const EntryProblem = (props: EntryProblemProps): ReactElement => (
    <Alert
        tone="negative"
        title={props.message}
        {...(props.retryLabel === undefined ? {} : { action: { label: props.retryLabel, onAction: props.onRetry } })}
    />
)

/** The one card of an entry page: its title, Google when it is on, what went wrong, the form and the way to the other page. */
export const EntryCard = (props: EntryCardProps): ReactElement => (
    <SurfaceCard measure="formCompact" ariaLabel={props.title}>
        <Stack gap="section">
            <Heading level={1} scale="title">
                {props.title}
            </Heading>
            {props.googleProblem === undefined ? null : <Alert tone="negative" title={props.googleProblem} />}
            {props.google === undefined ? null : (
                <SocialSignIn
                    providers={[{ id: "google", label: props.google.label }]}
                    dividerLabel={props.google.divider}
                    pendingLabel={props.google.pendingLabel}
                    pendingId={props.google.isPending ? "google" : undefined}
                    onChoose={props.onGoogle}
                />
            )}
            {props.problem === undefined ? null : <EntryProblem {...props.problem} onRetry={props.onRetry} />}
            {props.children}
            {props.door === undefined ? null : (
                <Cluster gap="inline" justify="center">
                    <Text role="caption" tone="muted">
                        {props.door.question}
                    </Text>
                    <Link href={props.door.href}>{props.door.label}</Link>
                </Cluster>
            )}
        </Stack>
    </SurfaceCard>
)
