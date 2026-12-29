import { Accordion, CodeBlock, Section, Stack, Text, type CodeBlockLabels } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** What stands beside the vendors. */
export interface OverviewSideView {
    readonly connect: string
    readonly connectTitle: string
    readonly connectDescription: string
    readonly connectHref: string
    readonly origins: string
    /** How many hosts the table holds; an empty string until it is read. */
    readonly originsCount: string
    /** The table as text to copy. */
    readonly originsCode: string
    readonly codeLabels: Partial<CodeBlockLabels>
}

/** Props for {@link OverviewSideBase}. */
export type OverviewSideBaseProps = { readonly props: OverviewSideView }

const OverviewSideFace = ({ props }: OverviewSideBaseProps): ReactElement => (
    <Stack gap="section">
        <Section
            kind="list"
            layout="settings"
            ariaLabel={props.connect}
            items={[
                {
                    id: "connect",
                    title: props.connectTitle,
                    description: props.connectDescription,
                    href: props.connectHref,
                },
            ]}
            empty={null}
        />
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

/** The door to connecting an AI, and the table of replaced hosts closed with how many it holds. */
export const OverviewSideBase = (props: OverviewSideBaseProps): ReactElement => <OverviewSideFace {...props} />
