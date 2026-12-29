import { Cluster, Grid, SearchField, Select, Switch, Tabs, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { vendorLogoSources } from "@/components/leaves/VendorLogo"
import type { LogRowView } from "@/modules/types"

/** One choice of a filter. */
export interface LogFilterOption {
    readonly id: string
    readonly label: string
}

/** What the filters of the log draw and report. */
type LogToolbarProps = {
    readonly kindLabel: string
    readonly kind: string
    readonly kinds: ReadonlyArray<LogFilterOption>
    readonly searchLabel: string
    readonly clearLabel: string
    readonly query: string
    readonly vendorLabel: string
    readonly vendor: string
    readonly vendors: ReadonlyArray<LogFilterOption>
    /** The vendor whose logo stands in the select, or nothing for all of them. */
    readonly vendorMark: LogRowView["vendor"]
    readonly failedLabel: string
    readonly isFailedOnly: boolean
    readonly isLoading: boolean
    readonly isPhone: boolean
    readonly onKind: (kind: string) => void
    readonly onSearch: (query: string) => void
    readonly onVendor: (vendor: string) => void
    readonly onFailedOnly: (isFailedOnly: boolean) => void
}

/**
 * The filters above the log: kind, search, vendor and failures only. Each stands directly in the section's filter row,
 * which lays them in one line; on a phone the vendor and the switch share one.
 */
export const LogToolbar = (props: LogToolbarProps): ReactElement => {
    const select = (
        <Select
            label={props.vendorLabel}
            isLabelHidden
            options={[...props.vendors]}
            value={props.vendor}
            onValueChange={(value) => props.onVendor(value ?? "")}
            isLoading={props.isLoading}
            {...(props.vendorMark === undefined ? {} : { icon: vendorLogoSources[props.vendorMark] })}
        />
    )
    const failed = (
        <Cluster gap="inline" align="center" wrap={false}>
            <Switch
                label={props.failedLabel}
                isLabelHidden
                isSelected={props.isFailedOnly}
                onSelectedChange={props.onFailedOnly}
                isLoading={props.isLoading}
            />
            <Text as="span">{props.failedLabel}</Text>
        </Cluster>
    )
    return (
        <>
            <Tabs
                kind="filter"
                shape="pill"
                label={props.kindLabel}
                items={[...props.kinds]}
                selectedKey={props.kind}
                onSelect={props.onKind}
            />
            <SearchField
                label={props.searchLabel}
                isLabelHidden
                placeholder={props.searchLabel}
                value={props.query}
                onValueChange={props.onSearch}
                clearLabel={props.clearLabel}
                isLoading={props.isLoading}
            />
            {props.isPhone ? (
                // Two equal columns: the filter row sizes a wrapper to its content, and a switch measures too short there.
                <Grid kind="cards" size="tile" columns={2} gap="inline" align="start">
                    {select}
                    {failed}
                </Grid>
            ) : (
                <>
                    {select}
                    {failed}
                </>
            )}
        </>
    )
}
