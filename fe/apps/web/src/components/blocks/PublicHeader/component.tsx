import { Button, TopBar } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { SiteBrand } from "@/components/composites/SiteBrand"

/** The words and places of the public header. */
export interface PublicHeaderView {
    readonly label: string
    readonly brand: string
    readonly docs: string
    readonly docsHref: string
    readonly repository: string
    readonly repositoryHref: string
    readonly signIn: string
    readonly signInHref: string
    /** The page below fills the window, so the header does too. */
    readonly isWide: boolean
    /** The name of the menu that holds what a phone has no room for. */
    readonly menu: string
}

/** Props for {@link PublicHeaderBase}. */
export type PublicHeaderBaseProps = { readonly props: PublicHeaderView }

const PublicHeaderFace = ({ props }: PublicHeaderBaseProps): ReactElement => (
    <TopBar
        aria-label={props.label}
        position="static"
        measure={props.isWide ? "full" : "page"}
        brand={<SiteBrand name={props.brand} />}
        fit={{
            navigationItems: [
                { id: "docs", label: props.docs, href: props.docsHref },
                { id: "repository", label: props.repository, href: props.repositoryHref },
            ],
            overflowLabel: props.menu,
        }}
        actions={
            <Button variant="border" href={props.signInHref}>
                {props.signIn}
            </Button>
        }
    />
)

/** The name of the tool, two links and the way in; on a phone the links move into the menu. */
export const PublicHeaderBase = (props: PublicHeaderBaseProps): ReactElement => <PublicHeaderFace {...props} />
