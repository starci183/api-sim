import { authClient } from "@/modules/auth"

let isWatching = false
let isGuest = false

/**
 * The reader's access token, or `undefined` for a guest. The session client asks the back end again whenever it holds no token, so
 * its one refusal is remembered here: who has no session is a guest until somebody signs in. Browser only.
 */
export const readerToken = async (): Promise<string | undefined> => {
    if (!isWatching) {
        isWatching = true
        authClient.onChange((session) => {
            isGuest = session === undefined
        })
    }
    return isGuest ? undefined : authClient.accessToken()
}
