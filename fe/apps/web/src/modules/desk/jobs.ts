import type { DeskJob, SimulationActionBody } from "@/modules/types"

/** A job that is done at once, with the body its action takes. */
export const runs = (id: string, label: string, action: string, body: SimulationActionBody): DeskJob => ({
    id,
    label,
    isDanger: false,
    run: { action, body },
    ask: null,
})

/** The same job marked as one that takes something away. */
export const gives = (job: DeskJob): DeskJob => ({ ...job, isDanger: true })

/** How one vendor asks for a job that needs a form first: its action of that name, opened with the values. */
export const askerOf =
    (vendor: string) =>
    (id: string, label: string, action: string, values: Readonly<Record<string, string>>): DeskJob => ({
        id,
        label,
        isDanger: false,
        run: null,
        ask: { actionId: `${vendor}.${action}`, values },
    })
