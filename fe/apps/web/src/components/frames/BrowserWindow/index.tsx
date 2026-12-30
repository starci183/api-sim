import { Fragment } from "@starci/grammar/common"
import type { ReactElement, ReactNode } from "react"
import { BROWSER_WINDOW } from "./classNames"

/** The address the window shows, and the vendor's page in it. */
interface BrowserWindowProps {
    readonly address: string
    readonly children: ReactNode
}

/** A plain browser window, of no browser's brand, round a vendor's web page. */
export const BrowserWindow = (props: BrowserWindowProps): ReactElement => (
    <Fragment reason="external: the browser a vendor's web page stands in">
        <div className={BROWSER_WINDOW.root}>
            <div className={BROWSER_WINDOW.bar}>
                <span className={BROWSER_WINDOW.dot} aria-hidden="true" />
                <span className={BROWSER_WINDOW.dot} aria-hidden="true" />
                <span className={BROWSER_WINDOW.dot} aria-hidden="true" />
                <span className={BROWSER_WINDOW.address}>{props.address}</span>
            </div>
            <div className={BROWSER_WINDOW.page}>{props.children}</div>
        </div>
    </Fragment>
)
