import { Button, Form, Input } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { SetupDraft, SetupRow } from "@/modules/types"

/** The words of the field. */
export interface SetupWebhookWords {
    readonly placeholder: string
    /** Said on the button while no address stands. */
    readonly connect: string
    readonly change: string
}

/** The address the webhooks go to. */
type SetupWebhookProps = {
    readonly row: SetupRow
    readonly draft: SetupDraft | undefined
    readonly words: SetupWebhookWords
    readonly isPending: boolean
    readonly onEdit: (id: string, value: string) => void
    readonly onSave: (id: string) => void
}

/** The one thing to do on the tab of a vendor: say where its webhooks go. */
export const SetupWebhook = (props: SetupWebhookProps): ReactElement => {
    const { row, draft, words, isPending, onEdit, onSave } = props
    const isSet = (row.typed ?? "") !== ""
    const fault = draft?.error ?? ""
    return (
        <Form layout="inline" label={row.title} validationBehavior="aria" onSubmit={() => onSave(row.id)}>
            <Input
                id={row.id}
                name={row.id}
                label={row.title}
                autoComplete="off"
                placeholder={words.placeholder}
                value={draft?.value ?? row.typed ?? ""}
                onValueChange={(value) => onEdit(row.id, value)}
                {...(fault === "" ? {} : { errorMessage: fault, isInvalid: true })}
            />
            {/* an address that stands and was not touched asks for nothing */}
            {isSet && draft === undefined ? null : (
                <Button type="submit" variant="primary" isPending={isPending && draft !== undefined}>
                    {isSet ? words.change : words.connect}
                </Button>
            )}
        </Form>
    )
}
