import { Badge, Cluster, DataTable, Stack, Text, type DataTableColumn } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { VendorLogo } from "@/components/leaves/VendorLogo"
import type { LogRowView } from "@/modules/types"

/** The names of the table and of its columns. */
export interface LogTableWords {
    readonly table: string
    readonly time: string
    readonly vendor: string
    readonly kind: string
    readonly action: string
    readonly result: string
    readonly duration: string
}

/** What the table of the log draws. */
type LogTableProps = {
    readonly words: LogTableWords
    readonly rows: ReadonlyArray<LogRowView>
    readonly isLoading: boolean
    readonly isPhone: boolean
    /** False where every line is one vendor's, which then has no column. */
    readonly hasVendor: boolean
    /** What a table with no row says. */
    readonly empty: ReactNode
    readonly onOpen: (id: string) => void
    /** The way to older lines, under the rows; nothing where none is left. */
    readonly footer?: ReactNode
}

/** The columns of the wide table. */
const wideColumns = (words: LogTableWords, hasVendor: boolean): ReadonlyArray<DataTableColumn<LogRowView>> => [
    { id: "time", label: words.time, width: 104, isRowHeader: !hasVendor },
    ...(hasVendor ? [{ id: "vendor", label: words.vendor, width: 216, isRowHeader: true }] : []),
    { id: "kind", label: words.kind, width: 112 },
    { id: "action", label: words.action, width: "fill", minWidth: 240, truncate: true },
    { id: "result", label: words.result, width: 216 },
    { id: "duration", label: words.duration, width: 112, isNumeric: true },
]

const vendorCell = (row: LogRowView): ReactElement => (
    <Cluster gap="inline" align="center" wrap={false}>
        {row.vendor === undefined ? null : <VendorLogo vendor={row.vendor} size={20} />}
        <Text as="span">{row.vendorName}</Text>
    </Cluster>
)

const resultCell = (row: LogRowView): ReactElement =>
    row.result.isFailure ? (
        <Stack gap="identity" align="start">
            <Badge tone="danger">{row.result.label}</Badge>
            {row.result.note === "" ? null : <Text tone="muted">{row.result.note}</Text>}
        </Stack>
    ) : (
        <Text tone="muted">{row.result.label}</Text>
    )

/** The call on one line, cut where the room ends; the open line shows it whole. */
const actionCell = (row: LogRowView): ReactElement => (
    <Cluster gap="inline" wrap={false}>
        <Text as="span" mono isStrong>
            {row.method}
        </Text>
        <Text as="span" mono overflow="truncate">
            {row.target}
        </Text>
    </Cluster>
)

/**
 * One line on a phone, in the order drawn: the vendor and kind with the time at the end, the call, then the result with
 * the duration at the end.
 */
const phoneItem = (row: LogRowView): ReactElement => (
    <Stack gap="row">
        <Cluster gap="inline" align="center" justify="between" wrap={false}>
            <Cluster gap="identity" align="center">
                {row.vendor === undefined ? null : <VendorLogo vendor={row.vendor} size={20} />}
                <Text as="span" isStrong>
                    {row.vendorName}
                </Text>
                <Text as="span" tone="muted">
                    {`· ${row.kind}`}
                </Text>
            </Cluster>
            <Text as="span" tone="muted">
                {row.time}
            </Text>
        </Cluster>
        {actionCell(row)}
        <Cluster gap="inline" align="center" justify="between" wrap={false}>
            <Cluster gap="identity" align="center">
                {row.result.isFailure ? (
                    <Badge tone="danger">{row.result.label}</Badge>
                ) : (
                    <Text as="span" tone="muted">
                        {row.result.label}
                    </Text>
                )}
                {row.result.note === "" ? null : (
                    <Text as="span" tone="muted">
                        {row.result.note}
                    </Text>
                )}
            </Cluster>
            <Text as="span" tone="muted">
                {row.duration}
            </Text>
        </Cluster>
    </Stack>
)

const cellOf = (row: LogRowView, column: string): ReactElement => {
    switch (column) {
        case "item":
            return phoneItem(row)
        case "vendor":
            return vendorCell(row)
        case "action":
            return actionCell(row)
        case "result":
            return resultCell(row)
        case "time":
            return <Text as="span">{row.time}</Text>
        case "kind":
            return <Text tone="muted">{row.kind}</Text>
        default:
            return <Text tone="muted">{row.duration}</Text>
    }
}

/** The lines of the log, newest first: a table, and on a phone a list of whole items. A row opens its line. */
export const LogTable = (props: LogTableProps): ReactElement => (
    <DataTable
        label={props.words.table}
        columns={
            props.isPhone
                ? [{ id: "item", label: props.words.action, isRowHeader: true, width: "fill" }]
                : [...wideColumns(props.words, props.hasVendor)]
        }
        rows={[...props.rows]}
        renderCell={(row, column) => cellOf(row, column)}
        onRowAction={props.onOpen}
        isLoading={props.isLoading}
        phone="list"
        emptyContent={props.empty}
        {...(props.footer === undefined ? {} : { footer: props.footer })}
    />
)
