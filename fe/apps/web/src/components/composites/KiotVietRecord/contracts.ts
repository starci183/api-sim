import type { KiotVietRecordHead, DeskJob, DeskSkinProps, KiotVietStateData, KiotVietWords } from "@/modules/types"

/** What one record is drawn with: the screen's own props, the store, the app's words and what an unplayed place does. */
export type KiotVietRecordingProps = {
    readonly view: DeskSkinProps
    readonly data: KiotVietStateData
    readonly words: KiotVietWords
    readonly onUnplayed: () => void
}

/** The head of a record with a menu: the way back and the button that opens what can be done. */
export const recordHead = (props: KiotVietRecordingProps, open: () => void): KiotVietRecordHead => ({
    leave: { label: props.words.back ?? "", icon: "back", go: props.view.on.back },
    actions: [{ label: props.words.more ?? "", icon: "more", onPress: open }],
})

/** The job of the open record that has this id, when it is allowed now. */
export const jobOf = (view: DeskSkinProps, id: string): DeskJob | undefined =>
    view.props.row?.jobs.find((each) => each.id === id)

/** Runs or asks for a job of the open record. */
export const pressJob = (view: DeskSkinProps, job: DeskJob | undefined): void => {
    if (job !== undefined && view.props.row !== null) view.on.press(view.props.row.id, job)
}
