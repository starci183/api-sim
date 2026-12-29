import { AlertDialog } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** What the question draws. */
export interface ShopRemoveDialogView {
    readonly isOpen: boolean
    readonly title: string
    readonly description: string
    readonly confirm: string
    readonly cancel: string
    /** True for the last shop, which stays. */
    readonly isBlocked: boolean
}

/** What the question reports. */
export interface ShopRemoveDialogActions {
    readonly close: () => void
    readonly confirm: () => Promise<boolean>
}

/** Props for {@link ShopRemoveDialogBase}. */
export type ShopRemoveDialogBaseProps = {
    readonly props: ShopRemoveDialogView
    readonly on: ShopRemoveDialogActions
}

const ShopRemoveDialogFace = ({ props, on }: ShopRemoveDialogBaseProps): ReactElement => (
    <AlertDialog
        title={props.title}
        description={props.description}
        tone="negative"
        confirmLabel={props.confirm}
        cancelLabel={props.cancel}
        isConfirmDisabled={props.isBlocked}
        isOpen={props.isOpen}
        onOpenChange={(isOpen) => (isOpen ? undefined : on.close())}
        onConfirm={async () => ((await on.confirm()) ? "done" : "refused")}
    />
)

/** The question before a shop is deleted. */
export const ShopRemoveDialogBase = (props: ShopRemoveDialogBaseProps): ReactElement => (
    <ShopRemoveDialogFace {...props} />
)
