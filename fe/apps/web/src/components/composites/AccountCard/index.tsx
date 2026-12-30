import { Avatar, Button, Cluster, Stack, SurfaceCard, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { AccountCardView } from "@/modules/types"

/** What the card draws. */
type AccountCardProps = { readonly card: AccountCardView }

/** The shop as a vendor shows it, small, and the way to the vendor's preview. */
export const AccountCard = (props: AccountCardProps): ReactElement => (
    <Stack gap="row" align="start">
        <SurfaceCard ariaLabel={props.card.name}>
            <Cluster gap="inline" align="center" wrap={false}>
                <Avatar
                    name={props.card.name}
                    isDecorative
                    {...(props.card.logo === "" ? {} : { src: props.card.logo })}
                />
                <Text role="title.section">{props.card.name}</Text>
            </Cluster>
        </SurfaceCard>
        <Button href={props.card.previewHref}>{props.card.previewLabel}</Button>
    </Stack>
)
