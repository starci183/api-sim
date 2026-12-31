import type { ReactElement } from "react"
import { EmptyNotice, StaticsProvider } from "@starci/grammar/common"
import { CoreGrammarRoot } from "@starci/grammar/core"
import { APP_ROUTES } from "@/modules/routes"
import { bodyClassName, DARK_PICTURE_CLASS_NAME, LIGHT_PICTURE_CLASS_NAME } from "./classNames"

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
    /** The document title, already marked. */
    readonly documentTitle: string
    /** The base address of the app's pictures. */
    readonly staticsBase: string
}

/**
 * The last-resort failure: the whole document, drawn here because this boundary replaces the layout that would have drawn it. The frame is gone with the
 * page, so this one page of a failure wears the picture; a page that fails inside a frame is `ErrorNotice`.
 */
export const GlobalErrorNotice = (props: GlobalErrorNoticeProps): ReactElement => {
    const words = { message: props.words.message, actionLabel: props.words.home, actionHref: APP_ROUTES.overview }
    return (
        <html lang={props.lang}>
            <head>
                <title>{props.documentTitle}</title>
            </head>
            <body className={bodyClassName(props.fontClass)}>
                <CoreGrammarRoot>
                    <StaticsProvider baseUrl={props.staticsBase}>
                        <div className={LIGHT_PICTURE_CLASS_NAME}>
                            <EmptyNotice
                                scope="page"
                                media={{
                                    systemPage: "server-error",
                                    illustration: {
                                        staticsKey: "illustrations/broken.webp",
                                        assetSlot: "illustrations/broken",
                                    },
                                }}
                                {...words}
                            />
                        </div>
                        <div className={DARK_PICTURE_CLASS_NAME}>
                            <EmptyNotice
                                scope="page"
                                media={{
                                    systemPage: "server-error",
                                    illustration: {
                                        staticsKey: "illustrations/broken-dark.webp",
                                        assetSlot: "illustrations/broken-dark",
                                    },
                                }}
                                {...words}
                            />
                        </div>
                    </StaticsProvider>
                </CoreGrammarRoot>
            </body>
        </html>
    )
}
