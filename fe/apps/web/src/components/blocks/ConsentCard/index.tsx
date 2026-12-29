"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { appNameOf, useConsent, useIsPhone, useProfileEditor, type Consent } from "@/hooks/sim"
import { CONSENT_VENDORS, PROFILE_COLORS, PROFILE_TONES, scopeKey, scopeName } from "@/modules/config"
import { mapSlot } from "@/hooks/slot"
import { APP_ROUTES } from "@/modules/routes"
import type { ConsentVendorId, SimulationProfile } from "@/modules/types"
import { ConsentCardBase, type ConsentCardShape, type ConsentCardView, type ConsentFace } from "./component"
import { wordsOf } from "./words"

/** Which vendor's page it is, and the request the address names. */
type ConsentCardProps = {
    readonly vendor: ConsentVendorId
    readonly requestId: string
}

const faceOfPerson = (profile: SimulationProfile): ConsentFace => {
    const tone = PROFILE_TONES[PROFILE_COLORS.find((each) => each === profile.color) ?? PROFILE_COLORS[0]]
    return { id: profile.id, name: profile.name, detail: profile.email, soft: tone.soft, ink: tone.ink }
}

/** Nobody yet: the list of people while the profiles are read. */
const NOBODY: ReadonlyArray<ConsentFace> = []

type ConsentTranslator = ReturnType<typeof useTranslations<"app.consent">>

/** The arrangement of the card: nothing to answer, choosing who answers, or the request (drawn while it is read too). */
const shapeOf = (consent: Consent): ConsentCardShape => {
    if (consent.stage === "failed" || consent.stage === "unusable") return "unusable"
    return consent.stage === "open" && consent.isByPerson && consent.person.isPicking ? "picking" : "request"
}

/** The facts while the request is read: the lines take their sentence from the catalogue. */
const NOTHING_READ = { person: undefined, account: undefined, people: NOBODY, isOffline: false }

/** The ticks while the request is read: the rows are drawn as geometry. */
const WAITING_ROWS = ["1", "2", "3"]

/** What the request says about the app, and the person or account that answers. */
const factsOf = (
    t: ConsentTranslator,
    vendor: ConsentVendorId,
    consent: Consent,
): Pick<ConsentCardView, "appName" | "clientLine" | "replyLine" | "person" | "account" | "people" | "isOffline"> => {
    const { request, person, account, isByPerson } = consent
    if (request === undefined && consent.stage === "waiting") {
        const waiting = t("waiting")
        return { ...NOTHING_READ, appName: waiting, clientLine: waiting, replyLine: waiting }
    }
    const faces = mapSlot(person.people, (read) => read.map((each) => faceOfPerson(each)))
    return {
        appName: request === undefined ? "" : appNameOf(request.redirectUri),
        clientLine:
            request === undefined
                ? ""
                : t("clientLine", { parameter: CONSENT_VENDORS[vendor].clientParameter, id: request.clientId }),
        replyLine: request === undefined ? "" : t("replyTo", { url: request.redirectUri }),
        person: isByPerson && person.person !== undefined ? faceOfPerson(person.person) : undefined,
        account:
            isByPerson || account === undefined
                ? undefined
                : {
                      id: account.id,
                      name: account.name,
                      detail: t("accountId", { id: account.id }),
                      soft: PROFILE_TONES.blue.soft,
                      ink: PROFILE_TONES.blue.ink,
                  },
        people: "items" in faces ? faces.items : NOBODY,
        isOffline: request?.isOffline === true,
    }
}

/** The Pages and permissions to tick, each with the sentence that says what it lets the app do. */
const ticksOf = (
    t: ConsentTranslator,
    vendor: ConsentVendorId,
    consent: Consent,
): Pick<ConsentCardView, "pages" | "pageIds" | "scopes" | "grantedScopes"> => ({
    pages:
        vendor === "meta"
            ? consent.pages.map((page) => ({
                  value: page.id,
                  label: page.name,
                  detail: page.instagram === "" ? t("pageOnly") : t("pageWithInstagram", { handle: page.instagram }),
              }))
            : [],
    pageIds: consent.grants.pageIds,
    scopes:
        consent.stage === "waiting"
            ? WAITING_ROWS.map((value) => ({ value, label: t("waiting"), detail: t("waiting") }))
            : consent.grants.scopes.map((scope) => {
                  const key = scopeKey(scope)
                  return key === undefined
                      ? { value: scope, label: scopeName(scope), detail: "" }
                      : { value: scope, label: t(`scopes.${key}`), detail: scopeName(scope) }
              }),
    grantedScopes: consent.grants.grantedScopes,
})

/** The permission page of one vendor. No password, one-time code or card number is asked for. */
export const ConsentCard = (props: ConsentCardProps): ReactElement => {
    const t = useTranslations("app.consent")
    const isPhone = useIsPhone()
    const people = useTranslations("app.profiles")
    const brand = useTranslations("app.landing")("brand")
    const consent = useConsent(props.vendor, props.requestId)
    const editor = useProfileEditor(consent.person.pick)
    const { person, grants } = consent
    const isLoading = consent.stage === "waiting"
    const hasTicks = !consent.isByPerson || (grants.grantedScopes.length > 0 && person.person !== undefined)
    return (
        <ConsentCardBase
            shape={shapeOf(consent)}
            props={{
                vendor: props.vendor,
                words: wordsOf(t, people, brand, props.vendor),
                isLoading,
                cause: consent.stage === "failed" ? "server" : "request",
                ...factsOf(t, props.vendor, consent),
                ...ticksOf(t, props.vendor, consent),
                canAllow: !isLoading && hasTicks,
                sending: consent.sending,
                isSendFailed: consent.isSendFailed,
                logHref: `${APP_ROUTES.logs}?vendor=${props.vendor}`,
                form: editor.form,
                colorOptions: PROFILE_COLORS.map((color) => ({
                    id: color,
                    label: people(`colors.${color}`),
                    color: PROFILE_TONES[color].swatch,
                })),
                isPending: editor.isPending,
                isPhone,
                problem: editor.problem === null ? "" : people("saveFailed"),
            }}
            on={{
                allow: () => consent.answer(true),
                deny: () => consent.answer(false),
                retry: consent.retry,
                changePerson: person.startPicking,
                pick: person.pick,
                create: editor.openCreate,
                grantPages: grants.grantPages,
                grantScopes: grants.grantScopes,
                change: editor.change,
                save: () => void editor.save(),
                close: editor.close,
            }}
        />
    )
}
