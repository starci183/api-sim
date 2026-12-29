import { Hero, Page } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { VendorSamples } from "@/components/blocks/VendorSamples"

/** Copy and links rendered by the landing page. */
export interface LandingPageContent {
    readonly title: string
    readonly lead: string
    readonly openLabel: string
    readonly openHref: string
    readonly docsLabel: string
    readonly docsHref: string
}

/** Props for the landing page: its words and where its two ways in go. */
export type LandingPageBaseProps = {
    readonly props: LandingPageContent
}

/** Draws the public page as one Grammar Page: what the tool is, the two ways in, and what each vendor sends. */
export const LandingPageBase = ({ props }: LandingPageBaseProps): ReactElement => (
    <Page>
        <Hero
            title={props.title}
            description={props.lead}
            primaryAction={{ label: props.openLabel, href: props.openHref }}
            secondaryAction={{ label: props.docsLabel, href: props.docsHref }}
        />
        <VendorSamples />
    </Page>
)
