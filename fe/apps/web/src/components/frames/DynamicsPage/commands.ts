import type { DeskJob, DeskSkinProps } from "@/modules/types"

/** The words of Sales Hub, once the desk holds its records. */
const wordsOf = (props: DeskSkinProps): Readonly<Record<string, string>> => {
    const { state } = props.props.desk
    return state?.vendor === "dynamics365" ? state.words : {}
}

/** One button of the command bar; without a press it stands greyed. */
export interface DynamicsCommand {
    readonly id: string
    readonly label: string
    readonly onPress?: (() => void) | undefined
    readonly isPrimary?: boolean
}

/** The commands of Sales Hub for the jobs the record allows now. */
export const commandsOf = (
    props: DeskSkinProps,
    rowId: string,
    jobs: ReadonlyArray<DeskJob>,
): ReadonlyArray<DynamicsCommand> => {
    const words = wordsOf(props)
    const press = (job: DeskJob) => () => props.on.press(rowId, job)
    const close = (outcome: string) => () => props.on.ask("dynamics365.close", { opportunityId: rowId, outcome })
    const makers: Readonly<Record<string, (job: DeskJob) => DynamicsCommand>> = {
        qualify: () => ({
            id: "qualify",
            label: words.qualify ?? "",
            isPrimary: true,
            onPress: () => props.on.ask("dynamics365.qualify", { leadId: rowId }),
        }),
        contacted: (job) => ({ id: job.id, label: words.contacted ?? "", onPress: press(job) }),
        lost: (job) => ({ id: job.id, label: words.disqualify ?? "", onPress: press(job) }),
        won: (job) => ({ id: job.id, label: words.closeWon ?? "", isPrimary: true, onPress: close("won") }),
        sold: (job) => ({ id: job.id, label: words.closeLost ?? "", onPress: close("out-sold") }),
        stage: (job) => ({ id: job.id, label: words.nextStage ?? "", onPress: press(job) }),
        edit: (job) => ({ id: job.id, label: words.edit ?? "", onPress: press(job) }),
        delete: (job) => ({ id: job.id, label: words.delete ?? "", onPress: press(job) }),
    }
    const back = { id: "back", label: words.back ?? "", onPress: props.on.back }
    return [back, ...jobs.flatMap((job) => makers[job.id]?.(job) ?? [])]
}

/** The action that "+ New" opens for a table; none for opportunities, which come from a lead. */
const NEW_ACTIONS: Readonly<Record<string, string>> = {
    lead: "dynamics365.web-lead",
    contact: "dynamics365.contact",
    account: "dynamics365.account",
}

/** "+ New", where the table has one. */
export const newCommands = (props: DeskSkinProps, table: string): ReadonlyArray<DynamicsCommand> => {
    const action = NEW_ACTIONS[table]
    if (action === undefined) return []
    const label = wordsOf(props).new ?? ""
    return [{ id: "new", label, onPress: () => props.on.ask(action, {}) }]
}
