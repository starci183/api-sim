import { Badge, Cluster, CopyField, DataTable, Stack, Text, type DataTableColumn } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { Icon } from "@/components/leaves/Icon"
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

/** What the table of vendors draws. */
type VendorTableProps = {
    readonly words: VendorTableWords
    readonly rows: ReadonlyArray<OverviewRow>
    readonly isLoading: boolean
    readonly isPhone: boolean
    /** What a table with no row says. */
    readonly empty: string
}

/** The columns of the wide table; on a phone the mode ends the title and the other facts stand without their names. */
const columnsOf = (words: VendorTableWords, isPhone: boolean): ReadonlyArray<DataTableColumn<OverviewRow>> => {
    const vendor = { id: "vendor", label: words.vendor, isRowHeader: true, width: 208 }
    const open = { id: "open", label: words.open, isLabelHidden: true, width: 52 }
    if (isPhone) {
        return [
            { ...vendor, width: "fill" },
            { id: "mode", label: words.mode, isLabelHidden: true },
            open,
            { id: "webhook", label: "" },
            { id: "latest", label: "" },
            { id: "address", label: "" },
        ]
    }
    return [
        vendor,
        { id: "address", label: words.address, width: 252 },
        { id: "webhook", label: words.webhook, width: "fill", minWidth: 200, isMultiline: true },
        { id: "latest", label: words.latest, width: 168 },
        { id: "mode", label: words.mode, width: 120 },
        open,
    ]
}

const latestCell = (row: OverviewRow, words: VendorTableWords): ReactElement => {
    if (row.latest === null) return <Text tone="muted">{words.neverSent}</Text>
    return (
        <Stack gap="inline" align="start">
            <Cluster gap="identity" align="center">
                {row.latest.failure === "" ? null : <Badge tone="danger">{row.latest.failure}</Badge>}
                <Text as="span">{row.latest.text}</Text>
            </Cluster>
            {row.latest.note === "" ? null : <Text tone="muted">{row.latest.note}</Text>}
        </Stack>
    )
}

const cellOf = (row: OverviewRow, column: string, words: VendorTableWords): ReactElement => {
    switch (column) {
        case "vendor":
            return (
                <Cluster gap="inline" align="center">
                    <VendorLogo vendor={row.id} size={20} />
                    <Text as="span" isStrong>
                        {row.name}
                    </Text>
                </Cluster>
            )
        case "address":
            return (
                <CopyField
                    label={words.address}
                    isLabelHidden
                    value={row.origin}
                    copyLabel={row.copyLabel}
                    copiedLabel={words.copied}
                    copyErrorLabel={words.copyError}
                />
            )
        case "webhook":
            return row.webhook === "" ? (
                <Text tone="muted">{words.webhookMissing}</Text>
            ) : (
                <Text mono>{row.webhook}</Text>
            )
        case "latest":
            return latestCell(row, words)
        case "mode":
            return row.isFaulty ? <Badge tone="warning">{row.mode}</Badge> : <Text as="span">{row.mode}</Text>
        default:
            return <Icon name="open" />
    }
}

/** The vendors: the address to call, the webhook, its newest try and the mode. A row opens its vendor. */
export const VendorTable = (props: VendorTableProps): ReactElement => (
    <DataTable
        label={props.words.vendors}
        columns={[...columnsOf(props.words, props.isPhone)]}
        rows={[...props.rows]}
        renderCell={(row, column) => cellOf(row, column, props.words)}
        isLoading={props.isLoading}
        phone="list"
        emptyContent={props.empty}
    />
)
