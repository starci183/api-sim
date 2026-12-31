"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useEntryDoors, useRetrySession, useSession, useSignIn } from "@/hooks/auth"
import { signUpHref } from "@/modules/routes"
import type { EntryProblemView } from "@/modules/types"
import { SignInFormBase } from "./component"

/** Where the reader was going, and whether Google just sent them back without a session. */
type SignInFormProps = {
    readonly next: string | undefined
    readonly isGoogleFailed: boolean
}

const FORM_ID = "sign-in"

/** Sends the form again with what stands in its fields now. */
const sendAgain = (): void => {
    const form = document.getElementById(FORM_ID)
    if (form instanceof HTMLFormElement) form.requestSubmit()
}

/**
 * The sign-in card. It stands from the first paint, before the session is known, so nothing jumps; once the reader is signed in the
 * button keeps turning until the access gate has led them on.
 */
export const SignInForm = (props: SignInFormProps): ReactElement => {
    const t = useTranslations("app.signIn")
    const entry = useTranslations("app.entry")
    const lead = useTranslations("app.landing")("title")
    const session = useSession()
    const doors = useEntryDoors(props.next)
    const { failure, pending, signIn, reject } = useSignIn()
    const { pending: isRetrying, retry } = useRetrySession()
    const isUnreachable = session.unreachable === true
    const unavailable: EntryProblemView = { message: entry("unreachable"), retryLabel: entry("retry") }
    const problems = {
        refused: { message: t("refused") },
        invalid: { message: t("invalid") },
        tooMany: { message: entry("tooMany") },
        unavailable,
    }
    const problem = failure === undefined ? undefined : problems[failure]
    const googleFailed = t(doors.isByList ? "googleNotListed" : "googleFailed")
    const isPending = pending || isRetrying || session.status === "signed-in"
    return (
        <SignInFormBase
            props={{
                card: {
                    title: t("title"),
                    lead,
                    google:
                        doors.google === "off"
                            ? undefined
                            : {
                                  label: entry("google"),
                                  pendingLabel: entry("googlePending"),
                                  divider: entry("or"),
                                  isWaiting: doors.google === "asking",
                                  isPending: doors.isLeaving,
                              },
                    googleProblem: props.isGoogleFailed && problem === undefined ? googleFailed : undefined,
                    problem: problem ?? (isUnreachable ? unavailable : undefined),
                    door: doors.canSignUp
                        ? { question: t("question"), label: t("create"), href: signUpHref(props.next) }
                        : undefined,
                },
                formId: FORM_ID,
                emailLabel: entry("email"),
                emailPlaceholder: entry("emailPlaceholder"),
                passwordLabel: entry("password"),
                passwordHint: entry("footnote"),
                revealLabel: entry("reveal"),
                hideLabel: entry("hide"),
                submitLabel: t("submit"),
                isPending,
            }}
            on={{
                submit: (input) => {
                    const email = input.get("email")
                    const password = input.get("password")
                    if (typeof email === "string" && typeof password === "string") signIn(email, password)
                    else reject()
                },
                retry: problem === undefined ? retry : sendAgain,
                startGoogle: doors.startGoogle,
            }}
        />
    )
}
