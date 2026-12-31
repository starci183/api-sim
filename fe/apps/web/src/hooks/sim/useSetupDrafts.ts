"use client"

import { useState } from "react"
import { NO_ANSWER, type VendorId } from "@/modules/config"
import { NO_SETUP_VALUES, targetOfRow, typedFault, type SetupTarget, type SetupWords } from "@/modules/setup"
import type {
    SetupDraft,
    SetupDrafts,
    Shop,
    SimulationProblem,
    SimulationVendorView,
    VendorAccountField,
} from "@/modules/types"
import { useSetupWrite } from "./useSetupWrite"
import { useShops } from "./useShops"

/** The values being typed on a tab. */
export interface SetupDraftsRead {
    readonly drafts: SetupDrafts
    readonly isPending: boolean
    readonly edit: (id: string, value: string) => void
    readonly undo: (id: string) => void
    /** Saves what stands typed; said at the field when it is refused. */
    readonly save: (id: string) => void
    /** Takes a secret away. */
    readonly remove: (id: string) => void
}

/** What a field says of a write that failed: the server's own sentence where it gave one. */
const failureOf = (words: SetupWords, { code, message }: SimulationProblem): string => {
    if (code === NO_ANSWER) return words.t("errors.saveUnsure")
    // a status alone, or a refused session, is no sentence for a reader
    if (code.startsWith("http_") || code === "refused" || message === "") return words.t("errors.saveFailed")
    return message
}

/** Every value of a tab changed where it stands: each field keeps its own draft until it is saved or undone. */
export const useSetupDrafts = (
    vendor: VendorId,
    shop: Shop | undefined,
    view: SimulationVendorView | undefined,
    words: SetupWords,
): SetupDraftsRead => {
    const [drafts, setDrafts] = useState<SetupDrafts>({})
    const write = useSetupWrite(vendor, shop)
    const { shops } = useShops()
    const put = (id: string, draft: SetupDraft | undefined): void => setDrafts((all) => ({ ...all, [id]: draft }))

    /** An identity another shop holds is said before the write where the tab knows that shop, else from the refusal. */
    const saveField = async (id: string, field: VendorAccountField, value: string): Promise<boolean> => {
        const taken = words.t("errors.identityTaken")
        const refuse = (message: string): void => put(id, { value, error: message })
        const others = shops.filter((each) => each.id !== shop?.id)
        if (field.isIdentity && others.some((each) => each.places[vendor]?.fields[field.key] === value)) {
            refuse(taken)
            return false
        }
        return write.declared({ fields: { [field.key]: value } }, (problem) =>
            refuse(problem.message.includes("Another shop already has") ? taken : failureOf(words, problem)),
        )
    }
    const send = (id: string, target: SetupTarget, value: string): Promise<boolean> =>
        target.kind === "field"
            ? saveField(id, target.field, value.trim())
            : write.save(target, { ...NO_SETUP_VALUES, value }, (problem) =>
                  put(id, { value, error: failureOf(words, problem) }),
              )
    const save = async (id: string): Promise<void> => {
        const opened = targetOfRow(id, shop, view)
        if (opened === null) return
        const draft = drafts[id]
        // pressed over an empty field: say what belongs there
        if (draft === undefined) return put(id, { value: opened.values.value, error: words.t("errors.url") })
        const error = typedFault(words, opened.target, draft.value)
        if (error !== "") return put(id, { value: draft.value, error })
        if (await send(id, opened.target, draft.value)) put(id, undefined)
    }
    const remove = async (id: string): Promise<void> => {
        const opened = targetOfRow(id, shop, view)
        if (opened?.target.kind !== "field") return
        if (await write.declared({ fields: { [opened.target.field.key]: "" } })) put(id, undefined)
    }
    return {
        drafts,
        isPending: write.isPending,
        edit: (id, value) => {
            // typed back to what stands: nothing is left to save
            const isSame = targetOfRow(id, shop, view)?.values.value === value
            put(id, isSame ? undefined : { value, error: "" })
        },
        undo: (id) => put(id, undefined),
        save: (id) => void save(id),
        remove: (id) => void remove(id),
    }
}
