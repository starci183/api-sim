import { EmptyNotice, PaneSection, SurfaceCard, type IconSource } from "@starci/grammar/common"
import { createElement, Fragment, type ReactElement, type ReactNode } from "react"
import type { DataSlot, SlotLabels } from "@/modules/types"

/** A read that carries its whole page, and why it failed there. */
interface FailedPage {
    /** Why it failed, under the message. */
    readonly description?: string
    readonly reason: "failed" | "offline"
}

/** A region whose failure stands on a card of its own, with what still holds under the message. */
interface FailedCard {
    readonly description: string
}

/** A read that carries its whole page, and what stands there before there is anything. */
interface EmptyPage {
    readonly icon: IconSource
    readonly description: string
    readonly actionLabel: string
    readonly actionHref: string
}

/** Input of {@link SlotView}. */
type SlotViewProps<T> = {
    readonly slot: DataSlot<T>
    /** Data of the same shape: while loading, the ready tree draws from it with `isLoading`. */
    readonly placeholder: T
    readonly labels: SlotLabels
    /** Re-runs exactly this read. */
    readonly onRetry?: () => void
    /** Set when the read carries the whole page: its failure then takes the page's place. */
    readonly failedPage?: FailedPage
    /** Set when the region's failure stands on a card with a second line. */
    readonly failedCard?: FailedCard
    /** Set when the empty read takes the page's place, with the way to fill it; the message is `labels.empty`. */
    readonly emptyPage?: EmptyPage
    readonly render: (items: T, isLoading: boolean) => ReactNode
}

const isEmptyList = (items: unknown): boolean => Array.isArray(items) && items.length === 0

/** Where a failure stands: in its region, or in the page's place with why it failed. */
const failurePlace = (page: FailedPage | undefined) =>
    page === undefined
        ? { scope: "region" as const }
        : {
              scope: "page" as const,
              reason: page.reason,
              ...(page.description === undefined ? {} : { description: page.description }),
          }

/** The notice of a read that carries its whole page. */
interface MiddleOfPaneProps {
    readonly children: ReactNode
}

/** What a read that carries its whole page says in its place: the middle of the pane, both ways. */
const MiddleOfPane = (props: MiddleOfPaneProps): ReactElement => (
    <PaneSection align="center" grow>
        {props.children}
    </PaneSection>
)

const emptyNotice = (message: string, page: EmptyPage | undefined): ReactElement =>
    page === undefined ? (
        <EmptyNotice message={message} />
    ) : (
        <MiddleOfPane>
            <EmptyNotice
                scope="page"
                media={{ icon: page.icon }}
                message={message}
                description={page.description}
                actionLabel={page.actionLabel}
                actionHref={page.actionHref}
                actionVariant="border"
            />
        </MiddleOfPane>
    )

/** The one recipe for a region's data status; no block writes its own loading, refused, failed or empty branch. */
export const SlotView = <T,>(props: SlotViewProps<T>): ReactElement => {
    const { slot, labels } = props
    if (slot.isLoading === true) return createElement(Fragment, null, props.render(props.placeholder, true))
    if (slot.isForbidden === true) return <EmptyNotice message={labels.forbidden} />
    if (slot.isError === true) {
        const notice = (
            <EmptyNotice
                isError
                {...failurePlace(props.failedPage)}
                {...(props.failedCard === undefined ? {} : { description: props.failedCard.description })}
                message={labels.error}
                actionLabel={labels.retry}
                {...(props.onRetry === undefined ? {} : { onAction: props.onRetry })}
            />
        )
        if (props.emptyPage !== undefined) return <MiddleOfPane>{notice}</MiddleOfPane>
        return props.failedCard === undefined ? notice : <SurfaceCard ariaLabel={labels.error}>{notice}</SurfaceCard>
    }
    if (slot.isEmpty === true || isEmptyList(slot.items)) return emptyNotice(labels.empty, props.emptyPage)
    return createElement(Fragment, null, props.render(slot.items, false))
}
