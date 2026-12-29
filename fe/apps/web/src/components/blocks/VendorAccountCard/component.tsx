import { Avatar, Button, Cluster, Stack, SurfaceCard, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** What the card draws. */
export interface VendorAccountCardView {
    readonly name: string
    /** The address of the logo, or nothing where there is none. */
    readonly logo: string | undefined
    readonly previewLabel: string
    readonly previewHref: string
}

/** Props for {@link VendorAccountCardBase}. */
export type VendorAccountCardBaseProps = { readonly props: VendorAccountCardView }

/** The shop as the vendor shows it, small, and the way to the vendor's preview. */
export const VendorAccountCardBase = (props: VendorAccountCardBaseProps): ReactElement => (
    <Stack gap="row" align="start">
        <SurfaceCard ariaLabel={props.props.name}>
            <Cluster gap="inline" align="center" wrap={false}>
                <Avatar
                    name={props.props.name}
                    isDecorative
                    {...(props.props.logo === undefined ? {} : { src: props.props.logo })}
                />
                <Text role="title.section">{props.props.name}</Text>
            </Cluster>
        </SurfaceCard>
        <Button href={props.props.previewHref}>{props.props.previewLabel}</Button>
    </Stack>
)
