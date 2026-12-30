import { HaravanGlyph } from "@/components/leaves/HaravanGlyph"
import { HARAVAN_UI } from "@/modules/config"
import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import type { DeskJob, DeskWords } from "@/modules/types"

/** The acts of the menu that are not played; the last two stand beside the menu on a wide frame. */
const SHUT = ["reorder", "copy", "edit", "archive", "apps", "print"] as const

const NARROW: ReadonlySet<string> = new Set(["apps", "print"])

/** What the menu of an order is given. */
type HaravanRecordMenuProps = {
    readonly t: DeskWords
    /** Listed at every width. */
    readonly jobs: ReadonlyArray<DeskJob>
    /** Listed in a narrow frame only. */
    readonly later: ReadonlyArray<DeskJob>
    readonly onJob: (job: DeskJob) => void
    readonly onSoon: () => void
}

/** What else can be done with an order: a worded button, three dots in a narrow frame. */
export const HaravanRecordMenu = (props: HaravanRecordMenuProps): ReactElement => {
    const { t } = props
    const [isOpen, setIsOpen] = useState(false)
    const entry = (job: DeskJob, isNarrowOnly: boolean): ReactElement => (
        <Fragment key={job.id} reason="external: the simulated vendor's app">
            <button
                type="button"
                className={HARAVAN_UI.entry}
                data-danger={job.isDanger}
                data-narrow={isNarrowOnly}
                onClick={() => {
                    setIsOpen(false)
                    props.onJob(job)
                }}
            >
                {job.label}
            </button>
        </Fragment>
    )
    return (
        <Fragment reason="external: the simulated vendor's app">
            <span className={HARAVAN_UI.menuBox}>
                <button
                    type="button"
                    className={HARAVAN_UI.button}
                    aria-label={t("acts")}
                    aria-expanded={isOpen}
                    onClick={() => setIsOpen(!isOpen)}
                >
                    <span className={HARAVAN_UI.wide}>
                        <HaravanGlyph name="down" size={14} />
                        {t("acts")}
                    </span>
                    <span className={HARAVAN_UI.narrow}>
                        <HaravanGlyph name="more" size={20} />
                    </span>
                </button>
                {isOpen ? (
                    <span className={HARAVAN_UI.list}>
                        {props.later.map((job) => entry(job, true))}
                        {SHUT.map((word) => (
                            <button
                                key={word}
                                type="button"
                                className={HARAVAN_UI.entry}
                                data-off="true"
                                data-narrow={NARROW.has(word)}
                                onClick={props.onSoon}
                            >
                                {t(word)}
                            </button>
                        ))}
                        {props.jobs.map((job) => entry(job, false))}
                    </span>
                ) : null}
            </span>
        </Fragment>
    )
}
