import { Hero, Illustration } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { DARK_PICTURE_CLASS_NAME, LIGHT_PICTURE_CLASS_NAME } from "./classNames"

/** The words of the opening and where its two ways lead. */
export interface LandingHeroView {
    readonly title: string
    readonly lead: string
    readonly openLabel: string
    readonly openHref: string
    readonly samplesLabel: string
}

/** Props for {@link LandingHeroBase}. */
export type LandingHeroBaseProps = { readonly props: LandingHeroView }

const LandingHeroFace = ({ props }: LandingHeroBaseProps): ReactElement => (
    <Hero
        title={props.title}
        description={props.lead}
        primaryAction={{ label: props.openLabel, href: props.openHref, endArrow: true }}
        secondaryAction={{ label: props.samplesLabel, href: "#webhook-samples" }}
        media={
            <>
                <div className={LIGHT_PICTURE_CLASS_NAME}>
                    <Illustration
                        staticsKey="illustrations/landing-hero.webp"
                        assetSlot="illustrations/landing-hero"
                        ratio="4:3"
                        loading="eager"
                    />
                </div>
                <div className={DARK_PICTURE_CLASS_NAME}>
                    <Illustration
                        staticsKey="illustrations/landing-hero-dark.webp"
                        assetSlot="illustrations/landing-hero-dark"
                        ratio="4:3"
                    />
                </div>
            </>
        }
    />
)

/** Draws what the tool is, the two ways in and the picture. */
export const LandingHeroBase = (props: LandingHeroBaseProps): ReactElement => <LandingHeroFace {...props} />
