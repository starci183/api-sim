import { EmptyNotice, Section } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { SlotView } from "@/components/composites/SlotView"
import type { DataSlot, RegisteredHook, SlotLabels } from "@/modules/types"
import { NARROW_CLASS_NAME } from "./classNames"

/** The words around the registrations. */
export interface VendorHooksWords {
    readonly title: string
    readonly none: string
    readonly noneHint: string
    readonly active: string
    readonly stopped: string
}

/** What the block draws. */
export interface VendorHooksView {
    readonly words: VendorHooksWords
    readonly hooks: DataSlot<ReadonlyArray<RegisteredHook>>
    readonly labels: SlotLabels
}

/** What the block reports. */
export interface VendorHooksActions {
    readonly retry: () => void
}

/** Props for {@link VendorHooksBase}. */
export type VendorHooksBaseProps = {
    readonly props: VendorHooksView
    readonly on: VendorHooksActions
}

const PLACEHOLDER: ReadonlyArray<RegisteredHook> = [
    { id: "bone", type: "x".repeat(14), url: "x".repeat(32), isActive: true },
]

type ListProps = { readonly hooks: ReadonlyArray<RegisteredHook>; readonly words: VendorHooksWords }

const List = ({ hooks, words }: ListProps): ReactElement => {
    if (hooks.length === 0) {
        return (
            <Section title={words.title}>
                <EmptyNotice frame="card" message={words.none} description={words.noneHint} />
            </Section>
        )
    }
    return (
        <Section
            kind="list"
            title={words.title}
            empty={null}
            items={hooks.map((hook) => ({
                id: hook.id,
                title: hook.type,
                description: hook.url,
                badges: [
                    {
                        label: hook.isActive ? words.active : words.stopped,
                        tone: hook.isActive ? "success" : "warning",
                    },
                ] as const,
            }))}
        />
    )
}

const VendorHooksView = ({ props, on }: VendorHooksBaseProps): ReactElement => (
    <div className={NARROW_CLASS_NAME}>
        <SlotView
            slot={props.hooks}
            placeholder={PLACEHOLDER}
            labels={props.labels}
            onRetry={on.retry}
            render={(hooks) => <List hooks={hooks} words={props.words} />}
        />
    </div>
)

/** The addresses the app registered, and whether the vendor still sends to each. */
export const VendorHooksBase = (props: VendorHooksBaseProps): ReactElement => <VendorHooksView {...props} />
