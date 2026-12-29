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
        { label: props.words.notHere ?? "", icon: "search" as const, isOff: true, onPress: props.onUnplayed },
        { label: props.words.notHere ?? "", icon: "sort" as const, isOff: true, onPress: props.onUnplayed },
    ],
})

/** The documents that stand: a cancelled one is listed, but neither counted nor summed, as in the overview. */
export const standing = (documents: ReadonlyArray<KiotVietDocumentData>): ReadonlyArray<KiotVietDocumentData> =>
    documents.filter((each) => each.tag !== "cancelled")

/** The sum of the documents that stand. */
export const standingSum = (documents: ReadonlyArray<KiotVietDocumentData>): string =>
    moneyOf(standing(documents).reduce((sum, each) => sum + each.total, 0))
