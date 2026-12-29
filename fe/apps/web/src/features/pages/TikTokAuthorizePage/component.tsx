import { Page, Stack, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ProfileChooser } from "@/components/blocks/ProfileChooser"
import type { VendorSignInScreen } from "@/modules/workspace"

/** Props for {@link TikTokAuthorizePageBase}. */
export type TikTokAuthorizePageBaseProps = { readonly props: VendorSignInScreen }

/** The plain frame of this vendor's sign-in screen: a profile is chosen first, and the window goes under it. */
export const TikTokAuthorizePageBase = ({ props }: TikTokAuthorizePageBaseProps): ReactElement => (
    <Page header={{ title: props.title, breadcrumbs: "root" }} measure="narrow">
        <Stack gap="section">
            <Text tone="muted">{props.requestLine}</Text>
            <ProfileChooser isSignIn />
        </Stack>
    </Page>
)
