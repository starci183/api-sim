"use client"

import { useTranslations } from "next-intl"
import type { LogBlock, LogPart, SimulationLogEntry } from "@/modules/types"
import { headerText, laidOut } from "@/modules/simulation"

/** A block before its title is read from the catalog; an empty one is left out. */
type RawBlock = Omit<LogBlock, "title">

/** The raw text of an open line by side: what was sent, the text that was signed, what was answered. An empty side is left out. */
export const useLogParts = (): ((entry: SimulationLogEntry) => ReadonlyArray<LogPart>) => {
    const t = useTranslations("app.log")

    const partOf = (id: "request" | "signature" | "response", blocks: ReadonlyArray<RawBlock>): LogPart => ({
        id,
        title: t(`detail.${id}`),
        blocks: blocks
            .filter((block) => block.code !== "")
            .map((block) => ({ ...block, title: t(`blocks.${block.id}`) })),
    })
    return (entry) =>
        [
            partOf("request", [
                { id: "requestBody", ...laidOut(entry.requestBody) },
                { id: "requestHeaders", code: headerText(entry.requestHeaders), language: "text" },
            ]),
            partOf("signature", [{ id: "signedText", code: entry.signedText ?? "", language: "text" }]),
            partOf("response", [
                { id: "responseBody", ...laidOut(entry.responseBody) },
                { id: "responseHeaders", code: headerText(entry.responseHeaders), language: "text" },
            ]),
        ].filter(({ blocks }) => blocks.length > 0)
}
