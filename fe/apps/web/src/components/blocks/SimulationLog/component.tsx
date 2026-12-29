import { Cluster, Disclosure, Select, Stack, type CodeBlockLabels } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { LogLine } from "@/components/composites/LogLine"
import { SlotView } from "@/components/composites/SlotView"
import type { DataSlot, LogLineView, SlotLabels } from "@/modules/types"

/** One choice of a filter. */
export interface LogFilterOption {
    readonly id: string
    readonly label: string
}

/** One filter of the log. */
export interface LogFilter {
    readonly id: string
    readonly label: string
    readonly value: string
    readonly options: ReadonlyArray<LogFilterOption>
}

/** What the log draws. */
export interface SimulationLogView {
    readonly title: string
    readonly replay: string
    readonly lines: DataSlot<ReadonlyArray<LogLineView>>
    readonly labels: SlotLabels
    readonly filters: ReadonlyArray<LogFilter>
    /** The log is a fold under a vendor's window; on the log page it stands open and has no fold. */
    readonly isFoldable: boolean
    readonly isExpanded: boolean
    readonly codeLabels: Partial<CodeBlockLabels>
    readonly isReplaying: boolean
}

/** What the log reports. */
export interface SimulationLogActions {
    readonly pick: (id: string, value: string) => void
    readonly expand: (isExpanded: boolean) => void
    readonly replay: (id: string) => void
    readonly retry: () => void
}

/** Props for {@link SimulationLogBase}. */
export type SimulationLogBaseProps = {
    readonly props: SimulationLogView
    readonly on: SimulationLogActions
}

/** What one filter's select draws. */
interface FilterSelectProps {
    readonly filter: LogFilter
    readonly onPick: (id: string, value: string) => void
}

const FilterSelect = ({ filter, onPick }: FilterSelectProps): ReactElement => (
    <Select
        label={filter.label}
        options={[...filter.options]}
        value={filter.value}
        onValueChange={(value) => onPick(filter.id, value ?? "")}
    />
)

const Lines = ({ props, on }: SimulationLogBaseProps): ReactElement => (
    <Stack gap="row">
        {props.filters.length === 0 ? null : (
            <Cluster gap="inline">
                {props.filters.map((filter) => (
                    <FilterSelect key={filter.id} filter={filter} onPick={on.pick} />
                ))}
            </Cluster>
        )}
        <SlotView
            slot={props.lines}
            placeholder={[]}
            labels={props.labels}
            onRetry={on.retry}
            render={(lines) => (
                <Stack gap="identity">
                    {lines.map((line) => (
                        <LogLine
                            key={line.id}
                            line={line}
                            replayLabel={props.replay}
                            codeLabels={props.codeLabels}
                            isReplaying={props.isReplaying}
                            onReplay={on.replay}
                        />
                    ))}
                </Stack>
            )}
        />
    </Stack>
)

const SimulationLogView = ({ props, on }: SimulationLogBaseProps): ReactElement =>
    props.isFoldable ? (
        <Disclosure
            title={props.title}
            headingLevel={2}
            isExpanded={props.isExpanded}
            onExpandedChange={on.expand}
            body={<Lines props={props} on={on} />}
        />
    ) : (
        <Lines props={props} on={on} />
    )

/** The live log, newest first. */
export const SimulationLogBase = (props: SimulationLogBaseProps): ReactElement => <SimulationLogView {...props} />
