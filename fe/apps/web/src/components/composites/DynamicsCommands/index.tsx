import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { Icon } from "@/components/leaves/Icon"
import type { DeskJob, DeskSkinProps, DeskWords, DynamicsTable } from "@/modules/types"

/** The screen's own props, the table on show, and the record that is open. */
interface DynamicsCommandsProps {
    readonly screen: DeskSkinProps
    readonly table: DynamicsTable
    /** The id of the open record and its jobs, or null on the grid of the table. */
    readonly open: DynamicsOpenRecord | null
}

/** The record the commands act on, and the jobs it allows now. */
interface DynamicsOpenRecord {
    readonly id: string
    readonly jobs: ReadonlyArray<DeskJob>
}

/** One button of the command bar. */
interface DynamicsCommand {
    readonly id: string
    readonly label: string
    readonly onPress: () => void
    readonly isPrimary?: boolean
}

/** Makes the command of one job; "Qualify" and the closings ask in a pane first, the rest runs at once. */
type CommandMaker = (say: DeskWords, screen: DeskSkinProps, rowId: string, job: DeskJob) => DynamicsCommand

const run =
    (screen: DeskSkinProps, rowId: string, job: DeskJob): (() => void) =>
    () =>
        screen.on.press(rowId, job)

const close =
    (screen: DeskSkinProps, opportunityId: string, outcome: string): (() => void) =>
    () =>
        screen.on.ask("dynamics365.close", { opportunityId, outcome })

/** The commands of Sales Hub, by the id of the job. */
const MAKERS: Readonly<Record<string, CommandMaker>> = {
    qualify: (say, screen, rowId) => ({
        id: "qualify",
        label: say("app.qualify"),
        isPrimary: true,
        onPress: () => screen.on.ask("dynamics365.qualify", { leadId: rowId }),
    }),
    contacted: (say, ...at) => ({ id: "contacted", label: say("app.contacted"), onPress: run(...at) }),
    lost: (say, ...at) => ({ id: "lost", label: say("app.disqualify"), onPress: run(...at) }),
    won: (say, screen, rowId) => ({
        id: "won",
        label: say("app.closeWon"),
        isPrimary: true,
        onPress: close(screen, rowId, "won"),
    }),
    sold: (say, screen, rowId) => ({
        id: "sold",
        label: say("app.closeLost"),
        onPress: close(screen, rowId, "out-sold"),
    }),
    stage: (say, ...at) => ({ id: "stage", label: say("app.nextStage"), onPress: run(...at) }),
    edit: (say, ...at) => ({ id: "edit", label: say("app.edit"), onPress: run(...at) }),
    delete: (say, ...at) => ({ id: "delete", label: say("app.delete"), onPress: run(...at) }),
}

/** The action that "+ New" opens for a table; none for opportunities, which come from a lead. */
const NEW_ACTIONS: Readonly<Partial<Record<DynamicsTable, string>>> = {
    lead: "dynamics365.web-lead",
    contact: "dynamics365.contact",
    account: "dynamics365.account",
}

/** The commands that stand now: "+ New" over a table that has one, the way back and the record's jobs over a record. */
const commandsOf = (props: DynamicsCommandsProps): ReadonlyArray<DynamicsCommand> => {
    const { screen, table, open } = props
    const { say } = screen.props
    if (open !== null) {
        const back = { id: "back", label: say("app.back"), onPress: screen.on.back }
        return [back, ...open.jobs.flatMap((job) => MAKERS[job.id]?.(say, screen, open.id, job) ?? [])]
    }
    const action = NEW_ACTIONS[table]
    return action === undefined ? [] : [{ id: "new", label: say("app.new"), onPress: () => screen.on.ask(action, {}) }]
}

/** The command bar of Sales Hub. */
export const DynamicsCommands = (props: DynamicsCommandsProps): ReactElement => (
    <Fragment reason="external: Microsoft Dynamics 365 Sales Hub, simulated">
        <div className="dynamics-commands">
            {commandsOf(props).map((command) => (
                <button
                    key={command.id}
                    type="button"
                    data-primary={command.isPrimary === true}
                    onClick={command.onPress}
                >
                    {command.id === "new" ? <Icon name="add" /> : null}
                    {command.label}
                </button>
            ))}
        </div>
    </Fragment>
)
