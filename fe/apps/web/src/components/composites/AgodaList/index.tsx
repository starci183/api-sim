import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { AgodaBar } from "@/components/leaves/AgodaBar"
import { AgodaChoice } from "@/components/leaves/AgodaChoice"
import { AgodaIcon } from "@/components/leaves/AgodaIcon"
import { AgodaOff } from "@/components/leaves/AgodaOff"
import { AgodaTabs } from "@/components/leaves/AgodaTabs"
import { PhoneFace } from "@/components/leaves/PhoneFace"
import type { AgodaView, DeskSkinProps } from "@/modules/types"
import { AGODA_LIST } from "./classNames"
import { sift } from "./sift"
import type { BookingsProps, RowsProps } from "./types"

/** What the screen is given. */
type AgodaListProps = DeskSkinProps

type SearchProps = { readonly view: AgodaView }

/** The search over the reservations: by guest or number, day of arrival and status. Its pills are not played. */
const Search = (props: SearchProps): ReactElement => {
    const { search, bar } = props.view
    return (
        <Fragment reason="external: the simulated vendor's app">
            <form
                className={AGODA_LIST.tint}
                onChange={(event) => sift(event.currentTarget)}
                onSubmit={(event) => {
                    event.preventDefault()
                    sift(event.currentTarget)
                }}
            >
                <h3>{search.title}</h3>
                <label className={AGODA_LIST.field}>
                    <AgodaIcon name="search" />
                    <input type="search" name="text" placeholder={search.field} aria-label={search.field} />
                </label>
                <label className={AGODA_LIST.field}>
                    <AgodaIcon name="calendar" />
                    <span>{search.dates}</span>
                    <AgodaChoice name="arrival" label={search.dates} options={search.days} />
                </label>
                <button type="submit" className={AGODA_LIST.search}>
                    {search.button}
                </button>
                <span className={AGODA_LIST.pills}>
                    <AgodaChoice
                        name="status"
                        label={search.statuses[0]?.label ?? ""}
                        options={search.statuses}
                        isPill
                    />
                    {search.filters.map((filter) => (
                        <Fragment key={filter.id} reason="external: the simulated vendor's app">
                            <AgodaOff kind="pill" icon={filter.value} notHere={bar.notHere}>
                                {filter.label}
                            </AgodaOff>
                        </Fragment>
                    ))}
                </span>
            </form>
        </Fragment>
    )
}

/** The reservations, each a card. */
const Bookings = (props: BookingsProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <div className={AGODA_LIST.cards}>
            {props.view.bookings.map((booking) => (
                <Fragment key={booking.id} reason="external: the simulated vendor's app">
                    <div
                        className={AGODA_LIST.card}
                        data-new={props.fresh.includes(booking.id)}
                        data-find={booking.find.text}
                        data-arrival={booking.find.arrival}
                        data-status={booking.find.status}
                    >
                        <span className={AGODA_LIST.status} data-tone={booking.tone}>
                            {booking.status}
                        </span>
                        <span className={AGODA_LIST.name}>{booking.guest}</span>
                        {booking.lines.map((line) => (
                            <Fragment key={line.id} reason="external: the simulated vendor's app">
                                <span className={AGODA_LIST.grey}>{line.label}</span>
                            </Fragment>
                        ))}
                        <span className={AGODA_LIST.foot}>
                            <button
                                type="button"
                                className={AGODA_LIST.chat}
                                disabled={booking.threadId === ""}
                                aria-label={props.view.recordWords.contact}
                                onClick={() => {
                                    props.openThread(booking.threadId)
                                }}
                            >
                                <AgodaIcon name="chat" />
                            </button>
                            <button type="button" className={AGODA_LIST.details} onClick={() => props.open(booking.id)}>
                                {booking.details}
                            </button>
                        </span>
                    </div>
                </Fragment>
            ))}
        </div>
    </Fragment>
)

/** The guest messages, one row a conversation. */
const Threads = (props: RowsProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        {props.view.threadRows.map((row) => (
            <Fragment key={row.id} reason="external: the simulated vendor's app">
                <button
                    type="button"
                    className={AGODA_LIST.message}
                    data-new={props.fresh.includes(row.id)}
                    onClick={() => props.open(row.id)}
                >
                    <span className={AGODA_LIST.avatar}>
                        <PhoneFace initials={row.initials} picture={null} size={38} />
                        {row.isUnread ? <span className={AGODA_LIST.dot} /> : null}
                    </span>
                    <span className={AGODA_LIST.rest}>
                        <span className={AGODA_LIST.top}>
                            <b>{row.name}</b>
                            <span className={AGODA_LIST.grey}>{row.when}</span>
                        </span>
                        <span className={AGODA_LIST.line}>{row.preview}</span>
                        <span className={AGODA_LIST.grey}>{row.stay}</span>
                    </span>
                </button>
            </Fragment>
        ))}
    </Fragment>
)

type ContentProps = AgodaListProps & { readonly view: AgodaView }

/** What stands between the bar and the tabs. */
const Content = (props: ContentProps): ReactElement => {
    const { kind, newRowIds } = props.props
    const rows = { view: props.view, fresh: newRowIds, open: props.on.openRow }
    const openThread = (id: string): void => {
        props.on.openKind("messages")
        props.on.openRow(id)
    }
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={AGODA_LIST.body}>
                {kind.id === "messages" ? null : <Search view={props.view} />}
                <div
                    className={AGODA_LIST.empty}
                    data-none
                    hidden={(kind.id === "messages" ? props.view.threadRows : props.view.bookings).length > 0}
                >
                    {kind.empty}
                </div>
                {kind.id === "messages" ? <Threads {...rows} /> : <Bookings {...rows} openThread={openThread} />}
            </div>
        </Fragment>
    )
}

/** The two lists of Agoda's hotel app, filled or empty: its reservations and its guest messages. */
export const AgodaList = (props: AgodaListProps): ReactElement => {
    const { desk, kind } = props.props
    const view = desk.state?.vendor === "agoda" ? desk.state.data : undefined
    const isMessages = kind.id === "messages"
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={AGODA_LIST.app}>
                {view === undefined ? null : (
                    <Fragment reason="external: the simulated vendor's app">
                        <AgodaBar
                            kind={isMessages ? "inbox" : "home"}
                            title={isMessages ? view.messagesTitle : view.bar.name}
                            photo={view.bar.photo}
                            initials={view.bar.initials}
                            label={isMessages ? view.bar.back : view.bar.menu}
                            notHere={view.bar.notHere}
                            onPress={() => props.on.go(isMessages ? "home" : "menu")}
                        />
                        <Content {...props} view={view} />
                        <AgodaTabs
                            on={isMessages ? "messages" : "bookings"}
                            bar={view.bar}
                            go={props.on.go}
                            openKind={props.on.openKind}
                        />
                    </Fragment>
                )}
            </div>
        </Fragment>
    )
}
