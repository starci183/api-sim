import { Button, Cluster, IconButton, Popover, SearchField, Select, Stack, Switch, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ICON_SOURCES } from "@/components/leaves/Icon"
import { vendorLogoSources } from "@/components/leaves/VendorLogo"
import type { VendorId } from "@/modules/config"

/** One choice of a filter. */
interface LogFilterOption {
    readonly id: string
    readonly label: string
}

/** The names of the filters. */
export interface LogToolbarWords {
    readonly filters: string
    readonly filterKind: string
    readonly filterVendor: string
    readonly search: string
    readonly clearSearch: string
    readonly failedOnly: string
    readonly clear: string
}

/** What the filters hold. */
export interface LogFilterView {
    readonly kind: string
    readonly kinds: ReadonlyArray<LogFilterOption>
    readonly vendor: string
    readonly vendors: ReadonlyArray<LogFilterOption>
    /** The vendor whose logo stands in the select, or nothing for all of them. */
    readonly vendorMark: VendorId | undefined
    readonly query: string
    readonly isFailedOnly: boolean
    /** True while any filter narrows the jobs. */
    readonly isFiltered: boolean
    /** How many of the filters behind the button are on, in words for a screen reader. */
    readonly hiddenLabel: string
    readonly hiddenCount: number
}

/** What the filters report. */
export interface LogFilterActions {
    readonly pickKind: (kind: string) => void
    readonly pickVendor: (vendor: string) => void
    readonly search: (query: string) => void
    readonly setFailedOnly: (isFailedOnly: boolean) => void
    readonly clear: () => void
}

/** What the filters of the log draw and report. */
type LogToolbarProps = {
    readonly words: LogToolbarWords
    readonly filters: LogFilterView
    readonly on: LogFilterActions
    readonly isLoading: boolean
}

/** The filters that few visits need, behind one button. */
const Hidden = ({ words, filters, on, isLoading }: LogToolbarProps): ReactElement => (
    <Popover
        label={words.filters}
        size="sm"
        placement="bottom"
        trigger={
            <IconButton
                label={words.filters}
                source={ICON_SOURCES.filter}
                isLoading={isLoading}
                badge={filters.hiddenCount}
                badgeLabel={filters.hiddenLabel}
            />
        }
    >
        <Stack gap="row">
            <Select
                label={words.filterKind}
                options={[...filters.kinds]}
                value={filters.kind}
                onValueChange={(value) => on.pickKind(value ?? "")}
            />
            <Select
                label={words.filterVendor}
                options={[...filters.vendors]}
                value={filters.vendor}
                onValueChange={(value) => on.pickVendor(value ?? "")}
                {...(filters.vendorMark === undefined ? {} : { icon: vendorLogoSources[filters.vendorMark] })}
            />
            <Cluster gap="inline" align="center" wrap={false}>
                <Switch
                    label={words.failedOnly}
                    isLabelHidden
                    isSelected={filters.isFailedOnly}
                    onSelectedChange={on.setFailedOnly}
                />
                <Text as="span">{words.failedOnly}</Text>
            </Cluster>
            {filters.isFiltered ? <Button onPress={on.clear}>{words.clear}</Button> : null}
        </Stack>
    </Popover>
)

/** The filters over the jobs: a search, and the rest behind one button. */
export const LogToolbar = (props: LogToolbarProps): ReactElement => (
    <Cluster gap="inline" align="center" wrap={false}>
        {/* the row stays one line on a phone only where the field is not its direct child */}
        <Stack gap="identity">
            <SearchField
                label={props.words.search}
                isLabelHidden
                placeholder={props.words.search}
                value={props.filters.query}
                onValueChange={props.on.search}
                clearLabel={props.words.clearSearch}
                isLoading={props.isLoading}
            />
        </Stack>
        <Hidden {...props} />
    </Cluster>
)
