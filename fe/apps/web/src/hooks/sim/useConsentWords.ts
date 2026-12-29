"use client"

import { useTranslations } from "next-intl"
import { CONSENT_VENDORS, VENDOR_NAMES } from "@/modules/config"
import type { ConsentVendorId } from "@/modules/types"

type ConsentWord =
    | "brand"
    | "eyebrow"
    | "question"
    | "questionPick"
    | "playing"
    | "change"
    | "people"
    | "create"
    | "pagesTitle"
    | "accountTitle"
    | "grantsTitle"
    | "offline"
    | "offlineParameter"
    | "zaloGrant"
    | "zaloNoScope"
    | "noneTicked"
    | "allow"
    | "deny"
    | "sending"
    | "sendFailed"
    | "note"
    | "failedTitle"
    | "failedBody"
    | "retry"
    | "unusableTitle"
    | "unusableBody"
    | "fixTitle"
    | "openLog"
    | "createTitle"
    | "editTitle"
    | "createSave"
    | "editSave"
    | "discard"
    | "close"
    | "name"
    | "email"
    | "phone"
    | "color"

/** The words of a permission page: one text for each part, and the steps that mend a request nobody can answer. */
export type ConsentWords = Readonly<Record<ConsentWord, string>> & { readonly fixes: ReadonlyArray<string> }

/** The words of one vendor's permission page, those of the dialog that makes a person among them. */
export const useConsentWords = (vendor: ConsentVendorId): ConsentWords => {
    const t = useTranslations("app.consent")
    const people = useTranslations("app.profiles")
    const brand = useTranslations("app.landing")("brand")
    const name = VENDOR_NAMES[vendor]
    const facts = CONSENT_VENDORS[vendor]
    return {
        brand,
        eyebrow: t("eyebrow", { vendor: name }),
        question: t(vendor === "zalo" ? "questionAccount" : "question"),
        questionPick: t("questionPick"),
        playing: t("playing"),
        change: t("change"),
        people: t("people"),
        create: t("create"),
        pagesTitle: t("pagesTitle"),
        accountTitle: t("accountTitle"),
        grantsTitle: t("grantsTitle"),
        offline: t("offline"),
        offlineParameter: t("offlineParameter"),
        zaloGrant: t("zaloGrant"),
        zaloNoScope: t("zaloNoScope"),
        noneTicked: t("noneTicked"),
        allow: t("allow"),
        deny: t("deny"),
        sending: t("sending"),
        sendFailed: t("sendFailed"),
        note: t("note"),
        failedTitle: t("failedTitle"),
        failedBody: t("failedBody"),
        retry: t("retry"),
        unusableTitle: t("unusableTitle"),
        unusableBody: t("unusableBody"),
        fixTitle: t("fixTitle"),
        fixes: [
            t("fixAgain", { vendor: name }),
            t("fixPath", { vendor: name, path: facts.authorizePath }),
            t("fixCheck", { refusal: t(`refusals.${vendor}`), parameters: facts.checked.join(", ") }),
        ],
        openLog: t("openLog", { vendor: name }),
        createTitle: people("createTitle"),
        editTitle: people("editTitle"),
        createSave: people("createSave"),
        editSave: people("editSave"),
        discard: people("discard"),
        close: people("close"),
        name: people("name"),
        email: people("email"),
        phone: people("phone"),
        color: people("color"),
    }
}
