import { Hero, Illustration } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** The words of the opening and where its two ways lead. */
export interface LandingHeroView {
    readonly title: string
    readonly lead: string
    readonly openLabel: string
    readonly openHref: string
    readonly docsLabel: string
    readonly docsHref: string
}

/** Props for {@link LandingHeroBase}. */
export type LandingHeroBaseProps = { readonly props: LandingHeroView }

const LandingHeroFace = ({ props }: LandingHeroBaseProps): ReactElement => (
    <Hero
        title={props.title}
        description={props.lead}
        primaryAction={{ label: props.openLabel, href: props.openHref }}
        secondaryAction={{ label: props.docsLabel, href: props.docsHref }}
        media={
            <Illustration
                staticsKey="illustrations/landing-hero.webp"
                assetSlot="illustrations/landing-hero"
                ratio="4:3"
                loading="eager"
            />
        }
    />
)

/** Draws what the tool is, the two ways in and the picture. */
export const LandingHeroBase = (props: LandingHeroBaseProps): ReactElement => <LandingHeroFace {...props} />
