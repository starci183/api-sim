import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskJob, DeskRow } from "@/modules/types"

/** A row and what one of its jobs does when pressed. */
interface MisaRowJobsProps {
    readonly row: DeskRow
    readonly press: (rowId: string, job: DeskJob) => void
    /** The look of each: a link in a table, or a button. */
    readonly look?: string
}

/** The jobs of one row, side by side. */
export const MisaRowJobs = (props: MisaRowJobsProps): ReactElement => (
    <Fragment reason="external: MISA AMIS">
        {props.row.jobs.map((job) => (
            <button
                key={job.id}
                type="button"
                className={props.look ?? "misa-link"}
                onClick={() => props.press(props.row.id, job)}
            >
                {job.label}
            </button>
        ))}
    </Fragment>
)
