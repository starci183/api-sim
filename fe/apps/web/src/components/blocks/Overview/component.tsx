import {
    Accordion,
    Button,
    CodeBlock,
    Section,
    Stack,
    Text,
    type CodeBlockLabels,
    type SectionRow,
} from "@starci/grammar/common"
import type { ReactElement } from "react"
import { SlotView } from "@/components/composites/SlotView"
import { VendorTable, type AddressCopy, type VendorTableWords } from "@/components/composites/VendorTable"
import { ICON_SOURCES } from "@/components/leaves/Icon"
import type { DataSlot, OverviewAttention, OverviewRow, OverviewStep, SlotLabels } from "@/modules/types"

/** The words of the overview. */
export interface OverviewWords extends VendorTableWords {
    readonly attention: string
    readonly steps: string
    readonly stepDone: string
    readonly vendors: string
    readonly shared: string
    readonly connect: string
    readonly connectTitle: string
    readonly connectDescription: string
    readonly connectHref: string
    readonly origins: string
    readonly originsCount: string
}

/** What the overview draws. */
export interface OverviewView {
    readonly words: OverviewWords
    readonly vendors: DataSlot<ReadonlyArray<OverviewRow>>
    readonly labels: SlotLabels
    readonly attention: ReadonlyArray<OverviewAttention>
    readonly steps: ReadonlyArray<OverviewStep>
    /** The origins table as text to copy, empty until it is read. */
    readonly origins: string
    readonly codeLabels: Partial<CodeBlockLabels>
    readonly isPhone: boolean
    readonly copy: AddressCopy
    readonly isReplaying: boolean
    readonly isRestoring: boolean
}

/** What the overview reports. */
export interface OverviewActions {
    readonly command: (command: OverviewAttention["command"]) => void
    readonly retry: () => void
    readonly copy: (row: OverviewRow) => void
    readonly open: (id: string) => void
}

/** Props for {@link OverviewBase}. */
export type OverviewBaseProps = {
    readonly props: OverviewView
    readonly on: OverviewActions
}

/** Props of the steps list. */
type StepsProps = {
    readonly words: OverviewWords
    readonly steps: ReadonlyArray<OverviewStep>
    readonly labels: SlotLabels
}

/** Props of the table of vendors. */
type VendorsProps = {
    readonly words: OverviewWords
    readonly labels: SlotLabels
    readonly isPhone: boolean
    readonly rows: ReadonlyArray<OverviewRow>
    readonly isLoading: boolean
    readonly copy: AddressCopy
    readonly onCopy: (row: OverviewRow) => void
    readonly onOpen: (id: string) => void
}

/** Props of what stands under the table. */
type RestProps = {
    readonly words: OverviewWords
    readonly labels: SlotLabels
    readonly origins: string
    readonly codeLabels: Partial<CodeBlockLabels>
}

/** The six rows drawn as bones while the first read waits. */
const PLACEHOLDER: ReadonlyArray<OverviewRow> = (
    ["sepay", "meta", "google", "tiktok", "zalo", "telegram"] as const
).map((id) => ({
    id,
    name: id,
    path: "",
    origin: "http://127.0.0.1:4911",
    copyLabel: "",
    webhook: "https://app.example.test/hooks",
    latest: { failure: "", text: "200", note: "" },
    mode: "normal",
    isFaulty: false,
}))

/** One thing to look at; on a phone its button takes the whole width, under the sentence. */
const attentionRow = (props: OverviewBaseProps, item: OverviewAttention, isMain: boolean): SectionRow => {
    const variant = isMain ? "primary" : "border"
    const isPending = "replay" in item.command ? props.props.isReplaying : props.props.isRestoring
    const press = (): void => props.on.command(item.command)
    const action = { label: item.actionLabel, variant, isPending, press } as const
    if (!props.props.isPhone) return { id: item.id, title: item.sentence, action }
    const detail = (
        <Button variant={variant} width="fill" isPending={isPending} onPress={press}>
            {item.actionLabel}
        </Button>
    )
    return { id: item.id, title: item.sentence, detail }
}

