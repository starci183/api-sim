/** What a reader's browser keeps: choices only, never a secret. */
interface KeptStorage {
    readonly getItem: (name: string) => string | null
    readonly setItem: (name: string, value: string) => boolean
    readonly removeItem: (name: string) => boolean
}

/**
 * The only file that touches browser storage. A blocked or full storage answers `false` (or nothing kept): the choice
 * is simply made again next time.
 */
export const LocalStorage: KeptStorage = {
    getItem: (name) => {
        try {
            return window.localStorage.getItem(name)
        } catch {
            return null
        }
    },
    setItem: (name, value) => {
        try {
            window.localStorage.setItem(name, value)
            return true
        } catch {
            return false
        }
    },
    removeItem: (name) => {
        try {
            window.localStorage.removeItem(name)
            return true
        } catch {
            return false
        }
    },
}

/** The same for what lasts only as long as the tab. */
export const SessionStorage: KeptStorage = {
    getItem: (name) => {
        try {
            return window.sessionStorage.getItem(name)
        } catch {
            return null
        }
    },
    setItem: (name, value) => {
        try {
            window.sessionStorage.setItem(name, value)
            return true
        } catch {
            return false
        }
    },
    removeItem: (name) => {
        try {
            window.sessionStorage.removeItem(name)
            return true
        } catch {
            return false
        }
    },
}
