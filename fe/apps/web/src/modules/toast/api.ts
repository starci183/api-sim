import { toastQueue } from "@starci/grammar/common"
import type { GraphQLFailure, GraphQLResponse } from "@/modules/api"

/** The app's general words, for an action that has none of its own; the use*WithToast hooks resolve them from the catalog. */
export interface ToastMessages {
    readonly unauthorizedTitle: string
    readonly unauthorizedDescription: string
    readonly defaultSuccess: string
    readonly defaultError: string
    readonly defaultHint: string
}

/** The line and the next step of an action that got no answer. */
export interface UnansweredWords {
    readonly title: string
    readonly description: string
}

/** What a run*WithToast call takes: the action's own words (contexts/code/fe/error/user-words.yaml). */
export interface RunWithToastOptions {
    /** Toast a success too (default true); an error is always toasted. */
    readonly showSuccessToast?: boolean
    /** What was done ("The profile was saved"), instead of the general line. */
    readonly successMessage?: string
    /** What did not happen ("The profile was not saved"), instead of the general line. */
    readonly errorMessage?: string
    /** What to do next, under the line when the back end gave no reason. */
    readonly hint?: string
    /** What to say when nobody answered (kind `unavailable`): the action may have been done, so it is not told as failed. */
    readonly unanswered?: UnansweredWords
}

/** True when the failure is a refusal of the caller (kind `unauthenticated` or `forbidden`). */
const isRefusal = (kind: string): boolean => kind === "unauthenticated" || kind === "forbidden"

/** The toast of the last failure of each action, by the action's own line. */
const lastFailures = new Map<string, string>()

/** The line that names an action when it fails: its own, else the general one. */
const failureLine = (messages: ToastMessages, options: RunWithToastOptions): string =>
    options.errorMessage ?? messages.defaultError

/** The words of one failure: a refusal of the caller, no answer at all, or what did not happen with its reason. */
const failureWords = (
    failure: GraphQLFailure,
    messages: ToastMessages,
    options: RunWithToastOptions,
): UnansweredWords => {
    if (isRefusal(failure.kind)) {
        return { title: messages.unauthorizedTitle, description: messages.unauthorizedDescription }
    }
    if (failure.kind === "unavailable" && options.unanswered !== undefined) return options.unanswered
    return {
        title: failureLine(messages, options),
        description: failure.message || (options.hint ?? messages.defaultHint),
    }
}

/** Toasts one GraphQLResponse: what was done, or what did not happen with the reason or the next step under it. */
export const showGraphQLToast = <T>(
    response: GraphQLResponse<T>,
    messages: ToastMessages,
    options: RunWithToastOptions = {},
): void => {
    if (response.success) {
        if (options.showSuccessToast !== false)
            toastQueue.add({ title: options.successMessage ?? messages.defaultSuccess, tone: "affirmative" })
        return
    }
    const line = failureLine(messages, options)
    lastFailures.set(line, toastQueue.add({ ...failureWords(response, messages, options), tone: "negative" }))
}

/** Closes the toast of the action's last failure: a new try has begun, so that answer is old. */
const closeLastFailure = (line: string): void => {
    const id = lastFailures.get(line)
    if (id === undefined) return
    toastQueue.dismiss(id)
    lastFailures.delete(line)
}

/** Runs one GraphQL operation and toasts its outcome; answers the response so the caller can branch on it. */
export const runGraphQLWithToast = async <T>(
    action: () => Promise<GraphQLResponse<T>>,
    messages: ToastMessages,
    options: RunWithToastOptions = {},
): Promise<GraphQLResponse<T>> => {
    closeLastFailure(failureLine(messages, options))
    const response = await action()
    showGraphQLToast(response, messages, options)
    return response
}
