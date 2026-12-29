import { Avatar, Cluster, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { PROFILE_TONES } from "@/modules/config"

/** The shop on screen. */
type ShopLineProps = {
    readonly name: string
    /** On a phone the picture stands alone and carries the name for a screen reader. */
    readonly isPictureOnly: boolean
}

/** The colours of a shop without a picture, which no played person has at the head of the page. */
const SHOP_TONE = PROFILE_TONES.teal

/** The shop every vendor shows, by its picture and its name. */
export const ShopLine = (props: ShopLineProps): ReactElement =>
    props.isPictureOnly ? (
        <Avatar name={props.name} tone={SHOP_TONE} />
    ) : (
        <Cluster gap="inline" align="center" wrap={false}>
            <Avatar name={props.name} tone={SHOP_TONE} isDecorative />
            <Text as="span">{props.name}</Text>
        </Cluster>
    )
