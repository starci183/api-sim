import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { KV_GLYPH } from "./classNames"
import { KiotVietTool } from "./tool"
import { filled } from "./words"
import type { KiotVietWords } from "@/modules/types"

/** The head's title, the app's words, what search and sort do, and the further menu where a list has one. */
type KiotVietListHeadProps = {
    readonly title: string
    readonly words: KiotVietWords
    readonly onSearch: () => void
    readonly onSort: () => void
    readonly onMore?: () => void
}

/** The large title of a list with its tools. */
export const KiotVietListHead = (props: KiotVietListHeadProps): ReactElement => (
    <Fragment reason="external: the simulated KiotViet app">
        <div className={KV_GLYPH.head}>
            <h2 className={KV_GLYPH.headTitle}>{props.title}</h2>
            <KiotVietTool name="search" label={filled(props.words, "find")} onPress={props.onSearch} isPlayed />
            <KiotVietTool name="sort" label={filled(props.words, "sortBy")} onPress={props.onSort} isPlayed />
            {props.onMore === undefined ? null : (
                <KiotVietTool name="more" label={filled(props.words, "notHere")} onPress={props.onMore} />
            )}
        </div>
    </Fragment>
)
