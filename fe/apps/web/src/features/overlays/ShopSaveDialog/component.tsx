import { Button, Dialog, Stack, Switch } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** What the dialog draws. */
export interface ShopSaveDialogView {
    readonly isOpen: boolean
    readonly title: string
    readonly description: string
    readonly withKeys: string
    readonly warning: string
    readonly save: string
    readonly closeLabel: string
    readonly isWithKeys: boolean
    readonly isPending: boolean
}

/** What the dialog reports. */
export interface ShopSaveDialogActions {
    readonly setWithKeys: (isWithKeys: boolean) => void
    readonly save: () => void
    readonly close: () => void
}

/** Props for {@link ShopSaveDialogBase}. */
export type ShopSaveDialogBaseProps = {
    readonly props: ShopSaveDialogView
    readonly on: ShopSaveDialogActions
}

/** Saving the world as a file. */
export const ShopSaveDialogBase = ({ props, on }: ShopSaveDialogBaseProps): ReactElement => (
    <Dialog
        title={props.title}
        description={props.description}
        size="sm"
        isOpen={props.isOpen}
        onOpenChange={(isOpen) => (isOpen ? undefined : on.close())}
        closeLabel={props.closeLabel}
    >
        <Stack gap="row">
            <Switch
                label={props.withKeys}
                description={props.warning}
                kind="compact"
                isSelected={props.isWithKeys}
                onSelectedChange={on.setWithKeys}
            />
            <Button variant="primary" isPending={props.isPending} onPress={on.save}>
                {props.save}
            </Button>
        </Stack>
    </Dialog>
)