/** What needs a look, shown only while something does; the first webhook that did not arrive leads. */
const Attention = (props: OverviewBaseProps): ReactElement | null => {
    const { attention, words, labels } = props.props
    if (attention.length === 0) return null
    const main = attention.find((each) => "replay" in each.command)?.id
    return (
        <Section
            kind="list"
            title={words.attention}
            count={attention.length}
            items={attention.map((item) => attentionRow(props, item, item.id === main))}
            empty={labels.empty}
        />
    )
}

const stepRow = (step: OverviewStep, doneWord: string): SectionRow => ({
    id: step.id,
    title: step.title,
    description: step.description,
    leading: step.isDone ? { icon: ICON_SOURCES.done } : { step: step.number },
    ...(step.isDone ? { value: doneWord } : {}),
    ...(step.action === null
        ? {}
        : {
              action: {
                  label: step.action.label,
                  href: step.action.href,
                  variant: step.action.isMain ? ("primary" as const) : ("border" as const),
              },
          }),
})

/** The three steps of connecting an app, on the first visit only. */
const Steps = (props: StepsProps): ReactElement | null => {
    const { steps, words, labels } = props
    if (steps.length === 0) return null
    return (
        <Section
            kind="list"
            title={words.steps}
            items={steps.map((step) => stepRow(step, words.stepDone))}
            empty={labels.empty}
        />
    )
}

/** The six vendors under their title, after the one line that says their data is shared. */
const Vendors = (props: VendorsProps): ReactElement => (
    <Section title={props.words.vendors}>
        <Stack gap="inline">
            <Text tone="muted">{props.words.shared}</Text>
            <VendorTable
                words={props.words}
                rows={props.rows}
                isLoading={props.isLoading}
                isPhone={props.isPhone}
                empty={props.labels.empty}
                copy={props.copy}
                onCopy={props.onCopy}
                onOpen={props.onOpen}
            />
        </Stack>
    </Section>
)

/** The door to connecting an AI, and the table of replaced hosts closed with how many it holds. */
const Rest = (props: RestProps): ReactElement => {
    const { words, origins, codeLabels, labels } = props
    return (
        <>
            <Section
                kind="list"
                ariaLabel={words.connect}
                items={[
                    {
                        id: "connect",
                        title: words.connectTitle,
                        description: words.connectDescription,
                        href: words.connectHref,
                    },
                ]}
                empty={labels.empty}
            />
            <Accordion
                label={words.origins}
                items={[
                    {
                        id: "origins",
                        title: words.origins,
                        summary: (
                            <Text tone="muted" isLoading={origins === ""}>
                                {words.originsCount}
                            </Text>
                        ),
                        content: <CodeBlock code={origins} language="json" labels={codeLabels} />,
                    },
                ]}
            />
        </>
    )
}

const OverviewView = (props: OverviewBaseProps): ReactElement => (
    <SlotView
        slot={props.props.vendors}
        placeholder={PLACEHOLDER}
        labels={props.props.labels}
        onRetry={props.on.retry}
        failedPage={{ reason: "offline" }}
        render={(rows, isLoading) => (
            <Stack gap="region">
                <Attention {...props} />
                <Steps words={props.props.words} steps={props.props.steps} labels={props.props.labels} />
                <Vendors
                    words={props.props.words}
                    labels={props.props.labels}
                    isPhone={props.props.isPhone}
                    rows={rows}
                    isLoading={isLoading}
                    copy={props.props.copy}
                    onCopy={props.on.copy}
                    onOpen={props.on.open}
                />
                <Rest
                    words={props.props.words}
                    labels={props.props.labels}
                    origins={props.props.origins}
                    codeLabels={props.props.codeLabels}
                />
            </Stack>
        )}
    />
)

/** What needs a look, the six vendors, the door to an AI and the table that redirects the real hosts. */
export const OverviewBase = (props: OverviewBaseProps): ReactElement => <OverviewView {...props} />
