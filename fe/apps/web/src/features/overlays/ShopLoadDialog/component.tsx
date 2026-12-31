import { Alert, Button, Dialog, FileButton, Section, Stack, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** One mistake of the file, in the reader's words, with where it stands. */
interface LoadProblem {
    readonly id: string
    readonly title: string
    readonly place: string
}

/** What the dialog draws. */
export interface ShopLoadDialogView {
    readonly isOpen: boolean
    readonly title: string
    readonly description: string
    readonly pick: string
    readonly pickLabel: string
    readonly load: string
    readonly closeLabel: string
    /** The name of the file that was checked, or an empty string. */
    readonly chosen: string
    /** What the check says; an empty string before there is one. */
    readonly summary: string
    readonly isGood: boolean
    readonly problems: ReadonlyArray<LoadProblem>
    readonly isPending: boolean
}

/** What the dialog reports. */
export interface ShopLoadDialogActions {
    readonly pick: (file: File) => void
    readonly load: () => void
    readonly close: () => void
}

/** Props for {@link ShopLoadDialogBase}. */
export type ShopLoadDialogBaseProps = {
    readonly props: ShopLoadDialogView
    readonly on: ShopLoadDialogActions
}

type ResultProps = Pick<ShopLoadDialogBaseProps, "props">

/** What the check of the chosen file says. */
const Verdict = ({ props }: ResultProps): ReactElement | null => {
    if (props.summary === "") return null
    return (
        <Stack gap="row">
            {props.chosen === "" ? null : (
                <Text role="caption" tone="muted">
                    {props.chosen}
                </Text>
            )}
            <Alert tone={props.isGood ? "informative" : "negative"} title={props.summary} />
        </Stack>
    )
}

/** What is wrong with the file, row by row. */
const Problems = ({ props }: ResultProps): ReactElement | null => {
    if (props.summary === "" || props.problems.length === 0) return null
    return (
        <Section
            kind="list"
            ariaLabel={props.title}
            items={props.problems.map((each) => ({
                id: each.id,
                title: each.title,
                description: each.place,
            }))}
            empty={null}
        />
    )
}

/** Loading a world file over everything. */
export const ShopLoadDialogBase = ({ props, on }: ShopLoadDialogBaseProps): ReactElement => (
    <Dialog
        size="md"
        title={props.title}
        description={props.description}
        isOpen={props.isOpen}
        onOpenChange={(isOpen) => (isOpen ? undefined : on.close())}
        closeLabel={props.closeLabel}
    >
        <Stack gap="section">
            <FileButton
                label={props.pickLabel}
                text={props.pick}
                accept="application/json,.json"
                isLoading={props.isPending}
                onFilesChange={([file]) => (file === undefined ? undefined : on.pick(file))}
            />
            <Verdict props={props} />
            <Problems props={props} />
            {props.isGood ? (
                <Button variant="danger" isPending={props.isPending} onPress={on.load}>
                    {props.load}
                </Button>
            ) : null}
        </Stack>
    </Dialog>
)
