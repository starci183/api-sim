import { Badge, Cluster, DataTable, IconButton, Stack, Text, type DataTableColumn } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { Icon, ICON_SOURCES } from "@/components/leaves/Icon"
import { VendorLogo } from "@/components/leaves/VendorLogo"
import type { OverviewRow } from "@/modules/types"

/** The names of the table and its columns, and the words of its cells. */
export interface VendorTableWords {
    readonly vendors: string
    readonly vendor: string
    readonly address: string
    readonly webhook: string
    readonly latest: string
    readonly mode: string
    readonly open: string
    readonly webhookMissing: string
    readonly neverSent: string
    readonly copied: string
    readonly copyError: string
}

/** The last address copied: whose it is and how the copy went. */
export interface AddressCopy {
    readonly id: string
    readonly state: "idle" | "copied" | "failed"
}

/** What the table of vendors draws. */
type VendorTableProps = {
    readonly words: VendorTableWords
    readonly rows: ReadonlyArray<OverviewRow>
    readonly isLoading: boolean
    readonly isPhone: boolean
    /** What a table with no row says. */
    readonly empty: string
    readonly copy: AddressCopy
    readonly onCopy: (row: OverviewRow) => void
    /** Opens a vendor on a phone, where the row is pressed and is no link, so that its item takes the whole width. */
    readonly onOpen: (id: string) => void
}

/** The columns of the wide table. */
const wideColumns = (words: VendorTableWords): ReadonlyArray<DataTableColumn<OverviewRow>> => [
    { id: "vendor", label: words.vendor, isRowHeader: true, width: 208 },
    { id: "address", label: words.address, width: 252 },
    { id: "webhook", label: words.webhook, width: "fill", minWidth: 200, isMultiline: true },
    { id: "latest", label: words.latest, width: 168 },
    { id: "mode", label: words.mode, width: 120 },
    { id: "open", label: words.open, isLabelHidden: true, width: 52 },
]

const tryOf = (latest: NonNullable<OverviewRow["latest"]>): ReactElement => (
    <Cluster gap="identity" align="center">
        {latest.failure === "" ? null : <Badge tone="danger">{latest.failure}</Badge>}
        <Text as="span">{latest.text}</Text>
    </Cluster>
)

/** The newest try on a phone, on one line: what came back, when, and what is left. */
const latestLine = (row: OverviewRow, words: VendorTableWords): ReactElement => {
    if (row.latest === null) return <Text tone="muted">{words.neverSent}</Text>
    return (
        <Cluster gap="inline" align="center">
            {tryOf(row.latest)}
            {row.latest.note === "" ? null : (
                <Text as="span" tone="muted">
                    {row.latest.note}
                </Text>
            )}
        </Cluster>
    )
}

const latestCell = (row: OverviewRow, words: VendorTableWords): ReactElement => {
    if (row.latest === null) return <Text tone="muted">{words.neverSent}</Text>
    return (
        <Stack gap="inline" align="start">
            {tryOf(row.latest)}
            {row.latest.note === "" ? null : <Text tone="muted">{row.latest.note}</Text>}
        </Stack>
    )
}

const nameOf = (row: OverviewRow): ReactElement => (
    <Cluster gap="identity" align="center">
        <VendorLogo vendor={row.id} size={20} />
        <Text as="span" isStrong>
            {row.name}
        </Text>
    </Cluster>
)

const modeOf = (row: OverviewRow): ReactElement =>
    row.isFaulty ? <Badge tone="warning">{row.mode}</Badge> : <Text as="span">{row.mode}</Text>

const webhookOf = (row: OverviewRow, words: VendorTableWords): ReactElement =>
    row.webhook === "" ? <Text tone="muted">{words.webhookMissing}</Text> : <Text mono>{row.webhook}</Text>

const copyButtonOf = (row: OverviewRow, props: VendorTableProps): ReactElement => {
    const state = props.copy.id === row.id ? props.copy.state : "idle"
    const press = (): void => props.onCopy(row)
    if (state === "copied") {
        return <IconButton variant="link" glyph="success" label={props.words.copied} onPress={press} />
    }
    const label = state === "failed" ? props.words.copyError : row.copyLabel
    return <IconButton variant="link" source={ICON_SOURCES.copy} label={label} onPress={press} />
}

/** The address as plain text of one width per letter, with a quiet button that copies it. */
const addressOf = (row: OverviewRow, props: VendorTableProps, isSpread: boolean): ReactElement => (
    <Cluster gap="identity" align="center" justify={isSpread ? "between" : "start"} wrap={false}>
        <Text as="span" mono tone="muted">
            {row.origin}
        </Text>
        {copyButtonOf(row, props)}
    </Cluster>
)

/** One vendor on a phone, in the order drawn: its name and mode, the webhook, the newest try and the address. */
const phoneItem = (row: OverviewRow, props: VendorTableProps): ReactElement => (
    <Stack gap="row">
        <Cluster gap="inline" align="center" justify="between" wrap={false}>
            {nameOf(row)}
            <Cluster gap="identity" align="center" wrap={false}>
                {modeOf(row)}
                <Icon name="open" />
            </Cluster>
        </Cluster>
        {webhookOf(row, props.words)}
        {row.latest === null && row.webhook === "" ? null : latestLine(row, props.words)}
        {addressOf(row, props, true)}
    </Stack>
)

const cellOf = (row: OverviewRow, column: string, props: VendorTableProps): ReactElement => {
    const { words } = props
    switch (column) {
        case "vendor":
            return nameOf(row)
        case "address":
            return addressOf(row, props, false)
        case "webhook":
            return webhookOf(row, words)
        case "latest":
            return latestCell(row, words)
        case "mode":
            return modeOf(row)
        default:
            return <Icon name="open" />
    }
}

/**
 * The vendors: the address to call, the webhook, its newest try and the mode. A row opens its vendor. On a phone one
 * column holds the whole item, so its lines keep the order drawn.
 */
export const VendorTable = (props: VendorTableProps): ReactElement => (
    <DataTable
        label={props.words.vendors}
        columns={
            props.isPhone
                ? [{ id: "item", label: props.words.vendor, isRowHeader: true, width: "fill" }]
                : [...wideColumns(props.words)]
        }
        rows={props.isPhone ? [...props.rows] : props.rows.map((row) => ({ ...row, href: row.path }))}
        {...(props.isPhone ? { onRowAction: props.onOpen } : {})}
        renderCell={(row, column) => (column === "item" ? phoneItem(row, props) : cellOf(row, column, props))}
        isLoading={props.isLoading}
        phone="list"
        emptyContent={props.empty}
    />
)
