import { IconTile, ListBox, Text, type ListBoxItem } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { VendorLogo } from "@/components/leaves/VendorLogo"
import type { LogJobs, LogJobView } from "@/modules/types"

/** The names of the list and of its two groups. */
export interface LogListWords {
    readonly list: string
    readonly problems: string
    readonly rest: string
}

/** What the list of jobs draws and reports. */
type LogListProps = {
    readonly words: LogListWords
    readonly jobs: LogJobs
    /** The row that is open, or an empty string. */
    readonly openId: string
    readonly isLoading: boolean
    readonly onOpen: (id: string) => void
}

const itemOf = (job: LogJobView, isProblem: boolean): ListBoxItem => ({
    id: job.id,
    label: job.title,
    description: isProblem ? (
        <Text as="span" role="caption" tone="danger">
            {job.about}
        </Text>
    ) : (
        job.about
    ),
    meta: job.time,
    ...(job.vendor === undefined ? {} : { leading: <IconTile artwork={<VendorLogo vendor={job.vendor} />} /> }),
})

/** The jobs of the log, the ones that need the reader first; the open one is marked by its fill. */
export const LogList = (props: LogListProps): ReactElement => {
    const { words, jobs, openId, isLoading, onOpen } = props
    const groups = [
        { id: "problems", label: words.problems, jobs: jobs.problems },
        { id: "rest", label: words.rest, jobs: jobs.rest },
    ].filter((group) => group.jobs.length > 0)
    return (
        <ListBox
            label={words.list}
            inset="panel"
            size="md"
            descriptionLines={1}
            selectionMode="single"
            selectionIndicator="none"
            selectedIds={openId === "" ? [] : [openId]}
            onSelectionChange={([id]) => (id === undefined ? undefined : onOpen(id))}
            isLoading={isLoading}
            sections={groups.map((group) => ({
                id: group.id,
                label: group.label,
                items: group.jobs.map((job) => itemOf(job, group.id === "problems")),
            }))}
        />
    )
}
