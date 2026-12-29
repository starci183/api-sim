import type { DeskSkinActions } from "@/modules/types"

/** Sends what a person of the hotel typed under a thread, and empties the field once it is taken. */
export const write = async (
    form: HTMLFormElement,
    bookingId: string,
    submit: DeskSkinActions["submit"],
): Promise<void> => {
    const value = new FormData(form).get("text")
    const text = typeof value === "string" ? value.trim() : ""
    if (text === "") return
    if (await submit({ action: "messages", body: { bookingId, text, sender: "property" } })) form.reset()
}
