"use client"

import { useTranslations } from "next-intl"
import type { ReactElement } from "react"
import { useEntryDoors, useSession, useSignUp, type SignUpFailure } from "@/hooks/auth"
import { signInHref } from "@/modules/routes"
import type { EntryProblemView } from "@/modules/types"
import { SignUpFormBase } from "./component"

/** Where the reader was going. */
type SignUpFormProps = { readonly next: string | undefined }

const FORM_ID = "sign-up"

/** Sends the form again with what stands in its fields now. */
const sendAgain = (): void => {
    const form = document.getElementById(FORM_ID)
    if (form instanceof HTMLFormElement) form.requestSubmit()
}

/** The text of one field, or undefined when it is missing. */
const textOf = (input: FormData, name: string): string | undefined => {
    const value = input.get(name)
    return typeof value === "string" ? value : undefined
}

/** The sign-up form: a new account is signed in at once, and the access gate leads the reader on. */
export const SignUpForm = (props: SignUpFormProps): ReactElement => {
    const t = useTranslations("app.signUp")
    const entry = useTranslations("app.entry")
    const session = useSession()
    const doors = useEntryDoors(props.next)
    const { failure, pending, signUp, reject, amend } = useSignUp()
    const toSignIn = { label: t("signIn"), href: signInHref(props.next) }
    // A refusal of one field stands at that field; every other one stands above the form.
    const problems: Readonly<Partial<Record<SignUpFailure, EntryProblemView>>> = {
        notAllowed: { message: t("notAllowed") },
        invalid: { message: t("invalid") },
        tooMany: { message: entry("tooMany") },
        unavailable: { message: entry("unreachable"), retryLabel: entry("retry") },
    }
    return (
        <SignUpFormBase
            props={{
                task: {
                    title: t(doors.canSignUp ? "title" : "closedTitle"),
                    ...(doors.canSignUp ? {} : { description: t("closed") }),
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
                    googleProblem: undefined,
                    problem: failure === undefined || !doors.canSignUp ? undefined : problems[failure],
                    door: doors.canSignUp ? { question: t("question"), ...toSignIn } : undefined,
                },
                closed: doors.canSignUp ? undefined : toSignIn,
                formId: FORM_ID,
                nameLabel: t("name"),
                emailLabel: entry("email"),
                emailPlaceholder: entry("emailPlaceholder"),
                passwordLabel: entry("password"),
                passwordHint: t("passwordHint"),
                revealLabel: entry("reveal"),
                hideLabel: entry("hide"),
                submitLabel: t("submit"),
                isPending: pending || session.status === "signed-in",
                emailError: failure === "taken" ? t("taken") : undefined,
                passwordError: failure === "password" ? t("password") : undefined,
            }}
            on={{
                submit: (input) => {
                    const email = textOf(input, "email")
                    const password = textOf(input, "password")
                    const name = textOf(input, "name")?.trim()
                    if (email === undefined || password === undefined) reject()
                    else signUp({ email, password, name: name === "" ? undefined : name })
                },
                amendEmail: () => amend("taken"),
                amendPassword: () => amend("password"),
                retry: sendAgain,
                startGoogle: doors.startGoogle,
            }}
        />
    )
}
