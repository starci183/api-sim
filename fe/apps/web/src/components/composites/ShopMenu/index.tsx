import { Avatar, Cluster, ListBox, PlainPressable, Popover, Stack } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { SHOP_TONE } from "@/components/composites/ShopLine"
import { Icon } from "@/components/leaves/Icon"
import type { ShopChoice, ShopMenuWords } from "@/modules/types"

/** The shop switch of the bar. */
type ShopMenuProps = {
    readonly words: ShopMenuWords
    readonly shops: ReadonlyArray<ShopChoice>
    readonly current: ShopChoice
    /** The shop on screen as the bar draws it. */
    readonly line: ReactElement
    readonly isPictureOnly: boolean
    readonly isOpen: boolean
    readonly onOpen: (isOpen: boolean) => void
    readonly onChoose: (id: string) => void
    readonly onCommand: (id: string) => void
}

const itemOf = (shop: ShopChoice) => ({
    id: shop.id,
    label: shop.name,
    leading: (
        <Avatar
            name={shop.name}
            tone={SHOP_TONE}
            {...(shop.picture === undefined ? {} : { src: shop.picture })}
            isDecorative
        />
    ),
})

/** The shops with the chosen one ticked, then what is done with them. */
export const ShopMenu = (props: ShopMenuProps): ReactElement => (
    <Popover
        label={props.words.menu}
        size="sm"
        placement="bottom"
        isOpen={props.isOpen}
        onOpenChange={props.onOpen}
        trigger={
            <PlainPressable size="control" aria-label={props.words.trigger}>
                <Cluster gap="inline" align="center" wrap={false}>
                    {props.line}
                    {props.isPictureOnly ? null : <Icon name="menu" />}
                </Cluster>
            </PlainPressable>
        }
    >
        <Stack gap="row">
            <ListBox
                label={props.words.list}
                inset="panel"
                selectionMode="single"
                selectedIds={[props.current.id]}
                onSelectionChange={([id]) => (id === undefined ? undefined : props.onChoose(id))}
                items={props.shops.map((each) => itemOf(each))}
            />
            <ListBox
                label={props.words.commandsLabel}
                inset="panel"
                selectionMode="none"
                onAction={props.onCommand}
                items={props.words.commands}
            />
        </Stack>
    </Popover>
)
