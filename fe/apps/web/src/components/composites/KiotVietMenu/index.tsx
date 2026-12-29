import {
    KiotVietBar,
    KiotVietGlyph,
    KiotVietNav,
    KiotVietToast,
    filled,
    kiotvietOf,
} from "@/components/leaves/KiotVietGlyph"
import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import type { DeskSkinProps } from "@/modules/types"
import { KV } from "./classNames"
import { GROUPS } from "./groups"

/** What KiotVietMenu is given. */
type KiotVietMenuProps = DeskSkinProps

/** Every place of the store. */
export const KiotVietMenu = (props: KiotVietMenuProps): ReactElement => {
    const [taps, setTaps] = useState(0)
    const say = (): void => setTaps((was) => was + 1)
    const state = kiotvietOf(props.props.desk)
    if (state === null) return <div className={KV.app} />
    const { data, words } = state
    return (
        <Fragment reason="external: the simulated KiotViet app">
            <div className={KV.app}>
                <KiotVietBar title={filled(words, "tabMore")} />
                <div className={KV.body}>
                    <div className={KV.card}>
                        <div className={KV.pairs}>
                            <span className={KV.avatar}>
                                {data.logo === "" ? (
                                    data.store.slice(0, 1)
                                ) : (
                                    <svg className={KV.face} viewBox="0 0 36 36" aria-hidden="true" focusable="false">
                                        <image
                                            href={data.logo}
                                            width="36"
                                            height="36"
                                            preserveAspectRatio="xMidYMid slice"
                                        />
                                    </svg>
                                )}
                            </span>
                            <span className={KV.lineMain}>
                                <span className={KV.name}>{data.store}</span>
                                <span className={KV.meta}>{`${data.code} · ${data.branch}`}</span>
                            </span>
                            <KiotVietGlyph name="pen" />
                        </div>
                        <button type="button" data-off="true" onClick={say}>
                            {filled(words, "storeInfo")}
                        </button>
                    </div>
                    {GROUPS.map((group) => (
                        <div key={group.id} className={KV.card}>
                            <span className={KV.cardTitle}>{filled(words, group.id)}</span>
                            <div className={KV.menu}>
                                {group.entries.map((entry) => (
                                    <button
                                        key={entry.id}
                                        type="button"
                                        className={KV.entry}
                                        data-off={entry.go === undefined}
                                        onClick={() => (entry.go === undefined ? say() : entry.go(props.on))}
                                    >
                                        <KiotVietGlyph name={entry.icon} />
                                        {filled(words, entry.id)}
                                    </button>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
                <KiotVietNav on="menu" words={words} actions={props.on} />
                <KiotVietToast key={taps} message={taps > 0 ? filled(words, "notHere") : ""} tone="note" />
            </div>
        </Fragment>
    )
}
