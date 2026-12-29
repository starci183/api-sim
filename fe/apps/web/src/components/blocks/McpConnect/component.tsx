import {
    AlertDialog,
    Button,
    Cluster,
    EmptyNotice,
    PinnedActionBar,
    Section,
    Stack,
    SurfaceCard,
    Text,
    type ActOutcome,
} from "@starci/grammar/common"
import type { ReactElement } from "react"
import { McpCopied } from "@/components/composites/McpCopied"
import { McpHead } from "@/components/composites/McpHead"
import { McpKeys } from "@/components/composites/McpKeys"
import { McpMakeDialog } from "@/components/composites/McpMakeDialog"
import { McpPrompts } from "@/components/composites/McpPrompts"
import { McpReveal } from "@/components/composites/McpReveal"
import { McpRevokeQuestion } from "@/components/composites/McpRevokeQuestion"
import { McpSetup } from "@/components/composites/McpSetup"
import { McpTools } from "@/components/composites/McpTools"
import { SlotView } from "@/components/composites/SlotView"
import { ICON_SOURCES } from "@/components/leaves/Icon"
import type {
    McpCopiedView,
    McpDialogView,
    McpFirstRunView,
    McpHeadView,
    McpKeyRow,
    McpKeysView,
    McpLeaveView,
    McpPromptsView,
    McpRevealWords,
    McpRevokeView,
    McpSetupView,
    McpToolsView,
} from "@/modules/types"

/** The arrangements of the page: keys held, the account full, no key yet, a key just made, its text copied. */
export const MCP_CONNECT_SHAPES = ["keys", "limit", "first-run", "reveal", "copied"] as const

/** One arrangement of the page. */
export type McpConnectShape = (typeof MCP_CONNECT_SHAPES)[number]

/** What the block draws. */
export interface McpConnectView {
    readonly head: McpHeadView
    readonly setup: McpSetupView
    readonly keys: McpKeysView
    readonly prompts: McpPromptsView
    readonly tools: McpToolsView
    readonly firstRun: McpFirstRunView
    readonly reveal: McpRevealWords
    readonly copied: McpCopiedView
    readonly dialog: McpDialogView
    readonly revoke: McpRevokeView
    readonly leave: McpLeaveView
    readonly isPhone: boolean
}

/** What the block reports. */
export interface McpConnectActions {
    readonly pickClient: (client: string) => void
    readonly openMake: () => void
    readonly shutMake: () => void
    readonly changeName: (name: string) => void
    readonly submitName: () => void
    readonly askRevoke: (id: string) => void
    readonly revoke: () => Promise<ActOutcome>
    readonly keep: () => void
    readonly retry: () => void
    readonly copyPrompt: (id: string) => void
    readonly copySetup: () => void
    readonly copyKey: () => void
    readonly headerCopied: () => void
    readonly close: () => void
    readonly keepOpen: () => void
    readonly forget: () => Promise<ActOutcome>
    readonly done: () => void
}

/** Props for {@link McpConnectBase}. */
export type McpConnectBaseProps = {
    readonly shape: McpConnectShape
    readonly props: McpConnectView
    readonly on: McpConnectActions
}

type PartProps = Omit<McpConnectBaseProps, "shape">

type HeldProps = PartProps & {
    /** True when the account is full: the keys then come first. */
    readonly isFull: boolean
}

/** The rows drawn as bones before the first answer. */
const BONES: ReadonlyArray<McpKeyRow> = ["one", "two"].map((id) => ({
    id,
    name: id,
    created: id,
    lastUsedAt: null,
    expires: id,
}))

const Setup = ({ props, on }: PartProps): ReactElement => (
    <SurfaceCard label={props.setup.words.title}>
        <McpSetup {...props.setup} onPick={on.pickClient} onCopy={on.copySetup} />
    </SurfaceCard>
)

const Keys = ({ props, on }: PartProps): ReactElement => (
    <Section title={props.keys.words.title} {...(props.keys.meta === "" ? {} : { meta: props.keys.meta })}>
        <SlotView
            slot={props.keys.slot}
            placeholder={BONES}
            labels={props.keys.labels}
            failedCard={{ description: props.keys.failedDescription }}
            onRetry={on.retry}
            render={(rows, isLoading) => (
                <McpKeys
                    words={props.keys.words}
                    locale={props.keys.locale}
                    rows={rows}
                    isLoading={isLoading}
                    onRevoke={on.askRevoke}
                />
            )}
        />
    </Section>
)

/** The command of the page at the bottom edge of a phone, with the line about the shared data. */
const PinnedMake = ({ props, on }: PartProps): ReactElement => (
    <PinnedActionBar label={props.head.makeLabel}>
        <Stack gap="inline">
            <Text role="caption" tone="muted">
                {props.head.note}
            </Text>
            <Button
                variant="primary"
                width="fill"
                startGlyph="plus"
                isDisabled={props.head.isDisabled}
                onPress={on.openMake}
            >
                {props.head.makeLabel}
            </Button>
        </Stack>
    </PinnedActionBar>
)

