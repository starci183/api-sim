import { SapoButton, SAPO_UI } from "@/components/branches/SapoScreen"
import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskJob } from "@/modules/types"

/** The acts of a record, by where they stand. */
interface SapoJobSplit {
    readonly main: DeskJob | undefined
    readonly second: DeskJob | undefined
    readonly rest: ReadonlyArray<DeskJob>
}

/** The one act the footer shows solid, the second it shows outlined, and the rest, which wait under the dots. */
export const splitJobs = (jobs: ReadonlyArray<DeskJob>): SapoJobSplit => {
    const first = (ids: ReadonlyArray<string>) => ids.flatMap((id) => jobs.filter((job) => job.id === id))[0]
    const main = first(["approve", "ship", "price", "payment"])
    const second = main?.id === "payment" ? undefined : first(["payment"])
    return { main, second, rest: jobs.filter((job) => job !== main && job !== second) }
}

type SapoRecordJobsProps = {
    readonly jobs: ReadonlyArray<DeskJob>
    readonly isMenuOpen: boolean
    readonly isPending: boolean
    readonly closeLabel: string
    readonly onClose: () => void
    readonly onPress: (job: DeskJob) => void
}

/** The two buttons of the foot, and the sheet of the other acts behind the dots. */
export const SapoRecordJobs = (props: SapoRecordJobsProps): ReactElement => {
    const { main, second, rest } = splitJobs(props.jobs)
    const button = (job: DeskJob, look: "solid" | "outline" | "danger"): ReactElement => (
        <SapoButton
            key={job.id}
            label={job.label}
            look={look}
            isDisabled={props.isPending}
            onPress={() => props.onPress(job)}
        />
    )
    return (
        <Fragment reason="external: the simulated vendor's app">
            {main === undefined && second === undefined ? null : (
                <div className={SAPO_UI.foot}>
                    {second === undefined ? null : button(second, "outline")}
                    {main === undefined ? null : button(main, "solid")}
                </div>
            )}
            {!props.isMenuOpen || rest.length === 0 ? null : (
                <div className={SAPO_UI.dim}>
                    <dialog open className={SAPO_UI.sheet}>
                        {rest.map((job) => button(job, job.isDanger ? "danger" : "outline"))}
                        <SapoButton label={props.closeLabel} look="outline" onPress={props.onClose} />
                    </dialog>
                </div>
            )}
        </Fragment>
    )
}
