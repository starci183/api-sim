"use client"

import { useTranslations } from "next-intl"
import type { LogBlock, LogFold, SimulationLogEntry } from "@/modules/types"
import { headerText, isJson, laidOut, reasonOf, signatureHeaderOf } from "@/modules/simulation"

/** A block before its title is read from the catalog; an empty one is left out. */
type RawBlock = Omit<LogBlock, "title">

/** The raw text of an open line, in closed parts that say what they hold. */
export const useLogFolds = (): ((entry: SimulationLogEntry) => ReadonlyArray<LogFold>) => {
    const t = useTranslations("app.log")

    const foldOf = (id: string, title: string, summary: string, blocks: ReadonlyArray<RawBlock>): LogFold => ({
        id,
        title,
        summary,
        blocks: blocks
            .filter((block) => block.code !== "")
            .map((block) => ({ ...block, title: t(`blocks.${block.id}`) })),
    })
    const requestSummary = (entry: SimulationLogEntry): string => {
        if (entry.requestBody === "") return t("detail.summary.requestEmpty", { method: entry.method })
        const key = isJson(entry.requestBody) ? "detail.summary.requestJson" : "detail.summary.requestText"
        return t(key, { method: entry.method })
    }
    const responseSummary = (entry: SimulationLogEntry): string => {
        const reason = reasonOf(entry.responseBody)
        const status = entry.status === null ? t("result.none") : String(entry.status)
        return reason === "" ? status : `${status}, ${reason}`
    }
    return (entry) => {
        const signed = entry.signedText ?? ""
        const header = signatureHeaderOf(entry.requestHeaders)
        const signature =
            signed === ""
                ? []
                : [
                      foldOf("signature", t("detail.signature"), header === "" ? t("detail.signed") : header, [
                          { id: "signedText", code: signed, language: "text" },
                      ]),
                  ]
        return [
            foldOf("request", t("detail.request"), requestSummary(entry), [
                { id: "requestHeaders", code: headerText(entry.requestHeaders), language: "text" },
                { id: "requestBody", ...laidOut(entry.requestBody) },
            ]),
            ...signature,
            foldOf("response", t("detail.response"), responseSummary(entry), [
                { id: "responseHeaders", code: headerText(entry.responseHeaders), language: "text" },
                { id: "responseBody", ...laidOut(entry.responseBody) },
            ]),
        ]
    }
}
