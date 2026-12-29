import type { ReactElement } from "react"
import { brandFontClass } from "@/modules/brand"
import { staticsUrl } from "@/modules/config"
import { DEFAULT_LOCALE } from "@/modules/i18n"
import { GlobalErrorNotice } from "@/components/frames/GlobalErrorNotice"
import messages from "@/modules/i18n/messages/vi.json"
import { simTitle } from "@/modules/metadata"

/** The last-resort boundary above the locale layout: it has no provider, so it reads the default catalog directly. */
export const AppGlobalErrorPage = (): ReactElement => (
    <GlobalErrorNotice
        lang={DEFAULT_LOCALE}
        fontClass={brandFontClass}
        words={messages.app.errors}
        warning={messages.app.shell.warning}
        documentTitle={simTitle(messages.app.errors.message)}
        staticsBase={staticsUrl()}
    />
)
