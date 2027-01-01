import {
    Alert,
    Button,
    EmptyNotice,
    IconTile,
    Pane,
    PaneGrid,
    PaneHeader,
    PaneSection,
    type CodeBlockLabels,
} from "@starci/grammar/common"
import type { ReactElement } from "react"
import { LogLine, type LogLineWords } from "@/components/composites/LogLine"
import { LogList, type LogListWords } from "@/components/composites/LogList"
import {
    LogToolbar,
    type LogFilterActions,
    type LogFilterView,
    type LogToolbarWords,
} from "@/components/composites/LogToolbar"
import { SlotView } from "@/components/composites/SlotView"
import { ICON_SOURCES } from "@/components/leaves/Icon"
import { VendorLogo } from "@/components/leaves/VendorLogo"
import type { VendorId } from "@/modules/config"
import type { CodeColours, DataSlot, LogJobs, LogOpenJob, SlotLabels } from "@/modules/types"

/** The words of the log. */
export interface SimulationLogWords extends LogLineWords, LogListWords, LogToolbarWords {
    readonly title: string
    readonly replay: string
    readonly noMatch: string
    readonly emptyTitle: string
    readonly emptyHint: string
    readonly emptyAction: string
    readonly emptyHref: string
    readonly errorHint: string
    readonly loadOlder: string
    readonly back: string
    readonly goneTitle: string
    readonly goneText: string
}

/** What the log draws. */
export interface SimulationLogView {
    readonly words: SimulationLogWords
    readonly jobs: DataSlot<LogJobs>
    readonly labels: SlotLabels
    readonly filters: LogFilterView
    /** The open job, or null while none is. */
    readonly open: LogOpenJob | null
    readonly openId: string
    readonly openVendor: VendorId | undefined
    /** True where the reader opened the job: a phone then shows it in the place of the list. */
    readonly isChosen: boolean
    /** The side of the open job whose text is on show. */
    readonly part: string
    /** True where the server no longer has the line the address names. */
    readonly isGone: boolean
    /** True where one pane shows at a time, so what one says cannot stand in the other. */
    readonly isPhone: boolean
    readonly hasOlder: boolean
    readonly isLoadingOlder: boolean
    readonly codeLabels: Partial<CodeBlockLabels>
    /** The colours of the open job's texts. */
    readonly colours: CodeColours
    readonly isReplaying: boolean
}

/** What the log reports. */
export interface SimulationLogActions extends LogFilterActions {
    readonly open: (id: string) => void
    readonly pickPart: (part: string) => void
    readonly replay: (id: string) => void
    readonly retry: () => void
    readonly loadOlder: () => void
}

/** Props for {@link SimulationLogBase}. */
export type SimulationLogBaseProps = {
    readonly props: SimulationLogView
    readonly on: SimulationLogActions
}

type LogStateProps = SimulationLogBaseProps & { readonly jobs: LogJobs; readonly isLoading: boolean }

/** The rows drawn as bones while the first read waits. */
const PLACEHOLDER: LogJobs = {
    problems: [],
    rest: Array.from({ length: 8 }, (_, index) => ({
        key: String(index),
        id: String(index),
        time: "00:00",
        vendor: "zalo" as const,
        title: String(index),
        about: String(index),
    })),
}

const isBareOf = ({ jobs, isLoading }: LogStateProps): boolean =>
    !isLoading && jobs.problems.length + jobs.rest.length === 0

/** No job fits the filters, and the way out of them. */
const NoMatch = ({ props, on }: SimulationLogBaseProps): ReactElement => (
    <EmptyNotice
        message={props.words.noMatch}
        actionLabel={props.words.clear}
        actionVariant="border"
        onAction={on.clear}
    />
)

