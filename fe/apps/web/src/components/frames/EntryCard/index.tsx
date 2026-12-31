import {
    Alert,
    Button,
    Cluster,
    Divider,
    Heading,
    Link,
    SocialSignIn,
    Stack,
    SurfaceCard,
    Text,
} from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import type { EntryCardView, EntryGoogleView, EntryProblemView } from "@/modules/types"

/** What the card draws around the form, the form itself and what its buttons do. */
type EntryCardProps = EntryCardView & {
    readonly children: ReactNode
    readonly onGoogle: () => void
    readonly onRetry: () => void
}

/** The sentence of the last failure and the button that tries again. */
type EntryProblemProps = EntryProblemView & { readonly onRetry: () => void }

/** The way in with Google and what its button does. */
type EntryGoogleProps = EntryGoogleView & { readonly onChoose: () => void }

/** Google's button and the word under it; while the server is asked, their place, so that the form does not move when the button comes. */
const EntryGoogle = (props: EntryGoogleProps): ReactElement =>
    props.isWaiting ? (
        <Stack gap="row">
            <Button variant="border" width="fill" startBrand="google" isLoading>
                {props.label}
            </Button>
            <Divider label={props.divider} />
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

/** The one card of an entry page: its title, Google when it is on, what went wrong, the form and the way to the other page. */
export const EntryCard = (props: EntryCardProps): ReactElement => (
    <SurfaceCard measure="formCompact" ariaLabel={props.title}>
        <Stack gap="section">
            <Stack gap="identity" align="center">
                <Heading level={1} scale="title">
                    {props.title}
                </Heading>
                <Text tone="muted">{props.lead}</Text>
            </Stack>
            {props.googleProblem === undefined ? null : <Alert tone="negative" title={props.googleProblem} />}
            {props.google === undefined ? null : <EntryGoogle {...props.google} onChoose={props.onGoogle} />}
            {props.problem === undefined ? null : <EntryProblem {...props.problem} onRetry={props.onRetry} />}
            {props.children}
            {props.door === undefined ? null : (
                <Cluster gap="inline" justify="center">
                    <Text tone="muted">{props.door.question}</Text>
                    <Link href={props.door.href}>{props.door.label}</Link>
                </Cluster>
            )}
        </Stack>
    </SurfaceCard>
)