const MakeDialog = ({ props, on }: PartProps): ReactElement => (
    <McpMakeDialog {...props.dialog} onShut={on.shutMake} onChange={on.changeName} onSubmit={on.submitName} />
)

const Held = ({ props, on, isFull }: HeldProps): ReactElement => {
    const keys = <Keys props={props} on={on} />
    const setup = <Setup props={props} on={on} />
    return (
        <Stack gap="section">
            <McpHead {...props.head} onMake={on.openMake} />
            {isFull ? keys : setup}
            {isFull ? setup : keys}
            <McpPrompts {...props.prompts} onCopy={on.copyPrompt} />
            <McpTools {...props.tools} />
            {props.isPhone && !isFull ? <PinnedMake props={props} on={on} /> : null}
            <MakeDialog props={props} on={on} />
            <McpRevokeQuestion {...props.revoke} onKeep={on.keep} onRevoke={on.revoke} />
        </Stack>
    )
}

const FirstRun = ({ props, on }: PartProps): ReactElement => (
    <Stack gap="section">
        <Stack gap="row">
            <EmptyNotice
                media={{ icon: ICON_SOURCES.key }}
                message={props.firstRun.title}
                description={props.firstRun.description}
                steps={[...props.firstRun.steps]}
            />
            {props.isPhone ? null : (
                <Stack gap="inline" align="center">
                    <Cluster gap="identity" justify="center">
                        <Button variant="primary" startGlyph="plus" onPress={on.openMake}>
                            {props.head.makeLabel}
                        </Button>
                    </Cluster>
                    <Text role="caption" tone="muted">
                        {props.head.note}
                    </Text>
                </Stack>
            )}
        </Stack>
        {props.isPhone ? <PinnedMake props={props} on={on} /> : null}
        <MakeDialog props={props} on={on} />
    </Stack>
)

const Reveal = ({ props, on }: PartProps): ReactElement => (
    <Stack gap="section">
        <McpReveal
            words={props.reveal}
            hasCommand={!props.isPhone}
            setup={
                <McpSetup
                    {...props.setup}
                    onPick={on.pickClient}
                    onCopy={on.copySetup}
                    onHeaderCopied={on.headerCopied}
                />
            }
            onCopy={on.copySetup}
            onCopyKey={on.copyKey}
            onClose={on.close}
        />
        {props.isPhone ? (
            <PinnedActionBar label={props.reveal.copyConfig}>
                <Button variant="primary" width="fill" onPress={on.copySetup}>
                    {props.reveal.copyConfig}
                </Button>
            </PinnedActionBar>
        ) : null}
        <AlertDialog
            title={props.leave.title}
            description={props.leave.description}
            tone="negative"
            cancelLabel={props.leave.stay}
            confirmLabel={props.leave.confirm}
            isOpen={props.leave.isOpen}
            onOpenChange={(isOpen) => (isOpen ? undefined : on.keepOpen())}
            onConfirm={on.forget}
        />
    </Stack>
)

const Copied = ({ props, on }: PartProps): ReactElement => (
    <Stack gap="section">
        <McpCopied
            {...props.copied}
            hasCommands={!props.isPhone}
            onCopyPrompt={() => on.copyPrompt("first")}
            onDone={on.done}
            onAgain={on.copySetup}
        />
        {props.isPhone ? (
            <PinnedActionBar label={props.copied.done}>
                <Stack gap="inline">
                    <Button width="fill" onPress={on.copySetup}>
                        {props.copied.again}
                    </Button>
                    <Button variant="primary" width="fill" onPress={on.done}>
                        {props.copied.done}
                    </Button>
                </Stack>
            </PinnedActionBar>
        ) : null}
    </Stack>
)

/** A part that is read, in one column from the start edge of the pane. */
const inColumn = (part: ReactElement): ReactElement => (
    <Stack gap="row" measure="reading" align="start">
        <Stack gap="inline" measure="reading">
            {part}
        </Stack>
    </Stack>
)

/** An account without a key is greeted in the middle of the page; everything else is read in one column. */
const McpConnectView = ({ shape, props, on }: McpConnectBaseProps): ReactElement => {
    switch (shape) {
        case "keys":
            return inColumn(<Held props={props} on={on} isFull={false} />)
        case "limit":
            return inColumn(<Held props={props} on={on} isFull />)
        case "first-run":
            return <FirstRun props={props} on={on} />
        case "reveal":
            return inColumn(<Reveal props={props} on={on} />)
        case "copied":
            return inColumn(<Copied props={props} on={on} />)
    }
}

/** The page "Connect AI": the keys of the assistant and how to set it up. */
export const McpConnectBase = (props: McpConnectBaseProps): ReactElement => <McpConnectView {...props} />
