import type { useTranslations } from "next-intl"
import type { ConsentButtonsWords } from "@/components/composites/ConsentButtons"
import type { ConsentNoticeWords } from "@/components/composites/ConsentNotice"
import type { ConsentTicksWords } from "@/components/composites/ConsentTicks"
import type { ProfileDialogWords } from "@/components/composites/ProfileDialog"
import { CONSENT_VENDORS, VENDOR_NAMES } from "@/modules/config"
import type { ConsentVendorId } from "@/modules/types"

/** The words of the card. */
export interface ConsentCardWords
    extends ProfileDialogWords, ConsentTicksWords, ConsentButtonsWords, ConsentNoticeWords {
    readonly brand: string
    readonly eyebrow: string
    readonly question: string
    readonly questionPick: string
    readonly playing: string
    readonly change: string
    readonly people: string
    readonly create: string
    readonly accountTitle: string
    readonly note: string
    readonly failedTitle: string
    readonly unusableTitle: string
}

type ConsentTranslator = ReturnType<typeof useTranslations<"app.consent">>
type ProfilesTranslator = ReturnType<typeof useTranslations<"app.profiles">>

/** The card's words for one vendor. */
export const wordsOf = (
    t: ConsentTranslator,
    people: ProfilesTranslator,
    brand: string,
    vendor: ConsentVendorId,
): ConsentCardWords => {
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
