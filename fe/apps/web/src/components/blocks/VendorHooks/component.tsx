import { Section, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { SlotView } from "@/components/composites/SlotView"
import type { DataSlot, RegisteredHook, SlotLabels } from "@/modules/types"

/** The words around the registrations. */
export interface VendorHooksWords {
    readonly title: string
    readonly none: string
    readonly noneHint: string
    readonly active: string
    readonly stopped: string
}

/** The registrations. */
interface HookList {
    readonly list: ReadonlyArray<RegisteredHook>
}

/** What the block draws. */
export interface VendorHooksView {
    readonly words: VendorHooksWords
    readonly hooks: DataSlot<HookList>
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

const PLACEHOLDER: HookList = {
    list: [{ id: "bone", type: "x".repeat(14), url: "x".repeat(32), isActive: true }],
}

type ListProps = { readonly hooks: ReadonlyArray<RegisteredHook>; readonly words: VendorHooksWords }

const List = ({ hooks, words }: ListProps): ReactElement => {
    if (hooks.length === 0) {
        return (
            <Section title={words.title} caption={words.noneHint}>
                <Text tone="muted">{words.none}</Text>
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
    <SlotView
        slot={props.hooks}
        placeholder={PLACEHOLDER}
        labels={props.labels}
        onRetry={on.retry}
        render={({ list }) => <List hooks={list} words={props.words} />}
    />
)

/** The addresses the app registered, and whether the vendor still sends to each. */
export const VendorHooksBase = (props: VendorHooksBaseProps): ReactElement => <VendorHooksView {...props} />
