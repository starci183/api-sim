import { Alert, Grid, Section, Stack, type ListRowData } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { SlotView } from "@/components/composites/SlotView"
import { VendorRows, type AddressCopy, type VendorRowWords } from "@/components/composites/VendorRows"
import { ICON_SOURCES } from "@/components/leaves/Icon"
import { API_VENDOR_IDS, VENDOR_GROUPS, type VendorGroupId } from "@/modules/config"
import type { DataSlot, OverviewBroken, OverviewRow, OverviewStep, SlotLabels } from "@/modules/types"

/** The words of the overview. */
export interface OverviewWords extends VendorRowWords {
    readonly resend: string
    readonly openLog: string
    readonly addresses: string
    readonly steps: string
    readonly stepDone: string
    /** The name of each group of vendors. */
    readonly groups: Readonly<Record<VendorGroupId, string>>
}

/** What the overview draws. */
export interface OverviewView {
    readonly words: OverviewWords
    readonly vendors: DataSlot<ReadonlyArray<OverviewRow>>
    readonly labels: SlotLabels
    /** The webhooks a vendor gave up on. */
    readonly broken: ReadonlyArray<OverviewBroken>
    readonly steps: ReadonlyArray<OverviewStep>
    readonly copy: AddressCopy
    readonly isReplaying: boolean
}

/** What the overview reports. */
export interface OverviewActions {
    readonly replay: (id: string) => void
    readonly retry: () => void
    readonly copy: (row: OverviewRow) => void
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

/** Props of the lists of vendors. */
type VendorsProps = {
    readonly view: OverviewView
    readonly rows: ReadonlyArray<OverviewRow>
    readonly isLoading: boolean
    readonly onCopy: (row: OverviewRow) => void
}

/** The groups of each of the two columns, which a phone reads one after the other. */
const COLUMNS: ReadonlyArray<ReadonlyArray<VendorGroupId>> = [
    ["social", "crm"],
    ["travel", "sales"],
]

/** The rows drawn as bones while the first read waits. */
const PLACEHOLDER: ReadonlyArray<OverviewRow> = API_VENDOR_IDS.map((id) => ({
    id,
    name: id,
    path: "/",
    origin: "http://127.0.0.1:4911",
    address: "127.0.0.1:4911",
    copyLabel: "",
    status: "https://app.example.test",
    isFailed: false,
}))

/** One white sheet for a webhook a vendor gave up on; only the first one's button leads the screen. */
const brokenOf = (props: OverviewBaseProps, item: OverviewBroken, index: number): ReactElement => (
    <Alert
        key={item.id}
        tone="negative"
        title={item.title}
        description={item.description}
        action={{
            label: props.props.words.resend,
            isSecondary: index > 0,
            isPending: props.props.isReplaying,
            onAction: () => props.on.replay(item.id),
        }}
        secondaryAction={{ label: props.props.words.openLog, href: item.logHref }}
    />
)

const stepRow = (step: OverviewStep, doneWord: string): ListRowData => ({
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
            layout="settings"
            title={words.steps}
            items={steps.map((step) => stepRow(step, words.stepDone))}
            empty={labels.empty}
        />
    )
}

/** The lists of one column. */
const columnOf = (ids: ReadonlyArray<VendorGroupId>, props: VendorsProps): ReactElement => (
    <Stack gap="section">
        {VENDOR_GROUPS.filter((group) => ids.includes(group.id)).map((group) => (
            <VendorRows
                key={group.id}
                title={props.view.words.groups[group.id]}
                words={props.view.words}
                rows={group.vendors.flatMap((id) => props.rows.filter((row) => row.id === id))}
                isLoading={props.isLoading}
                empty={props.view.labels.empty}
                copy={props.view.copy}
                onCopy={props.onCopy}
            />
        ))}
    </Stack>
)

/** The address of every vendor, group by group. */
const Vendors = (props: VendorsProps): ReactElement => (
    <Section title={props.view.words.addresses} count={props.rows.length} isLoading={props.isLoading}>
        <Grid kind="cards" columns={2} align="start">
            {columnOf(COLUMNS[0] ?? [], props)}
            {columnOf(COLUMNS[1] ?? [], props)}
        </Grid>
    </Section>
)

const OverviewView = (props: OverviewBaseProps): ReactElement => (
    <SlotView
        slot={props.props.vendors}
        placeholder={PLACEHOLDER}
        labels={props.props.labels}
        onRetry={props.on.retry}
        failedPage={{ reason: "offline" }}
        render={(rows, isLoading) => (
            <Stack gap="region">
                {props.props.broken.map((item, index) => brokenOf(props, item, index))}
                <Steps words={props.props.words} steps={props.props.steps} labels={props.props.labels} />
                <Vendors view={props.props} rows={rows} isLoading={isLoading} onCopy={props.on.copy} />
            </Stack>
        )}
    />
)

/** What a vendor gave up on, or the three steps of a first visit, over the address of every vendor. */
export const OverviewBase = (props: OverviewBaseProps): ReactElement => <OverviewView {...props} />
