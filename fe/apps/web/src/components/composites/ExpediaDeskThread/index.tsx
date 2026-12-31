import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ExpediaBar } from "@/components/leaves/ExpediaBar"
import type { DeskSkinProps, ExpediaDeskData, ExpediaThreadView } from "@/modules/types"

/** One thread and the line it is answered in. */
interface ExpediaDeskThreadProps {
    readonly data: ExpediaDeskData
    readonly thread: ExpediaThreadView
    readonly isPending: boolean
    readonly on: DeskSkinProps["on"]
}

/** Sends what a person of the hotel typed, and empties the field once it is taken. */
const write = async (form: HTMLFormElement, reservationId: string, on: DeskSkinProps["on"]): Promise<void> => {
    const value = new FormData(form).get("text")
    const text = typeof value === "string" ? value.trim() : ""
    if (text === "") return
    const body = { reservationId, sender: "property", text }
    if (await on.submit({ action: "message", body })) form.reset()
}

/** One thread of the Expedia partner app, answered by the hotel. */
export const ExpediaDeskThread = (props: ExpediaDeskThreadProps): ReactElement => {
    const { data, thread, on } = props
    const { words } = data
    return (
        <Fragment reason="external: the simulated vendor's app">
            <ExpediaBar title={thread.guest} sub={thread.stay} backLabel={words.back} back={on.back} />
            <div className="site-exp-desk__scroll site-exp-desk__talk">
                {thread.lines.length === 0 ? <p className="site-exp-desk__quiet">{words.silent}</p> : null}
                {thread.lines.map((line) => (
                    <div key={line.id} className="site-exp-desk__bubble" data-side={line.side}>
                        <span>{line.text}</span>
                        <span className="site-exp-desk__time">{line.time}</span>
                    </div>
                ))}
            </div>
            <form
                className="site-exp-desk__composer"
                onSubmit={(event) => {
                    event.preventDefault()
                    void write(event.currentTarget, thread.reservationId, on)
                }}
            >
                <input name="text" maxLength={2000} aria-label={words.reply} placeholder={words.reply} />
                <button type="submit" disabled={props.isPending}>
                    {words.send}
                </button>
            </form>
        </Fragment>
    )
}
