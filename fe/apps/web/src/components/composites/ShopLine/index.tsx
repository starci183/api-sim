import { Avatar, Cluster, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** The shop on screen. */
type ShopLineProps = {
    readonly name: string
    /** The address of its picture, or none: the first letter of the name stands for it. */
    readonly picture: string | undefined
    /** On a phone the picture stands alone and carries the name for a screen reader. */
    readonly isPictureOnly: boolean
}

/** The colours of a shop without a picture, ink on ground reversed, which no played person can have. */
export const SHOP_TONE = { soft: "var(--foreground)", ink: "var(--background)" } as const

/** The shop on screen, by its picture and its name. */
export const ShopLine = (props: ShopLineProps): ReactElement => {
    const picture = props.picture === undefined ? {} : { src: props.picture }
    return props.isPictureOnly ? (
        <Avatar name={props.name} tone={SHOP_TONE} {...picture} />
    ) : (
        <Cluster gap="inline" align="center" wrap={false}>
            <Avatar name={props.name} tone={SHOP_TONE} {...picture} isDecorative />
            <Text as="span">{props.name}</Text>
        </Cluster>
    )
}
