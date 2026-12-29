import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import { MisaGlyph, type GlyphName } from "@/components/leaves/MisaGlyph"
import type { DeskJob, DeskRow } from "@/modules/types"

/** The word of an empty list. */
interface NoDataProps {
    readonly label: string
}

/** What stands under the head of a table with no rows. */
export const NoData = (props: NoDataProps): ReactElement => (
    <Fragment reason="external: MISA AMIS">
        <span className="misa-nodata">
            <MisaGlyph name="file" />
            {props.label}
        </span>
    </Fragment>
)

/** A row and what one of its jobs does when pressed. */
interface RowJobsProps {
    readonly row: DeskRow
    readonly press: (rowId: string, job: DeskJob) => void
    /** The look of each: a link in a table, or a button. */
    readonly look?: string
}

/** The jobs of one row, side by side. */
export const RowJobs = (props: RowJobsProps): ReactElement => (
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

/** What closes a panel or a drawer. */
interface CloseProps {
    readonly label: string
    readonly close: () => void
}

/** The cross at the top right. */
export const Close = (props: CloseProps): ReactElement => (
    <Fragment reason="external: MISA AMIS">
        <button type="button" className="misa-x" aria-label={props.label} onClick={props.close}>
            <MisaGlyph name="close" />
        </button>
    </Fragment>
)

/** An entry the simulator does not play: its name, what it shows, and what it says once pressed. */
interface GreyedProps {
    readonly name: string
    readonly notice: string
    readonly look: string
    readonly glyph?: GlyphName
    readonly text?: string
}

/** A greyed entry of the vendor's menus; pressing it says it is not simulated, leaving it takes the words away. */
export const Greyed = (props: GreyedProps): ReactElement => {
    const { name, notice, look, glyph, text } = props
    const [isAsked, setIsAsked] = useState(false)
    return (
        <Fragment reason="external: MISA AMIS">
            <button
                type="button"
                className={look}
                data-off="true"
                aria-label={name}
                onClick={() => setIsAsked(true)}
                onBlur={() => setIsAsked(false)}
            >
                {glyph === undefined ? null : <MisaGlyph name={glyph} />}
                {text}
            </button>
            {isAsked ? <output className="misa-na">{`${name}: ${notice}`}</output> : null}
        </Fragment>
    )
}
