import { Button, Cluster, Input, Stack, Textarea } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { SetupDraft, SetupEditorWords, SetupRow } from "@/modules/types"

/** What a field reports. */
export interface SetupFieldActions {
    readonly edit: (id: string, value: string) => void
    readonly undo: (id: string) => void
    readonly save: (id: string) => void
    /** Takes a secret away. */
    readonly removeSecret: (id: string) => void
}

/** One value and what stands typed over it. */
type SetupFieldProps = {
    readonly row: SetupRow
    readonly draft: SetupDraft | undefined
    readonly words: SetupEditorWords
    readonly isPending: boolean
    readonly on: SetupFieldActions
}

const faultOf = (message: string) => (message === "" ? {} : { errorMessage: message, isInvalid: true })

/** What the field itself is drawn from; only the buttons under it wait on a write. */
type ControlProps = Omit<SetupFieldProps, "isPending">

const Control = ({ row, draft, words, on }: ControlProps): ReactElement => {
    const { look } = row
    const shared = {
        id: row.id,
        name: row.id,
        label: row.title,
        value: draft?.value ?? row.typed ?? "",
        ...faultOf(draft?.error ?? ""),
    }
    const change = (value: string): void => on.edit(row.id, value)
    if (look === "long") return <Textarea {...shared} rows={3} onValueChange={change} />
    if (look === "writeonly") {
        return (
            <Input
                {...shared}
                kind="password"
                autoComplete="off"
                placeholder={row.value}
                revealLabel={words.show}
                hideLabel={words.hide}
                onValueChange={change}
            />
        )
    }
    // an empty field has nothing to take away
    const copy = shared.value === "" ? {} : { isCopyable: true, copyLabel: words.copy, copiedLabel: words.copied }
    if (look === "copy") return <Input {...shared} {...copy} isReadOnly />
    if (look === "secret") {
        return (
            <Input
                {...shared}
                {...copy}
                kind="password"
                autoComplete="off"
                revealLabel={words.show}
                hideLabel={words.hide}
                onValueChange={change}
            />
        )
    }
    return <Input {...shared} {...copy} autoComplete="off" onValueChange={change} />
}

/** One value changed where it stands: the two buttons come only while something typed is not saved. */
export const SetupField = (props: SetupFieldProps): ReactElement => {
    const { row, draft, words, isPending, on } = props
    return (
        // the form grid zeroes the gaps of its direct child, so the field and its buttons stand in one of their own
        <Stack gap="row">
            <Stack gap="inline">
                <Control row={row} draft={draft} words={words} on={on} />
                {draft === undefined ? null : (
                    <Cluster gap="identity">
                        <Button variant="border" isPending={isPending} onPress={() => on.save(row.id)}>
                            {words.save}
                        </Button>
                        <Button variant="link" onPress={() => on.undo(row.id)}>
                            {words.undo}
                        </Button>
                    </Cluster>
                )}
                {row.isRemovable === true && draft === undefined ? (
                    <Cluster gap="identity">
                        <Button variant="link" onPress={() => on.removeSecret(row.id)}>
                            {words.removeSecret}
                        </Button>
                    </Cluster>
                ) : null}
            </Stack>
        </Stack>
    )
}
