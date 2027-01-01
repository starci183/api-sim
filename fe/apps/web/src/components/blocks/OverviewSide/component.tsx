import {
    Accordion,
    CodeBlock,
    Link,
    Section,
    Stack,
    Text,
    type CodeBlockLabels,
    type ListRowData,
} from "@starci/grammar/common"
import type { ReactElement } from "react"
import { vendorLogoSources } from "@/components/leaves/VendorLogo"
import type { OverviewMode, OverviewRetrying } from "@/modules/types"

/** What stands beside the vendors. */
export interface OverviewSideView {
    readonly retrying: ReadonlyArray<OverviewRetrying>
    readonly retryingTitle: string
    readonly send: string
    readonly modes: ReadonlyArray<OverviewMode>
    readonly modesTitle: string
    readonly turnOff: string
    readonly connectTitle: string
    readonly connectAction: string
    readonly connectDescription: string
    readonly connectHref: string
    readonly origins: string
    /** How many hosts the table holds; an empty string until it is read. */
    readonly originsCount: string
    /** The table as text to copy. */
    readonly originsCode: string
    readonly codeLabels: Partial<CodeBlockLabels>
    readonly isReplaying: boolean
    readonly isRestoring: boolean
}

/** What the column reports. */
export interface OverviewSideActions {
    readonly replay: (id: string) => void
    readonly restore: (vendor: OverviewMode["vendor"]) => void
}

/** Props for {@link OverviewSideBase}. */
export type OverviewSideBaseProps = {
    readonly props: OverviewSideView
    readonly on: OverviewSideActions
}

const retryingRow = ({ props, on }: OverviewSideBaseProps, item: OverviewRetrying): ListRowData => ({
    id: item.id,
    title: item.title,
    description: item.description,
    leading: { icon: vendorLogoSources[item.vendor] },
    action: { label: props.send, variant: "border", isPending: props.isReplaying, press: () => on.replay(item.id) },
    actionPlacement: "foot",
})

const modeRow = ({ props, on }: OverviewSideBaseProps, item: OverviewMode): ListRowData => ({
    id: item.vendor,
    title: item.name,
    description: item.description,
    leading: { icon: vendorLogoSources[item.vendor] },
    action: {
        label: props.turnOff,
        variant: "border",
        isPending: props.isRestoring,
        press: () => on.restore(item.vendor),
    },
    actionPlacement: "foot",
})

const OverviewSideFace = (view: OverviewSideBaseProps): ReactElement => {
    const { props } = view
    return (
        <Stack gap="region">
            {props.retrying.length === 0 ? null : (
                <Section
                    kind="list"
                    title={props.retryingTitle}
                    count={props.retrying.length}
                    items={props.retrying.map((item) => retryingRow(view, item))}
                    empty={null}
                />
            )}
            {props.modes.length === 0 ? null : (
                <Section
                    kind="list"
                    title={props.modesTitle}
                    count={props.modes.length}
                    items={props.modes.map((item) => modeRow(view, item))}
                    empty={null}
                />
            )}
            <Section
                title={props.connectTitle}
                action={
                    <Link variant="head" href={props.connectHref}>
                        {props.connectAction}
                    </Link>
                }
            >
                <Text role="caption" tone="muted">
                    {props.connectDescription}
                </Text>
            </Section>
            <Accordion
                label={props.origins}
                items={[
                    {
                        id: "origins",
                        title: props.origins,
                        summary: (
                            <Text tone="muted" isLoading={props.originsCount === ""}>
                                {props.originsCount}
                            </Text>
                        ),
                        content: <CodeBlock code={props.originsCode} language="json" labels={props.codeLabels} />,
                    },
                ]}
            />
        </Stack>
    )
}

/** What is sent again by itself and which vendor is in a test mode, the door to an AI and the table of replaced hosts. */
export const OverviewSideBase = (props: OverviewSideBaseProps): ReactElement => <OverviewSideFace {...props} />
