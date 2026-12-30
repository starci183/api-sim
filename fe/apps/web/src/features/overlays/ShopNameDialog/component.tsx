import { Button, Dialog, Form, Input, Stack } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** What the dialog draws. */
export interface ShopNameDialogView {
    readonly isOpen: boolean
    readonly title: string
    readonly description: string
    readonly label: string
    readonly save: string
    readonly closeLabel: string
    readonly value: string
    readonly errorMessage: string
    readonly isPending: boolean
}

/** What the dialog reports. */
export interface ShopNameDialogActions {
    readonly change: (value: string) => void
    readonly submit: () => void
    readonly close: () => void
}

/** Props for {@link ShopNameDialogBase}. */
export type ShopNameDialogBaseProps = {
    readonly props: ShopNameDialogView
    readonly on: ShopNameDialogActions
}

const ShopNameDialogFace = ({ props, on }: ShopNameDialogBaseProps): ReactElement => (
    <Dialog
        title={props.title}
        description={props.description}
        size="sm"
        isOpen={props.isOpen}
        onOpenChange={(isOpen) => (isOpen ? undefined : on.close())}
        closeLabel={props.closeLabel}
    >
        <Form label={props.title} onSubmit={on.submit} validationBehavior="aria">
            <Stack gap="row">
                <Input
                    id="shop-name"
                    name="name"
                    label={props.label}
                    autoComplete="off"
                    value={props.value}
                    onValueChange={on.change}
                    {...(props.errorMessage === "" ? {} : { errorMessage: props.errorMessage, isInvalid: true })}
                />
                <Button variant="primary" type="submit" isPending={props.isPending}>
                    {props.save}
                </Button>
            </Stack>
        </Form>
    </Dialog>
)

/** The name of a new shop, or a new name for one. */
export const ShopNameDialogBase = (props: ShopNameDialogBaseProps): ReactElement => <ShopNameDialogFace {...props} />
