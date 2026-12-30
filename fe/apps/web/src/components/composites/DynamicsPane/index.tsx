import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskSkinProps, WorkbenchField } from "@/modules/types"

/** A field of the form, and where a change of it goes. */
interface EntryProps {
    readonly field: WorkbenchField
    readonly on: DeskSkinProps["on"]
    readonly words: Readonly<Record<string, string>>
}

/** What a skin's screen is given. */
type DynamicsPaneProps = Readonly<DeskSkinProps>

/** The word of Sales Hub for a column of a form, and for a choice of one; a field without one keeps its own. */
const FIELD_WORDS: Readonly<Record<string, string>> = {
    firstname: "firstname",
    lastname: "lastname",
    emailaddress1: "email",
    telephone1: "phone",
    jobtitle: "jobtitle",
    name: "accountName",
    address1_city: "city",
    subject: "topic",
    company: "company",
    description: "description",
    profileId: "contactName",
    outcome: "outcome",
    actualvalue: "actual",
    won: "won",
    canceled: "canceled",
    "out-sold": "outsold",
}

/** One field of the form as Sales Hub draws it. */
const Entry = (props: EntryProps): ReactElement => {
    const { field, on, words } = props
    const named = (key: string, own: string): string => words[FIELD_WORDS[key] ?? ""] ?? own
    const value = String(field.value)
    return (
        <label className="dynamics-entry">
            <span>{named(field.name, field.label)}</span>
            {field.choices.length > 0 ? (
                <select value={value} onChange={(event) => on.change(field.name, event.target.value)}>
                    {field.choices.map((choice) => (
                        <option key={choice.id} value={choice.id}>
                            {named(choice.id, choice.label)}
                        </option>
                    ))}
                </select>
            ) : (
                <input value={value} onChange={(event) => on.change(field.name, event.target.value)} />
            )}
            {field.error === "" ? null : <em>{field.error}</em>}
        </label>
    )
}

/** The fields a pane does not ask: the record is already the one on screen. */
const GIVEN: ReadonlySet<string> = new Set(["opportunityId", "leadId", "contactId", "accountId"])

/** The side pane of "Qualify": what will be made, and after it the records that were linked. */
const Qualify = (props: DeskSkinProps): ReactElement | null => {
    const { desk, row, form, isPending } = props.props
    if (desk.state?.vendor !== "dynamics365") return null
    const { words, data } = desk.state
    const lead = data.tables.lead.find((each) => each.id === row?.id)
    const isDone = lead !== undefined && lead.statecode !== 0
    const opened = data.tables.opportunity.find((each) => each.lookups.originatingleadid?.id === lead?.id)
    const linked = [
        ["one_account", data.tables.account.find((each) => each.id === lead?.lookups.parentaccountid?.id)?.title],
        ["one_contact", data.tables.contact.find((each) => each.id === lead?.lookups.parentcontactid?.id)?.title],
        ["one_opportunity", opened?.title],
    ] as const
    const finish = (): void => {
        props.on.back()
        props.on.openKind("opportunity")
    }
    const title = (isDone ? words.qualified : words.qualifyTitle) ?? ""
    return (
        <Fragment reason="external: Microsoft Dynamics 365 Sales Hub, simulated">
            <div className="dynamics-scrim" data-kind="pane" data-status-bar="dark">
                <dialog open className="dynamics-pane" aria-label={title}>
                    <h2>{title}</h2>
                    <p>{isDone ? words.linked : words.qualifyIntro}</p>
                    {linked.map(([word, name]) => (
                        <div key={word} className="dynamics-entry">
                            <span>{words[word]}</span>
                            <output>{isDone ? (name ?? "---") : `${words[word] ?? ""} ${words.auto ?? ""}`}</output>
                        </div>
                    ))}
                    <footer>
                        {isDone ? (
                            <button type="button" data-primary="true" onClick={finish}>
                                {words.finish}
                            </button>
                        ) : (
                            <button
                                type="button"
                                data-primary="true"
                                disabled={form?.actionId !== "dynamics365.qualify" || isPending}
                                onClick={() => void props.on.submit()}
                            >
                                {words.qualify}
                            </button>
                        )}
                        <button type="button" onClick={props.on.back}>
                            {words.cancel}
                        </button>
                    </footer>
                </dialog>
            </div>
        </Fragment>
    )
}

/** What `+ New`, "Edit" and "Close opportunity" ask: a pane at the side, or a dialog in the middle for a closing. */
export const DynamicsPane = (props: DynamicsPaneProps): ReactElement | null => {
    const { desk, job, form, kind, isPending } = props.props
    if (job?.ask?.actionId === "dynamics365.qualify") return <Qualify {...props} />
    if (desk.state?.vendor !== "dynamics365" || !job?.ask) return null
    const { words } = desk.state
    const isClosing = job.ask.actionId === "dynamics365.close"
    const isReady = form?.actionId === job.ask.actionId
    const isEdit = job.id === "edit"
    const oneOf = words[`one_${kind.id}`] ?? ""
    const lead = (isEdit ? words.editTitle : words.quick) ?? ""
    const title = isClosing ? words.closeTitle : `${lead}: ${oneOf}`
    const submit = async (): Promise<void> => {
        if (await props.on.submit()) props.on.back()
    }
    return (
        <Fragment reason="external: Microsoft Dynamics 365 Sales Hub, simulated">
            <div
                className="dynamics-scrim"
                data-kind={isClosing ? "dialog" : "pane"}
                data-status-bar={isClosing ? undefined : "dark"}
            >
                <form
                    className="dynamics-pane"
                    aria-label={title}
                    onSubmit={(event) => {
                        event.preventDefault()
                        void submit()
                    }}
                >
                    <h2>{title}</h2>
                    {isClosing ? <p>{words.closeIntro}</p> : null}
                    {isReady ? (
                        form.rows
                            .flat()
                            .filter((field) => !GIVEN.has(field.name))
                            .map((field) => <Entry key={field.name} field={field} on={props.on} words={words} />)
                    ) : (
                        <p>{words.loading}</p>
                    )}
                    <footer>
                        <button type="submit" data-primary="true" disabled={!isReady || isPending}>
                            {isClosing ? words.ok : words.save}
                        </button>
                        <button type="button" onClick={props.on.back}>
                            {words.cancel}
                        </button>
                    </footer>
                </form>
            </div>
        </Fragment>
    )
}