/** The filters, then the jobs under them; where no job fits, the wide pane beside says so. */
const Side = (input: LogStateProps): ReactElement => {
    const { props, on, jobs, isLoading } = input
    if (isBareOf(input) && !props.isPhone)
        return (
            <PaneSection>
                <LogToolbar words={props.words} filters={props.filters} on={on} isLoading={isLoading} />
            </PaneSection>
        )
    return (
        <>
            {/* a phone shows the list alone, with nothing above it that names the page */}
            {props.isPhone ? (
                <PaneSection align="center">
                    <PaneHeader headingLevel={1} title={props.words.title} />
                </PaneSection>
            ) : null}
            <PaneSection>
                <LogToolbar words={props.words} filters={props.filters} on={on} isLoading={isLoading} />
            </PaneSection>
            <PaneSection>
                {isBareOf(input) ? (
                    <NoMatch props={props} on={on} />
                ) : (
                    <LogList
                        words={props.words}
                        jobs={jobs}
                        openId={props.openId}
                        isLoading={isLoading}
                        onOpen={on.open}
                    />
                )}
                {props.hasOlder ? (
                    <Button isPending={props.isLoadingOlder} onPress={on.loadOlder}>
                        {props.words.loadOlder}
                    </Button>
                ) : null}
            </PaneSection>
        </>
    )
}

/** The open job under its name. */
const Room = (input: LogStateProps): ReactElement | null => {
    const { props, on } = input
    const { words, open, openVendor } = props
    if (props.isGone)
        return (
            <PaneSection>
                {props.isPhone ? (
                    <EmptyNotice
                        scope="page"
                        isError
                        reason="missing"
                        message={words.goneTitle}
                        description={words.goneText}
                        actionLabel={words.back}
                        onAction={() => on.open("")}
                    />
                ) : (
                    <EmptyNotice
                        scope="page"
                        isError
                        reason="missing"
                        message={words.goneTitle}
                        description={words.goneText}
                    />
                )}
            </PaneSection>
        )
    if (open === null)
        return isBareOf(input) ? (
            <PaneSection>
                <NoMatch props={props} on={on} />
            </PaneSection>
        ) : null
    return (
        <>
            <PaneSection align="center">
                <PaneHeader
                    headingLevel={1}
                    title={open.isFailure ? open.cause : open.title}
                    description={open.isFailure ? open.about : open.when}
                    back={{ label: words.back, onPress: () => on.open("") }}
                    {...(openVendor === undefined
                        ? {}
                        : { mark: <IconTile artwork={<VendorLogo vendor={openVendor} />} /> })}
                    {...(open.replayId === ""
                        ? {}
                        : {
                              actions: (
                                  <Button
                                      {...(open.isFailure ? { variant: "primary" as const } : {})}
                                      isPending={props.isReplaying}
                                      onPress={() => on.replay(open.replayId)}
                                  >
                                      {words.replay}
                                  </Button>
                              ),
                          })}
                />
            </PaneSection>
            <PaneSection gap="section">
                {open.advice === null ? null : (
                    <Alert tone="cautionary" title={open.advice.title} description={open.advice.text} />
                )}
                <LogLine
                    words={words}
                    detail={open}
                    part={props.part}
                    codeLabels={props.codeLabels}
                    colours={props.colours}
                    onPart={on.pickPart}
                />
            </PaneSection>
        </>
    )
}

/** The jobs on the ground and the open one on the raised pane; a phone shows one of the two. */
const Panes = (input: LogStateProps): ReactElement => {
    const { words, isChosen } = input.props
    return (
        <PaneGrid
            label={words.title}
            areas={{ base: [isChosen ? "main" : "list"], medium: ["list main"] }}
            columns={{ base: ["fill"], medium: ["list", "fill"] }}
        >
            <Pane area="list" content="full" scroll label={words.list} keepPlace="log">
                <Side {...input} />
            </Pane>
            <Pane area="main" content="full" scroll label={input.props.open?.title ?? words.title}>
                <Room {...input} />
            </Pane>
        </PaneGrid>
    )
}

/** The live log: every job in words, the failed ones first, beside the one that is open. */
export const SimulationLogBase = (props: SimulationLogBaseProps): ReactElement => {
    const { props: view, on } = props
    return (
        <SlotView
            slot={view.jobs}
            placeholder={PLACEHOLDER}
            labels={view.labels}
            onRetry={on.retry}
            failedPage={{ description: view.words.errorHint, reason: "failed" }}
            emptyPage={{
                icon: ICON_SOURCES.logs,
                description: view.words.emptyHint,
                actionLabel: view.words.emptyAction,
                actionHref: view.words.emptyHref,
            }}
            render={(jobs, isLoading) => <Panes {...props} jobs={jobs} isLoading={isLoading} />}
        />
    )
}
