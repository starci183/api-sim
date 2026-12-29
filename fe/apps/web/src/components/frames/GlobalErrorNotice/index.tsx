import type { ReactElement } from "react"
import { StaticsProvider } from "@starci/grammar/common"
import { CoreGrammarRoot } from "@starci/grammar/core"
import { ErrorNotice } from "@/components/composites/ErrorNotice"
import { SimulationStrip } from "@/components/composites/SimulationStrip"
import { APP_ROUTES } from "@/modules/routes"
import { bodyClassName } from "./classNames"

interface GlobalErrorWords {
    readonly message: string
    readonly home: string
}

/** The document language, the words of the failure and where its picture is served from. */
type GlobalErrorNoticeProps = {
    readonly lang: string
    /** The class of `<body>` that carries the brand typeface, as the root layout sets it. */
    readonly fontClass: string
    /** The catalog's words of the failure: the sentence and the way back. */
    readonly words: GlobalErrorWords
    /** The sentence of the warning strip. */
    readonly warning: string
    /** The document title, already marked. */
    readonly documentTitle: string
    /** The base address of the app's pictures. */
    readonly staticsBase: string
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
                <StaticsProvider baseUrl={props.staticsBase}>
                    <ErrorNotice
                        message={props.words.message}
                        homeLabel={props.words.home}
                        homeHref={APP_ROUTES.overview}
                        onRetry={undefined}
                    />
                </StaticsProvider>
            </CoreGrammarRoot>
        </body>
    </html>
)
