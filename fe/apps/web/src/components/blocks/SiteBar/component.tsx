import { Avatar, Button, TopBar, type AvatarProps } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { SiteBrand } from "@/components/composites/SiteBrand"
import { PHONE_ONLY_CLASS_NAME, WIDE_ONLY_CLASS_NAME } from "./classNames"

/** The words and places of the bar. */
export interface SiteBarView {
    readonly brand: string
    readonly homeHref: string
    readonly docs: string
    readonly docsHref: string
    /** The name on the picture of the person played; an empty string while nobody is signed in. */
    readonly person: string
    readonly tone: AvatarProps["tone"] | undefined
}

/** What the bar reports. */
export interface SiteBarActions {
    /** The picture was pressed, on a phone. */
    readonly openAccount: () => void
}

/** Props for {@link SiteBarBase}. */
export type SiteBarBaseProps = {
    readonly props: SiteBarView
    readonly on: SiteBarActions
}

const personMark = ({ props, on }: SiteBarBaseProps): ReactElement => (
    <div className={PHONE_ONLY_CLASS_NAME}>
        <Avatar
            name={props.person}
            {...(props.tone === undefined ? {} : { tone: props.tone })}
            onPress={on.openAccount}
        />
    </div>
)

const SiteBarFace = ({ props, on }: SiteBarBaseProps): ReactElement => (
    <TopBar
        startInset="sidebar"
        brand={<SiteBrand name={props.brand} href={props.homeHref} />}
        actions={
            <>
                <div className={WIDE_ONLY_CLASS_NAME}>
                    <Button variant="link" href={props.docsHref}>
                        {props.docs}
                    </Button>
                </div>
                {props.person === "" ? null : personMark({ props, on })}
            </>
        }
    />
)

/** The bar of the tool: its name, the documentation, and on a phone the person being played. */
export const SiteBarBase = (props: SiteBarBaseProps): ReactElement => <SiteBarFace {...props} />
