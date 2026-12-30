import { Button, Cluster, Hero, Illustration } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { HEADLINE_CLASS_NAME, DARK_PICTURE_CLASS_NAME, LIGHT_PICTURE_CLASS_NAME, WAY_CLASS_NAME } from "./classNames"

/** The words of the opening and where its two ways lead. */
export interface LandingHeroView {
    /** The headline; a line break in it is drawn. */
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
    <div className={HEADLINE_CLASS_NAME}>
        <Hero
            title={props.title}
            description={props.lead}
            supporting={
                <Cluster gap="row">
                    <div className={WAY_CLASS_NAME}>
                        <Button variant="primary" width="fill" href={props.openHref}>
                            {props.openLabel}
                        </Button>
                    </div>
                    <div className={WAY_CLASS_NAME}>
                        <Button variant="border" width="fill" href={props.docsHref}>
                            {props.docsLabel}
                        </Button>
                    </div>
                </Cluster>
            }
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
    </div>
)

/** Draws what the tool is, the two ways in and the picture. */
export const LandingHeroBase = (props: LandingHeroBaseProps): ReactElement => <LandingHeroFace {...props} />
