import { Button, Disclosure, Drawer, EmptyNotice, Section, Text, type CodeBlockLabels } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { LogLine } from "@/components/composites/LogLine"
import { LogTable, type LogTableWords } from "@/components/composites/LogTable"
import { LogToolbar, type LogFilterOption } from "@/components/composites/LogToolbar"
import { SlotView } from "@/components/composites/SlotView"
import { ICON_SOURCES } from "@/components/leaves/Icon"
import type { DataSlot, LogDetailView, LogRowView, SlotLabels } from "@/modules/types"

/** The words of the log. */
export interface SimulationLogWords extends LogTableWords {
    readonly title: string
    readonly search: string
    readonly clearSearch: string
    readonly failedOnly: string
    readonly filterKind: string
    readonly filterVendor: string
    /** How many lines stand in the table, or an empty string while the first read waits. */
    readonly caption: string
    readonly noMatch: string
    readonly clear: string
    readonly emptyTitle: string
    readonly emptyHint: string
    readonly emptyAction: string
    readonly emptyHref: string
    readonly errorHint: string
    readonly replay: string
    readonly close: string
    readonly facts: string
    readonly folds: string
    readonly loadOlder: string
    readonly goneTitle: string
    readonly goneText: string
}

/** What the filters hold. */
export interface SimulationLogFilterView {
    readonly kind: string
    readonly kinds: ReadonlyArray<LogFilterOption>
    readonly vendor: string
    readonly vendors: ReadonlyArray<LogFilterOption>
    /** The vendor whose logo stands in the select, or nothing for all of them. */
    readonly vendorMark: LogRowView["vendor"]
    readonly query: string
    readonly isFailedOnly: boolean
    /** True while any filter narrows the lines. */
    readonly isFiltered: boolean
}

/** The rows the table draws. */
export interface SimulationLogRows {
    readonly rows: ReadonlyArray<LogRowView>
}

/** What the log draws. */
export interface SimulationLogView {
    readonly words: SimulationLogWords
    readonly lines: DataSlot<SimulationLogRows>
    readonly labels: SlotLabels
    readonly filters: SimulationLogFilterView
    /** True while the first read of an unfiltered log waits: the filters are bones too. */
    readonly isToolbarLoading: boolean
    readonly isExpanded: boolean
    readonly isPhone: boolean
    /** The open line, or null while none is. */
    readonly detail: LogDetailView | null
    /** True where the server no longer has the line the address names. */
    readonly isGone: boolean
    readonly hasOlder: boolean
    readonly isLoadingOlder: boolean
    readonly detailId: string
    readonly codeLabels: Partial<CodeBlockLabels>
    readonly isReplaying: boolean
}

/** What the log reports. */
export interface SimulationLogActions {
    readonly pickKind: (kind: string) => void
    readonly pickVendor: (vendor: string) => void
    readonly search: (query: string) => void
    readonly setFailedOnly: (isFailedOnly: boolean) => void
    readonly clear: () => void
    readonly open: (id: string) => void
    readonly expand: (isExpanded: boolean) => void
    readonly replay: (id: string) => void
    readonly retry: () => void
    readonly loadOlder: () => void
}

/** How the log is drawn: `all` is the log page, `vendor` the fold under a vendor's window. */
export type SimulationLogShape = "all" | "vendor"

/** What every part of the log is given. */
type LogParts = {
    readonly props: SimulationLogView
    readonly on: SimulationLogActions
}

/** Props for {@link SimulationLogBase}. */
export type SimulationLogBaseProps = LogParts & { readonly shape: SimulationLogShape }

/** Props of the table inside the log. */
type TableProps = LogParts & {
    readonly shape: SimulationLogShape
    readonly rows: ReadonlyArray<LogRowView>
    readonly isLoading: boolean
}

/** The rows drawn as bones while the first read waits. */
const PLACEHOLDER: SimulationLogRows = {
    rows: Array.from({ length: 8 }, (_, index) => ({
        id: `placeholder-${index}`,
        time: "00:00:00",
        vendor: undefined,
        vendorName: "Google",
        kind: "Webhook",
        method: "POST",
        target: "https://app.example.test/hooks",
        result: { isFailure: false, label: "200", note: "" },
        duration: "00 ms",
    })),
}

const Table = ({ props, on, shape, rows, isLoading }: TableProps): ReactElement => (
    <LogTable
        words={props.words}
        rows={rows}
        isLoading={isLoading}
        isPhone={props.isPhone}
        hasVendor={shape !== "vendor"}
        onOpen={on.open}
        {...(props.hasOlder
            ? {
                  footer: (
                      <Button isPending={props.isLoadingOlder} onPress={on.loadOlder}>
                          {props.words.loadOlder}
                      </Button>
                  ),
              }
            : {})}
        empty={
            props.filters.isFiltered ? (
                <EmptyNotice
                    mark="none"
                    message={props.words.noMatch}
                    actionLabel={props.words.clear}
                    actionVariant="border"
                    onAction={on.clear}
                />
            ) : (
                <EmptyNotice message={props.labels.empty} />
            )
        }
    />
)

