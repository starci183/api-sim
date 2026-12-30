import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { TelegramQuote } from "@/modules/types"
import { TELEGRAM_QUOTE } from "./classNames"

/** Whose message is answered, and what it said. */
type TelegramQuoteLineProps = { readonly quote: TelegramQuote }

/** The message another one answers, cut to one line, in a bubble or over the line one writes on. */
export const TelegramQuoteLine = (props: TelegramQuoteLineProps): ReactElement => (
    <Fragment reason="external: Telegram">
        <span className={TELEGRAM_QUOTE.quote}>
            <span className={TELEGRAM_QUOTE.name}>{props.quote.name}</span>
            <span className={TELEGRAM_QUOTE.text}>{props.quote.text}</span>
        </span>
    </Fragment>
)
