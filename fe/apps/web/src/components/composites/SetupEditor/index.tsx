import {
    Alert,
    Button,
    Cluster,
    Dialog,
    FileButton,
    Form,
    Input,
    RadioGroup,
    Select,
    Stack,
    Textarea,
} from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { SetupEditorView, SetupEditorWords } from "@/modules/types"

/** What the dialog reports. */
interface SetupEditorActions {
    readonly change: (key: "value" | "number" | "holder", value: string) => void
    readonly file: (file: File) => void
    readonly remove: () => void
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

const Field = ({ editor, words, on }: Omit<SetupEditorPartProps, "isPending">): ReactElement => {
    const shared = {
        id: "setup-value",
        name: "value",
        label: editor.title,
        value: editor.value,
        ...faultOf(editor.error),
    }
    const change = (value: string): void => on.change("value", value)
    if (editor.kind === "long") {
        return <Textarea {...shared} rows={4} description={editor.hint} onValueChange={change} />
    }
    if (editor.kind === "choice") {
        return (
            <RadioGroup
                label={editor.title}
                description={editor.hint}
                options={editor.choices.map((each) => ({ value: each.id, label: each.label }))}
                value={editor.value}
                onValueChange={change}
            />
        )
    }
    if (editor.kind === "secret" || editor.kind === "writeonly") {
        return (
            <Input
                {...shared}
                kind="password"
                autoComplete="off"
                description={editor.hint}
                revealLabel={words.show}
                hideLabel={words.hide}
                // a value that cannot be read back has nothing to copy but what was just typed
                {...(editor.kind === "secret"
                    ? { isCopyable: true, copyLabel: words.copy, copiedLabel: words.copied }
                    : {})}
                onValueChange={change}
            />
        )
    }
    return <Input {...shared} autoComplete="off" description={editor.hint} onValueChange={change} />
}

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

const Picture = (props: SetupEditorPartProps): ReactElement => (
    <Stack gap="row" align="start">
        {props.editor.error === "" ? null : <Alert tone="negative" title={props.editor.error} />}
        <Cluster gap="inline">
            <FileButton
                label={props.editor.title}
                text={props.words.pick}
                accept="image/png,image/jpeg,image/webp"
                description={props.editor.hint}
                isLoading={props.isPending}
                onFilesChange={([file]) => (file === undefined ? undefined : props.on.file(file))}
            />
            {props.editor.isRemovable ? (
                <Button variant="link" onPress={props.on.remove}>
                    {props.words.removePicture}
                </Button>
            ) : null}
        </Cluster>
    </Stack>
)

const Body = (props: SetupEditorPartProps): ReactElement => {
    const { editor, words } = props
    if (editor.kind === "picture") return <Picture {...props} />
    return (
        <Form label={editor.title} onSubmit={props.on.save} validationBehavior="aria">
            <Stack gap="row">
                {editor.kind === "bank" ? (
                    <Bank editor={editor} words={words} on={props.on} />
                ) : (
                    <Field editor={editor} words={words} on={props.on} />
                )}
                <Cluster gap="inline">
                    <Button variant="primary" type="submit" isPending={props.isPending}>
                        {words.save}
                    </Button>
                    {(editor.kind === "bank" || editor.kind === "writeonly") && editor.isRemovable ? (
                        <Button variant="danger" onPress={props.on.remove}>
                            {editor.kind === "bank" ? words.removeAccount : words.removeSecret}
                        </Button>
                    ) : null}
                </Cluster>
            </Stack>
        </Form>
    )
}

/** The smallest form that changes one value, over the list it was asked from. */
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
