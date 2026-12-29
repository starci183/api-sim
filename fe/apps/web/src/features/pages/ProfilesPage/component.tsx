import type { ReactElement } from "react"
import { ProfileChooser } from "@/components/blocks/ProfileChooser"

/** What the page is handed. */
export interface ProfilesPageView {
    /** Where to go after choosing; an empty string means the overview. */
    readonly next: string
}

/** Props for {@link ProfilesPageBase}. */
export type ProfilesPageBaseProps = { readonly props: ProfilesPageView }

/** Who you are: the block draws the page, its head included. */
export const ProfilesPageBase = ({ props }: ProfilesPageBaseProps): ReactElement => <ProfileChooser next={props.next} />
