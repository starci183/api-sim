import type { CodeColours, CodeText } from "@/modules/types"

/** Colours the texts that are written in a language it knows. */
type Colour = (texts: ReadonlyArray<CodeText>) => CodeColours

/** Headers are read as HTTP, settings and bodies as JSON, a command as shell; any other text stays plain. */
const syntaxOf = ({ code, id, language }: CodeText): "http" | "json" | "shellscript" | undefined => {
    if (id?.endsWith("Headers")) return "http"
    if (language === "json" || code.startsWith("{")) return "json"
    return code.startsWith("claude ") || code.startsWith("codex ") ? "shellscript" : undefined
}

let ready: Colour | undefined
let loading: Promise<void> | undefined

/**
 * The highlighter: its core, the JavaScript engine and the three languages, nothing else. Its theme names colours as
 * `var(--shiki-token-*)`, which the Grammar's code block paints from its own palette.
 */
const load = async (): Promise<void> => {
    const [core, engine, json, http, shell] = await Promise.all([
        import("shiki/core"),
        import("shiki/engine/javascript"),
        import("shiki/langs/json.mjs"),
        import("shiki/langs/http.mjs"),
        import("shiki/langs/shellscript.mjs"),
    ])
    const highlighter = await core.createHighlighterCore({
        themes: [core.createCssVariablesTheme({ name: "grammar", variablePrefix: "--shiki-" })],
        langs: [json.default, http.default, shell.default],
        engine: engine.createJavaScriptRegexEngine(),
    })
    ready = (texts) =>
        Object.fromEntries(
            texts.flatMap((text) => {
                const lang = syntaxOf(text)
                if (lang === undefined) return []
                const lines = highlighter.codeToTokensBase(text.code, { lang, theme: "grammar" })
                const tokens = lines.map((line) =>
                    line.map(({ content, color }) => (color === undefined ? { content } : { content, color })),
                )
                return [[text.code, tokens] as const]
            }),
        )
}

/**
 * The highlighter as a store a screen can follow: the first follower loads it, and every follower is told when it is
 * there. Where it cannot load, the texts stay plain and the next follower tries again.
 */
export const highlighterStore = {
    subscribe: (tell: () => void): (() => void) => {
        let isFollowing = true
        loading ??= load()
        loading.then(
            () => (isFollowing ? tell() : undefined),
            () => {
                loading = undefined
            },
        )
        return () => {
            isFollowing = false
        }
    },
    read: (): Colour | undefined => ready,
}
