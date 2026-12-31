import { Button, Cluster, Dialog, Form, Input, Select, Stack } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { SetupEditorView, SetupEditorWords } from "@/modules/types"

/** What the dialog reports. */
interface SetupEditorActions {
    readonly change: (key: "value" | "number" | "holder", value: string) => void
    readonly save: () => void
    readonly close: () => void
}

/** What the dialog draws: it is open while there is an editor. */
type SetupEditorProps = {
    readonly editor: SetupEditorView | null
    readonly words: SetupEditorWords
    readonly isPending: boolean
    readonly on: SetupEditorActions
}

/** What a part of the open dialog draws. */
type SetupEditorPartProps = {
    readonly editor: SetupEditorView
    readonly words: SetupEditorWords
    readonly isPending: boolean
    readonly on: SetupEditorActions
}

const faultOf = (message: string) => (message === "" ? {} : { errorMessage: message, isInvalid: true })

const Bank = (props: Omit<SetupEditorPartProps, "isPending">): ReactElement => {
    const { editor, words } = props
    return (
        <Stack gap="row">
            <Select
                label={words.bank}
                options={editor.choices}
                value={editor.value}
                onValueChange={(next) => props.on.change("value", next ?? "")}
            />
            <Input
                id="setup-number"
                name="number"
                label={words.number}
                autoComplete="off"
                value={editor.number}
                onValueChange={(value) => props.on.change("number", value)}
                {...faultOf(editor.numberError)}
            />
            <Input
                id="setup-holder"
                name="holder"
                label={words.holder}
                autoComplete="off"
                value={editor.holder}
                onValueChange={(value) => props.on.change("holder", value)}
                {...faultOf(editor.holderError)}
            />
        </Stack>
    )
}

const Body = (props: SetupEditorPartProps): ReactElement => (
    <Form label={props.editor.title} onSubmit={props.on.save} validationBehavior="aria">
        <Stack gap="row">
            <Bank editor={props.editor} words={props.words} on={props.on} />
            <Cluster gap="inline">
                <Button variant="primary" type="submit" isPending={props.isPending}>
                    {props.words.save}
                </Button>
            </Cluster>
        </Stack>
    </Form>
)

/** The dialog of a bank account: the one thing on the tab that is three values at once. */
export const SetupEditor = (props: SetupEditorProps): ReactElement => (
    <Dialog
        title={props.editor?.title ?? ""}
        size="sm"
        isOpen={props.editor !== null}
        onOpenChange={(isOpen) => (isOpen ? undefined : props.on.close())}
        closeLabel={props.words.closeLabel}
    >
        {props.editor === null ? null : (
            <Body editor={props.editor} words={props.words} isPending={props.isPending} on={props.on} />
        )}
    </Dialog>
)
