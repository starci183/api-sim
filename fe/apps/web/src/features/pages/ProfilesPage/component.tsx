import { Page, Stack, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ProfileChooser } from "@/components/blocks/ProfileChooser"

/** What the front door says. */
export interface ProfilesPageView {
    readonly title: string
    readonly description: string
    /** Where to go after choosing; an empty string means the overview. */
    readonly next: string
}

/** Props for {@link ProfilesPageBase}. */
export type ProfilesPageBaseProps = { readonly props: ProfilesPageView }

/** The front door: who are you, and the profiles to choose from or manage. */
export const ProfilesPageBase = ({ props }: ProfilesPageBaseProps): ReactElement => (
    <Page header={{ title: props.title, breadcrumbs: "root" }} measure="narrow">
        <Stack gap="section">
            <Text tone="muted">{props.description}</Text>
            <ProfileChooser isManageable next={props.next} />
        </Stack>
    </Page>
)
