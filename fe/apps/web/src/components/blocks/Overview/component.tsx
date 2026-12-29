import {
    CodeBlock,
    CopyField,
    DescriptionList,
    Section,
    Stack,
    Text,
    type CodeBlockLabels,
    type ListRowData,
} from "@starci/grammar/common"
import type { ReactElement } from "react"
import { SlotView } from "@/components/composites/SlotView"
import type { DataSlot, SlotLabels } from "@/modules/types"

/** One vendor as the overview shows it. */
export interface OverviewVendor {
    readonly id: string
    readonly title: string
    readonly origin: string
    /** The mode and the webhook in one line. */
    readonly summary: string
    readonly href: string
    readonly openLabel: string
}

/** One step of connecting an app. */
export interface OverviewStep {
    readonly id: string
    readonly term: string
    readonly description: string
}

/** The words of one vendor's row. */
interface RowWords {
    readonly address: string
    readonly copy: string
    readonly copied: string
    readonly copyError: string
}

/** The words of the overview. */
export interface OverviewWords extends RowWords {
    readonly stepsTitle: string
    readonly vendorsTitle: string
    readonly originsTitle: string
    readonly originsHint: string
}

/** What the overview draws. */
export interface OverviewView {
    readonly words: OverviewWords
    readonly steps: ReadonlyArray<OverviewStep>
    readonly vendors: DataSlot<ReadonlyArray<OverviewVendor>>
    readonly labels: SlotLabels
    /** The origins map as text to copy. */
    readonly origins: string
    readonly codeLabels: Partial<CodeBlockLabels>
}

/** What the overview reports. */
export interface OverviewActions {
    readonly retry: () => void
}

/** Props for {@link OverviewBase}. */
export type OverviewBaseProps = {
    readonly props: OverviewView
    readonly on: OverviewActions
}

const rowOf = (words: RowWords, vendor: OverviewVendor): ListRowData => ({
    id: vendor.id,
    title: vendor.title,
    description: vendor.summary,
    action: { label: vendor.openLabel, href: vendor.href, variant: "border" },
    detail: (
        <CopyField
            label={words.address}
            value={vendor.origin}
            copyLabel={words.copy}
            copiedLabel={words.copied}
            copyErrorLabel={words.copyError}
        />
    ),
})

const OverviewView = ({ props: view, on }: OverviewBaseProps): ReactElement => (
    <Stack gap="region">
        <Section title={view.words.stepsTitle}>
            <DescriptionList items={[...view.steps]} />
        </Section>
        <SlotView
            slot={view.vendors}
            placeholder={[]}
            labels={view.labels}
            onRetry={on.retry}
            render={(vendors) => (
                <Section
                    kind="list"
                    title={view.words.vendorsTitle}
                    items={vendors.map((vendor) => rowOf(view.words, vendor))}
                    empty={view.labels.empty}
                />
            )}
        />
        {view.origins === "" ? null : (
            <Section title={view.words.originsTitle}>
                <Stack gap="inline">
                    <Text tone="muted">{view.words.originsHint}</Text>
                    <CodeBlock code={view.origins} language="json" labels={view.codeLabels} />
                </Stack>
            </Section>
        )}
    </Stack>
)

/** How to connect, where each vendor answers, and the table that redirects the real hosts. */
export const OverviewBase = (props: OverviewBaseProps): ReactElement => <OverviewView {...props} />
