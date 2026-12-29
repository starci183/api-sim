import { EmptyNotice } from "@starci/grammar/common"
import { createElement, Fragment, type ReactElement, type ReactNode } from "react"
import type { DataSlot, SlotLabels } from "@/modules/types"

/** Input of {@link SlotView}. */
type SlotViewProps<T> = {
    readonly slot: DataSlot<T>
    /** Data of the same shape: while loading, the ready tree draws from it with `isLoading`. */
    readonly placeholder: T
    readonly labels: SlotLabels
    /** Re-runs exactly this read. */
    readonly onRetry?: () => void
    readonly render: (items: T, isLoading: boolean) => ReactNode
}

const isEmptyList = (items: unknown): boolean => Array.isArray(items) && items.length === 0

/** The one recipe for a region's data status; no block writes its own loading, refused, failed or empty branch. */
export const SlotView = <T,>(props: SlotViewProps<T>): ReactElement => {
    const { slot, labels } = props
    if (slot.isLoading === true) return createElement(Fragment, null, props.render(props.placeholder, true))
    if (slot.isForbidden === true) return <EmptyNotice message={labels.forbidden} />
    if (slot.isError === true) {
        return (
            <EmptyNotice
                isError
                message={labels.error}
                actionLabel={labels.retry}
                {...(props.onRetry === undefined ? {} : { onAction: props.onRetry })}
            />
        )
    }
    if (slot.isEmpty === true || isEmptyList(slot.items)) return <EmptyNotice message={labels.empty} />
    return createElement(Fragment, null, props.render(slot.items, false))
}
