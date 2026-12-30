import { EntryFrame, Illustration, Text } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { SiteBrand } from "@/components/composites/SiteBrand"
import { BRAND_CLASS_NAME, DARK_PICTURE_CLASS_NAME, LIGHT_PICTURE_CLASS_NAME } from "./classNames"

/** What an entry page hands its frame. */
type EntryShellProps = {
    /** The accessible name of the page's main region. */
    readonly label: string
    readonly brand: string
    readonly homeHref: string
    /** The advice under the card. */
    readonly footnote: string
    readonly children: ReactNode
}

/** An entry page: the picture on one half, the name of the tool and the card on the other. A phone has no picture. */
export const EntryShell = (props: EntryShellProps): ReactElement => (
    <EntryFrame
        label={props.label}
        identity={null}
        tools={
            <div className={BRAND_CLASS_NAME}>
                <SiteBrand name={props.brand} href={props.homeHref} />
            </div>
        }
        artwork={
            <>
                <div className={LIGHT_PICTURE_CLASS_NAME}>
                    <Illustration
                        staticsKey="illustrations/entry-blocks.webp"
                        assetSlot="illustrations/entry-blocks"
                        ratio="fill"
                        loading="eager"
                    />
                </div>
                <div className={DARK_PICTURE_CLASS_NAME}>
                    <Illustration
                        staticsKey="illustrations/entry-blocks-dark.webp"
                        assetSlot="illustrations/entry-blocks-dark"
                        ratio="fill"
                    />
                </div>
            </>
        }
        intro={null}
        footer={
            <Text role="caption" tone="muted">
                {props.footnote}
            </Text>
        }
    >
        {props.children}
    </EntryFrame>
)
