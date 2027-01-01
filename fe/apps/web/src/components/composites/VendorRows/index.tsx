import { Cluster, IconButton, Section, Text, type ListRowData } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ICON_SOURCES } from "@/components/leaves/Icon"
import { vendorLogoSources } from "@/components/leaves/VendorLogo"
import type { OverviewRow } from "@/modules/types"

/** The words of a vendor's row. */
export interface VendorRowWords {
    readonly copied: string
    readonly copyError: string
}

/** The last address copied: whose it is and how the copy went. */
export interface AddressCopy {
    readonly id: string
    readonly state: "idle" | "copied" | "failed"
}

/** One group of vendors under its name. */
type VendorRowsProps = {
    readonly title: string
    readonly words: VendorRowWords
    readonly rows: ReadonlyArray<OverviewRow>
    readonly isLoading: boolean
    /** What a list with no row says. */
    readonly empty: string
    readonly copy: AddressCopy
    readonly onCopy: (row: OverviewRow) => void
}

const copyButtonOf = (row: OverviewRow, props: VendorRowsProps): ReactElement => {
    const state = props.copy.id === row.id ? props.copy.state : "idle"
    const press = (): void => props.onCopy(row)
    if (state === "copied") {
        return <IconButton variant="link" glyph="success" label={props.words.copied} onPress={press} />
    }
    const label = state === "failed" ? props.words.copyError : row.copyLabel
    return <IconButton variant="link" source={ICON_SOURCES.copy} label={label} onPress={press} />
}

/** The row opens the vendor; at its end the address an app calls in place of the vendor's own, with the button that copies it. */
const rowOf = (row: OverviewRow, props: VendorRowsProps): ListRowData => ({
    id: row.id,
    href: row.path,
    title: row.name,
    description: (
        <Text as="span" role="caption" tone={row.isFailed ? "danger" : "muted"}>
            {row.status}
        </Text>
    ),
    leading: { icon: vendorLogoSources[row.id] },
    value: (
        <Cluster gap="identity" align="center" wrap={false}>
            <Text as="span" role="caption" mono tone="muted">
                {row.address}
            </Text>
            {copyButtonOf(row, props)}
        </Cluster>
    ),
})

/** The vendors of one group: what became of each one's newest webhook, the address to call and the way in. */
export const VendorRows = (props: VendorRowsProps): ReactElement => (
    <Section
        kind="list"
        layout="settings"
        sublabel={props.title}
        isLoading={props.isLoading}
        items={props.rows.map((row) => rowOf(row, props))}
        empty={props.empty}
    />
)
