import { Dialog, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** What the gate draws. */
export interface ShopGateView {
    readonly isClosed: boolean
    readonly title: string
    readonly description: string
    readonly closeLabel: string
}

/** Props for {@link ShopGateBase}. */
export type ShopGateBaseProps = { readonly props: ShopGateView }

const ShopGateFace = ({ props }: ShopGateBaseProps): ReactElement => (
    <Dialog
        title={props.title}
        isOpen={props.isClosed}
        isDismissable={false}
        isKeyboardDismissDisabled
        closeLabel={props.closeLabel}
    >
        <Text>{props.description}</Text>
    </Dialog>
)

/** Says that the one shop a link was for does not exist; nothing of another shop is shown behind. */
export const ShopGateBase = (props: ShopGateBaseProps): ReactElement => <ShopGateFace {...props} />
