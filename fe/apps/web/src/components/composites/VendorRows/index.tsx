import { Badge, Cluster, IconButton, Section, Stack, Text, type SectionRow } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ICON_SOURCES } from "@/components/leaves/Icon"
import { vendorLogoSources } from "@/components/leaves/VendorLogo"
import type { OverviewRow } from "@/modules/types"

/** The words of a vendor's row. */
export interface VendorRowWords {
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

/** One group of vendors under its name. */
type VendorRowsProps = {
    readonly title: string
    /** One line under the name; an empty string draws none. */
    readonly note: string
    readonly words: VendorRowWords
    readonly rows: ReadonlyArray<OverviewRow>
    readonly isLoading: boolean
    readonly isPhone: boolean
    /** What a list with no row says. */
    readonly empty: string
    readonly copy: AddressCopy
    readonly onCopy: (row: OverviewRow) => void
}

/** What the app answered to the newest webhook, and what is left when it did not take it. */
const latestOf = (row: OverviewRow, words: VendorRowWords): ReactElement => {
    if (row.latest === null) return <Text tone="muted">{words.neverSent}</Text>
    const { failure, text, note } = row.latest
    return (
        <Cluster gap="identity" align="center">
            {failure === "" ? null : <Badge tone="danger">{failure}</Badge>}
            <Text as="span" tone="muted">
                {note === "" ? text : `${text}, ${note}`}
            </Text>
        </Cluster>
    )
}

/** Where the newest webhook went and how, or that there is no address for one. */
const webhookOf = (row: OverviewRow, words: VendorRowWords): ReactElement =>
    row.webhook === "" ? (
        <Text tone="muted">{words.webhookMissing}</Text>
    ) : (
        <Stack gap="identity" align="start">
            {latestOf(row, words)}
            <Text mono tone="muted">
                {row.webhook}
            </Text>
        </Stack>
    )

/** On a phone the mode that is on stands over the webhook; on a wide screen it is a chip at the row's end. */
const stateOf = (row: OverviewRow, props: VendorRowsProps): ReactElement =>
    props.isPhone && row.isFaulty ? (
        <Stack gap="identity" align="start">
            <Badge tone="warning">{row.mode}</Badge>
            {webhookOf(row, props.words)}
        </Stack>
    ) : (
        webhookOf(row, props.words)
    )

const copyButtonOf = (row: OverviewRow, props: VendorRowsProps): ReactElement => {
    const state = props.copy.id === row.id ? props.copy.state : "idle"
    const press = (): void => props.onCopy(row)
    if (state === "copied") {
        return <IconButton variant="link" glyph="success" label={props.words.copied} onPress={press} />
    }
    const label = state === "failed" ? props.words.copyError : row.copyLabel
    return <IconButton variant="link" source={ICON_SOURCES.copy} label={label} onPress={press} />
}

/** The address an app calls in place of the vendor's own, with the button that copies it. */
const addressOf = (row: OverviewRow, props: VendorRowsProps): ReactElement => (
    <Cluster gap="identity" align="center" justify={props.isPhone ? "between" : "end"} wrap={false}>
        <Text as="span" mono tone="muted">
            {row.origin}
        </Text>
        {copyButtonOf(row, props)}
    </Cluster>
)

/** One vendor; a phone presses the whole row and has the address on a line of its own. */
const rowOf = (row: OverviewRow, props: VendorRowsProps): SectionRow => {
    const base = {
        id: row.id,
        title: row.name,
        description: stateOf(row, props),
        leading: { icon: vendorLogoSources[row.id] },
        ...(row.isFaulty && !props.isPhone ? { badges: [{ label: row.mode, tone: "warning" }] as const } : {}),
    }
    if (props.isPhone) return { ...base, href: row.path, detail: addressOf(row, props) }
    return {
        ...base,
        value: addressOf(row, props),
        action: { label: props.words.open, href: row.path },
        actionPlacement: "end",
    }
}

/** The vendors of one group: what each is doing, the address to call and the way in. */
export const VendorRows = (props: VendorRowsProps): ReactElement => (
    <Section
        kind="list"
        layout="settings"
        title={props.title}
        isLoading={props.isLoading}
        {...(props.note === ""
            ? {}
            : {
                  // Between the name and the rows: the sentence is read before what it is about.
                  filter: (
                      <Text role="caption" tone="muted">
                          {props.note}
                      </Text>
                  ),
              })}
        items={props.rows.map((row) => rowOf(row, props))}
        empty={props.empty}
    />
)
