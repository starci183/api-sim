import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { AgodaBar } from "@/components/leaves/AgodaBar"
import { AgodaOff } from "@/components/leaves/AgodaOff"
import type { AgodaView, AgodaViewRecord, AgodaViewThread, DeskSkinProps } from "@/modules/types"
import { AGODA_RECORD } from "./classNames"
import { write } from "./write"

/** What the screen is given. */
type AgodaRecordProps = DeskSkinProps

/** One reservation and what is done with it. */
type BookingProps = AgodaRecordProps & { readonly view: AgodaView; readonly record: AgodaViewRecord }

/** The two buttons under a reservation's name. */
const Actions = (props: BookingProps): ReactElement => {
    const { record, view } = props
    const acknowledge = props.props.row?.jobs.find((each) => each.id === "acknowledge")
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={AGODA_RECORD.actions}>
                <button
                    type="button"
                    className={AGODA_RECORD.outline}
                    disabled={record.threadId === ""}
                    onClick={() => {
                        props.on.openKind("messages")
                        props.on.openRow(record.threadId)
                    }}
                >
                    {view.recordWords.contact}
                </button>
                {acknowledge === undefined ? (
                    <span className={AGODA_RECORD.status}>{view.recordWords.acknowledged}</span>
                ) : (
                    <button
                        type="button"
                        className={AGODA_RECORD.pending}
                        disabled={props.props.isPending}
                        onClick={() => props.on.press(record.id, acknowledge)}
                    >
                        {view.recordWords.pending}
                    </button>
                )}
            </div>
        </Fragment>
    )
}

type SheetProps = Pick<BookingProps, "view" | "on">

/** The sheet that acknowledges a reservation; the code the real app asks for is not played. */
const Sheet = (props: SheetProps): ReactElement => {
    const words = props.view.recordWords
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={AGODA_RECORD.veil}>
                <dialog open className={AGODA_RECORD.sheet} aria-label={words.sheetTitle}>
                    <h4>{words.sheetTitle}</h4>
                    <span>{words.sheetAsk}</span>
                    <AgodaOff kind="field" notHere={props.view.bar.notHere} icon="key">
                        {words.sheetField}
                    </AgodaOff>
                    <div className={AGODA_RECORD.actions}>
                        <button type="button" className={AGODA_RECORD.outline} onClick={props.on.back}>
                            {words.sheetClose}
                        </button>
                        <button type="button" className={AGODA_RECORD.main} onClick={props.on.confirm}>
                            {words.sheetApply}
                        </button>
                    </div>
                </dialog>
            </div>
        </Fragment>
    )
}

/** One reservation, with the sheet while that job waits. */
const Booking = (props: BookingProps): ReactElement => {
    const { record, view } = props
    const { failed, job } = props.props
    return (
        <Fragment reason="external: the simulated vendor's app">
            <AgodaBar
                kind="back"
                title={view.recordWords.title}
                label={view.bar.back}
                notHere={view.bar.notHere}
                onPress={props.on.back}
            />
            <div className={AGODA_RECORD.body}>
                <div className={AGODA_RECORD.cards}>
                    <div>
                        <span className={AGODA_RECORD.status} data-tone={record.tone}>
                            {record.status}
                        </span>
                        <div className={AGODA_RECORD.name}>{record.guest}</div>
                        <div className={AGODA_RECORD.grey}>{record.number}</div>
                    </div>
                    <Actions {...props} />
                    {failed?.rowId === record.id ? <div role="alert">{failed.label}</div> : null}
                    {record.groups.map((group) => (
                        <Fragment key={group.id} reason="external: the simulated vendor's app">
                            <div>
                                <div className={AGODA_RECORD.group}>{group.title}</div>
                                {group.pairs.map((pair) => (
                                    <Fragment key={pair.id} reason="external: the simulated vendor's app">
                                        <div className={AGODA_RECORD.pair}>
                                            <span>{pair.label}</span>
                                            <span>{pair.value}</span>
                                        </div>
                                    </Fragment>
                                ))}
                            </div>
                        </Fragment>
                    ))}
                </div>
            </div>
            {job === null ? null : <Sheet view={view} on={props.on} />}
        </Fragment>
    )
}

/** One conversation. */
type ThreadProps = AgodaRecordProps & { readonly view: AgodaView; readonly thread: AgodaViewThread }

/** Where a person of the hotel writes to the guest. */
const Composer = (props: ThreadProps): ReactElement => {
    const { composer } = props.view
    return (
        <Fragment reason="external: the simulated vendor's app">
            <form
                className={AGODA_RECORD.composer}
                onSubmit={(event) => {
                    event.preventDefault()
                    void write(event.currentTarget, props.thread.bookingId, props.on.submit)
                }}
            >
                <input className={AGODA_RECORD.write} name="text" maxLength={2800} placeholder={composer.field} />
                <button type="submit" className={AGODA_RECORD.send} disabled={props.props.isPending}>
                    {composer.send}
                </button>
            </form>
        </Fragment>
    )
}

/** The conversation of one booking. A message that arrives while it is open slides in. */
const Thread = (props: ThreadProps): ReactElement => {
    const { thread, view } = props
    return (
        <Fragment reason="external: the simulated vendor's app">
            <AgodaBar
                kind="plain"
                title={thread.name}
                sub={thread.sub}
                label={view.bar.back}
                notHere={view.bar.notHere}
                onPress={props.on.back}
            />
            <div className={AGODA_RECORD.thread}>
                <div className={AGODA_RECORD.turns}>
                    {thread.turns.map((turn) => (
                        <Fragment key={turn.id} reason="external: the simulated vendor's app">
                            <div className={AGODA_RECORD.turn} data-sender={turn.sender}>
                                <span className={AGODA_RECORD.grey}>{turn.author}</span>
                                <span className={turn.sender === "agoda" ? AGODA_RECORD.grey : AGODA_RECORD.bubble}>
                                    {turn.text}
                                </span>
                                <span className={AGODA_RECORD.grey}>{turn.time}</span>
                            </div>
                        </Fragment>
                    ))}
                </div>
            </div>
            <Composer {...props} />
        </Fragment>
    )
}

/** What stands on the screen: the reservation that is open, or its conversation. */
const Open = (props: AgodaRecordProps): ReactElement | null => {
    const { desk, kind, row } = props.props
    const view = desk.state?.vendor === "agoda" ? desk.state.data : undefined
    if (view === undefined || row === null) return null
    const thread = view.threads.find((each) => each.id === row.id)
    const record = view.records.find((each) => each.id === row.id)
    if (kind.id === "messages") return thread === undefined ? null : <Thread {...props} view={view} thread={thread} />
    return record === undefined ? null : <Booking {...props} view={view} record={record} />
}

/** One record of Agoda's hotel app: a reservation, or the conversation of one. */
export const AgodaRecord = (props: AgodaRecordProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <div className={AGODA_RECORD.app}>
            <Open {...props} />
        </div>
    </Fragment>
)
