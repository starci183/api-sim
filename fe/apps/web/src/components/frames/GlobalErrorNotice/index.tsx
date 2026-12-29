import type { ReactElement } from "react"
import { CoreGrammarRoot } from "@starci/grammar/core"
import { ErrorNotice } from "@/components/composites/ErrorNotice"
import { SimulationStrip } from "@/components/composites/SimulationStrip"
import { bodyClassName } from "./classNames"

interface GlobalErrorWords {
    readonly title: string
    readonly description: string
    readonly home: string
    readonly retry: string
}

/** The document language, the words of the failure, its way home and its retry. */
type GlobalErrorNoticeProps = {
    readonly lang: string
    /** The class of `<body>` that carries the brand typeface, as the root layout sets it. */
    readonly fontClass: string
    /** The catalog's words of the failure: the title, the description, the way home and the retry. */
    readonly words: GlobalErrorWords
    /** Re-render the whole app. */
    readonly onRetry: () => void
    /** The sentence of the warning strip. */
    readonly warning: string
    /** The document title, already marked. */
    readonly documentTitle: string
}

/**
 * The last-resort failure: the whole document, drawn here because this boundary replaces the layout that would have drawn it. The page inside it is the
 * app's one error page, `ErrorNotice`, so the last-resort failure and a render failure show the same page (R447).
 */
export const GlobalErrorNotice = (props: GlobalErrorNoticeProps): ReactElement => (
    <html lang={props.lang}>
        <head>
            <title>{props.documentTitle}</title>
        </head>
        <body className={bodyClassName(props.fontClass)}>
            <CoreGrammarRoot>
                <SimulationStrip warning={props.warning} />
                <ErrorNotice
                    title={props.words.title}
                    description={props.words.description}
                    homeLabel={props.words.home}
                    homeHref="/"
                    retryLabel={props.words.retry}
                    onRetry={props.onRetry}
                />
            </CoreGrammarRoot>
        </body>
    </html>
)
