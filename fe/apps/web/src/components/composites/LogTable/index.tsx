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
}

/** The columns of the wide table. */
const wideColumns = (words: LogTableWords, hasVendor: boolean): ReadonlyArray<DataTableColumn<LogRowView>> => [
    { id: "time", label: words.time, width: 104, isRowHeader: !hasVendor },
    ...(hasVendor ? [{ id: "vendor", label: words.vendor, width: 200, isRowHeader: true }] : []),
    { id: "kind", label: words.kind, width: 112 },
    { id: "action", label: words.action, width: "fill", minWidth: 240, isMultiline: true },
    { id: "result", label: words.result, width: 216 },
    { id: "duration", label: words.duration, width: 112, isNumeric: true },
]

/**
 * The columns of a phone's list item: the vendor and kind as its title with the time at the end, then the call, the
 * result and the duration without their column names.
 */
const phoneColumns = (words: LogTableWords): ReadonlyArray<DataTableColumn<LogRowView>> => [
    { id: "vendor", label: words.vendor, isRowHeader: true },
    { id: "time", label: words.time, isLabelHidden: true },
    { id: "action", label: "" },
    { id: "result", label: "" },
    { id: "duration", label: "" },
]

const vendorCell = (row: LogRowView, isPhone: boolean): ReactElement => (
    <Cluster gap="inline" align="center">
        {row.vendor === undefined ? null : <VendorLogo vendor={row.vendor} size={20} />}
        <Text as="span" isStrong={isPhone}>
            {row.vendorName}
        </Text>
        {isPhone ? (
            <Text as="span" tone="muted">
                {row.kind}
            </Text>
        ) : null}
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

const actionCell = (row: LogRowView): ReactElement => (
    <Cluster gap="inline">
        <Text as="span" mono isStrong>
            {row.method}
        </Text>
        <Text as="span" mono>
            {row.target}
        </Text>
    </Cluster>
)

const cellOf = (row: LogRowView, column: string, isPhone: boolean): ReactElement => {
    switch (column) {
        case "vendor":
            return vendorCell(row, isPhone)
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

/** The lines of the log, newest first: a table, and on a phone a list. A row opens its line. */
export const LogTable = (props: LogTableProps): ReactElement => (
    <DataTable
        label={props.words.table}
        columns={[...(props.isPhone ? phoneColumns(props.words) : wideColumns(props.words, props.hasVendor))]}
        rows={[...props.rows]}
        renderCell={(row, column) => cellOf(row, column, props.isPhone)}
        onRowAction={props.onOpen}
        isLoading={props.isLoading}
        phone="list"
        emptyContent={props.empty}
    />
)
