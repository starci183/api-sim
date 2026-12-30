import { EntryFrame, Illustration, Stack, Text } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { SiteBrand } from "@/components/composites/SiteBrand"
import { DARK_PICTURE_CLASS_NAME, LIGHT_PICTURE_CLASS_NAME } from "./classNames"

/** What an entry page hands its frame. */
type EntryShellProps = {
    /** The accessible name of the page's main region. */
    readonly label: string
    readonly brand: string
    readonly homeHref: string
    /** What the tool does, beside its artwork. */
    readonly description: string
    readonly children: ReactNode
}

/** An entry page: the picture on one half, the card on the other. On phones the brand moves above the card. */
export const EntryShell = (props: EntryShellProps): ReactElement => (
    <EntryFrame
        label={props.label}
        identity={<SiteBrand name={props.brand} href={props.homeHref} />}
        tools={null}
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
        intro={
            <Stack gap="identity" align="start">
                <SiteBrand name={props.brand} href={props.homeHref} />
                <Text tone="muted">{props.description}</Text>
            </Stack>
        }
        footer={null}
    >
        {props.children}
    </EntryFrame>
)