/** The filters of the log page, in the reader's words. */
const Toolbar = ({ props, on }: LogParts): ReactElement => (
    <LogToolbar
        kindLabel={props.words.filterKind}
        kind={props.filters.kind}
        kinds={props.filters.kinds}
        searchLabel={props.words.search}
        clearLabel={props.words.clearSearch}
        query={props.filters.query}
        vendorLabel={props.words.filterVendor}
        vendor={props.filters.vendor}
        vendors={props.filters.vendors}
        vendorMark={props.filters.vendorMark}
        failedLabel={props.words.failedOnly}
        isFailedOnly={props.filters.isFailedOnly}
        isLoading={props.isToolbarLoading}
        isPhone={props.isPhone}
        onKind={on.pickKind}
        onSearch={on.search}
        onVendor={on.pickVendor}
        onFailedOnly={on.setFailedOnly}
    />
)

/** The log page: the filters over the table. */
const PageLog = (props: LogParts): ReactElement => (
    <SlotView
        slot={props.props.lines}
        placeholder={PLACEHOLDER}
        labels={props.props.labels}
        onRetry={props.on.retry}
        failedPage={{ description: props.props.words.errorHint, reason: "failed" }}
        emptyPage={{
            icon: ICON_SOURCES.logs,
            description: props.props.words.emptyHint,
            actionLabel: props.props.words.emptyAction,
            actionHref: props.props.words.emptyHref,
        }}
        render={(lines, isLoading) => (
            <Section
                ariaLabel={props.props.words.title}
                filter={<Toolbar {...props} />}
                {...(props.props.words.caption === "" ? {} : { caption: props.props.words.caption })}
            >
                <Table {...props} shape="all" rows={lines.rows} isLoading={isLoading} />
            </Section>
        )}
    />
)

/** The log of one vendor, folded under its window. */
const VendorLog = (props: LogParts): ReactElement => (
    <Disclosure
        title={props.props.words.title}
        headingLevel={2}
        isExpanded={props.props.isExpanded}
        onExpandedChange={props.on.expand}
        body={
            <SlotView
                slot={props.props.lines}
                placeholder={PLACEHOLDER}
                labels={props.props.labels}
                onRetry={props.on.retry}
                render={(lines, isLoading) => (
                    <Table {...props} shape="vendor" rows={lines.rows} isLoading={isLoading} />
                )}
            />
        }
    />
)

/** The button that sends the open line's webhook again, at the foot of a phone's screen. */
const FootButton = ({ props, on }: LogParts): ReactElement => (
    <Button
        variant={props.detail?.isReplayMain === true ? "primary" : "border"}
        width="fill"
        isPending={props.isReplaying}
        onPress={() => on.replay(props.detail?.replayId ?? "")}
    >
        {props.words.replay}
    </Button>
)

/** The open line in a side sheet; on a phone it takes the screen and its button stands at the foot. */
const Detail = (input: LogParts): ReactElement => {
    const { props, on } = input
    const detail = props.detail
    const hasFootButton = detail !== null && props.isPhone && detail.replayId !== ""
    const bodyButton = props.isPhone ? {} : { onReplay: on.replay }
    return (
        <Drawer
            isOpen={detail !== null || props.isGone}
            onOpenChange={(isOpen) => {
                if (!isOpen) on.open("")
            }}
            title={props.isGone ? props.words.goneTitle : (detail?.title ?? "")}
            description={detail?.when ?? ""}
            closeLabel={props.words.close}
            placement="right"
            width="wide"
            {...(hasFootButton ? { footer: <FootButton {...input} /> } : {})}
        >
            {props.isGone ? <Text tone="muted">{props.words.goneText}</Text> : null}
            {detail === null ? null : (
                <LogLine
                    key={props.detailId}
                    detail={detail}
                    factsLabel={props.words.facts}
                    foldsLabel={props.words.folds}
                    replayLabel={props.words.replay}
                    codeLabels={props.codeLabels}
                    isReplaying={props.isReplaying}
                    {...bodyButton}
                />
            )}
        </Drawer>
    )
}

const bodyOf = ({ shape, ...parts }: SimulationLogBaseProps): ReactElement => {
    switch (shape) {
        case "all":
            return <PageLog {...parts} />
        case "vendor":
            return <VendorLog {...parts} />
    }
}

const SimulationLogView = (props: SimulationLogBaseProps): ReactElement => (
    <>
        {bodyOf(props)}
        <Detail props={props.props} on={props.on} />
    </>
)

/** The live log, newest first, and the line that is open. */
export const SimulationLogBase = (props: SimulationLogBaseProps): ReactElement => <SimulationLogView {...props} />
