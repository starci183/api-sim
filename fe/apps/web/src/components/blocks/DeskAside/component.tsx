import { Button, Cluster, Section, Stack, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { DeskJob } from "@/modules/types"

/** The jobs on offer. */
export interface DeskAsideView {
    readonly title: string
    readonly jobs: ReadonlyArray<DeskJob>
    readonly isPending: boolean
}

/** What it reports. */
export interface DeskAsideActions {
    readonly press: (job: DeskJob) => void
}

/** Props for {@link DeskAsideBase}. */
export type DeskAsideBaseProps = { readonly props: DeskAsideView; readonly on: DeskAsideActions }

/** One button a job, under the name of who does it; nothing while the open record has none. */
export const DeskAsideBase = (props: DeskAsideBaseProps): ReactElement | null => {
    if (props.props.jobs.length === 0) return null
    return (
        <Section title={props.props.title}>
            <Stack gap="inline">
                {props.props.jobs.map((job) => (
                    <Cluster key={job.id} gap="identity">
                        <Button
                            variant={job.isDanger ? "danger" : "border"}
                            isDisabled={props.props.isPending}
                            onPress={() => props.on.press(job)}
                        >
                            {job.label}
                        </Button>
                        <Text role="caption">{job.aside}</Text>
                    </Cluster>
                ))}
            </Stack>
        </Section>
    )
}
