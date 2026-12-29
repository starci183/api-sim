import { moneyOf } from "@/components/leaves/KiotVietGlyph"
import type {
    KiotVietMenuHead,
    DeskSkinProps,
    KiotVietDocumentData,
    KiotVietStateData,
    KiotVietWords,
} from "@/modules/types"

/** What one list needs: the screen's own props, the store, the app's words and what an unplayed place does. */
export type KiotVietListingProps = {
    readonly view: DeskSkinProps
    readonly data: KiotVietStateData
    readonly words: KiotVietWords
    readonly onUnplayed: () => void
}

/** The head of a list reached from the menu: the way back to it, and the two tools the app shows. */
export const menuHead = (props: KiotVietListingProps): KiotVietMenuHead => ({
    leave: {
        label: props.words.back ?? "",
        icon: "back" as const,
        go: () => props.view.on.go("menu"),
    },
    actions: [
        { label: "", icon: "search" as const },
        { label: "", icon: "sort" as const },
    ],
})

/** The sum of the documents that stand. */
export const standingSum = (documents: ReadonlyArray<KiotVietDocumentData>): string =>
    moneyOf(documents.filter((each) => each.tag !== "cancelled").reduce((sum, each) => sum + each.total, 0))
