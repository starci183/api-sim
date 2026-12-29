import { Accordion, Alert, Badge, Button, Cluster, EmptyNotice, Stack, Tabs, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { SlotView } from "@/components/composites/SlotView"
import { DeskFrame, DeskRowName } from "@/components/frames/DeskFrame"
import type { VendorId } from "@/modules/config"
import type { DataSlot, DeskData, DeskJob, DeskKind, DeskRow, SlotLabels } from "@/modules/types"

/** The job that could not be done. */
export interface DeskFailure {
    readonly rowId: string
    readonly label: string
}

/** What the desk draws. */
export interface VendorDeskView {
    readonly vendor: VendorId
    readonly tabsLabel: string
    readonly desk: DataSlot<DeskData>
    readonly labels: SlotLabels
    /** The tab that is open; empty opens the first. */
    readonly kindId: string
    /** The row that is open; nothing opens the first of the tab. */
    readonly rowId: string | undefined
    readonly newRowIds: ReadonlyArray<string>
    readonly isPending: boolean
    /** The row whose job failed, and what is said of it. */
    readonly failed: DeskFailure | null
}

/** What it reports. */
export interface VendorDeskActions {
    readonly openKind: (id: string) => void
    readonly openRow: (id: string) => void
    readonly press: (rowId: string, job: DeskJob) => void
    readonly retry: () => void
}

/** Props for {@link VendorDeskBase}. */
export type VendorDeskBaseProps = { readonly props: VendorDeskView; readonly on: VendorDeskActions }

/** The desk drawn as bones. */
const BONES: DeskData = {
    title: "xxxxxxxxxxxx",
    organization: "xxxxxxxxxxxxxxxxxxxx",
    kinds: [
        {
            id: "one",
            label: "xxxxxxxx",
            empty: "",
            rows: ["one", "two", "three"].map((id) => ({
                id,
                title: id.padEnd(24, "x"),
                detail: "xxxxxxxxxxxxxxxx",
                status: "xxxxx",
                tone: "muted",
                facts: [],
                jobs: [],
                note: "",
            })),
        },
    ],
}

type ContentProps = VendorDeskBaseProps & { readonly row: DeskRow }

/** What an open row shows: its filled columns, what can be done with it now, and what failed. */
const Content = ({ row, props, on }: ContentProps): ReactElement => (
    <Stack gap="row">
        {row.facts.map((fact) => (
            <Text key={fact.id}>{`${fact.term}: ${fact.description}`}</Text>
        ))}
        {row.jobs.length === 0 ? null : (
            <Cluster gap="identity">
                {row.jobs.map((job) => (
                    <Button
                        key={job.id}
                        variant={job.isDanger ? "danger" : "border"}
                        isDisabled={props.isPending}
                        onPress={() => on.press(row.id, job)}
                    >
                        {job.label}
                    </Button>
                ))}
            </Cluster>
        )}
        {row.note === "" ? null : <Text>{row.note}</Text>}
    </Stack>
)

type RecordsProps = VendorDeskBaseProps & { readonly kind: DeskKind }

const Records = ({ kind, props, on }: RecordsProps): ReactElement => {
    if (kind.rows.length === 0) return <EmptyNotice message={kind.empty} />
    const open = props.rowId ?? kind.rows[0]?.id ?? ""
    return (
        <Accordion
            label={kind.label}
            items={kind.rows.map((row) => ({
                id: row.id,
                title: <DeskRowName title={row.title} detail={row.detail} isNew={props.newRowIds.includes(row.id)} />,
                summary: <Badge tone={row.tone}>{row.status}</Badge>,
                content: <Content row={row} props={props} on={on} />,
            }))}
            expandedIds={[open]}
            onExpandedChange={([id]) => on.openRow(id ?? "")}
        />
    )
}

type FilledProps = VendorDeskBaseProps & { readonly desk: DeskData }

const Filled = ({ desk, props, on }: FilledProps): ReactElement => {
    const kind = desk.kinds.find((each) => each.id === props.kindId) ?? desk.kinds[0]
    return (
        <DeskFrame vendor={props.vendor} title={desk.title} organization={desk.organization}>
            {kind === undefined ? null : (
                <Stack gap="row">
                    {props.failed === null ? null : (
                        <Alert tone="negative" urgency="polite" title={props.failed.label} />
                    )}
                    <Tabs
                        kind="filter"
                        label={props.tabsLabel}
                        items={desk.kinds.map((each) => ({ id: each.id, label: each.label, count: each.rows.length }))}
                        selectedKey={kind.id}
                        onSelect={on.openKind}
                    />
                    <Records kind={kind} props={props} on={on} />
                </Stack>
            )}
        </DeskFrame>
    )
}

/** The desk of a vendor without a phone: its records by kind, each row with what can be done with it. */
export const VendorDeskBase = (props: VendorDeskBaseProps): ReactElement => (
    <SlotView
        slot={props.props.desk}
        placeholder={BONES}
        labels={props.props.labels}
        onRetry={props.on.retry}
        render={(desk) => <Filled desk={desk} props={props.props} on={props.on} />}
    />
)
