import { sapoSay, SapoScreen } from "@/components/branches/SapoScreen"
import { SapoPartsRow, SapoPartsToast } from "@/components/leaves/SapoParts"
import { SapoTabs } from "@/components/branches/SapoTabs"
import { SAPO_UI } from "@/modules/config"
import { SapoGlyph } from "@/components/leaves/SapoGlyph"
import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import type { DeskSkinProps } from "@/modules/types"

/** The landing pages of two tabs; an entry that leads to a kind is played, the others are dimmed. */
const HUBS = {
    orders: {
        title: "ordersTab",
        entries: [
            { word: "listOrders", tone: "blue", glyph: "bag", kind: "orders" },
            { word: "drafts", tone: "orange", glyph: "draft", kind: "" },
            { word: "returns", tone: "purple", glyph: "returns", kind: "" },
            { word: "shipments", tone: "green", glyph: "truck", kind: "" },
            { word: "scan", tone: "grey", glyph: "barcode", kind: "" },
        ],
    },
    more: {
        title: "more",
        entries: [
            { word: "customer", tone: "blue", glyph: "person", kind: "customers" },
            { word: "promo", tone: "orange", glyph: "tag", kind: "" },
            { word: "stockTake", tone: "purple", glyph: "cart", kind: "" },
            { word: "settings", tone: "grey", glyph: "gear", kind: "" },
        ],
    },
} as const

type SapoHubProps = DeskSkinProps & { readonly hub: keyof typeof HUBS }

const SapoHub = (props: SapoHubProps): ReactElement => {
    const t = sapoSay(props.props.desk)
    const [presses, setPresses] = useState(0)
    const { title, entries } = HUBS[props.hub]
    return (
        <Fragment reason="external: the simulated vendor's app">
            <SapoScreen
                title={t(title)}
                foot={
                    <>
                        <SapoPartsToast presses={presses} label={t("soon")} />
                        <SapoTabs
                            say={t}
                            current={props.hub}
                            onOpen={(id) => {
                                if (id === "products") props.on.openKind("products")
                                else props.on.go(id === "home" ? "overview" : id)
                            }}
                        />
                    </>
                }
                body={
                    <>
                        <div className={SAPO_UI.menu}>
                            {entries.map(({ word, tone, glyph, kind }) => (
                                <SapoPartsRow
                                    key={word}
                                    icon={<SapoGlyph name={glyph} tone={tone} />}
                                    label={t(word)}
                                    value={<SapoGlyph name="into" size={16} />}
                                    isDimmed={kind === ""}
                                    onPress={() =>
                                        kind === "" ? setPresses((count) => count + 1) : props.on.openKind(kind)
                                    }
                                />
                            ))}
                        </div>
                        {props.hub === "orders" ? (
                            <button
                                type="button"
                                className={SAPO_UI.fab}
                                aria-label={t("newOrder")}
                                onClick={() => props.on.go("pos")}
                            >
                                <SapoGlyph name="plus" size={28} tile={56} isRound />
                            </button>
                        ) : null}
                    </>
                }
            />
        </Fragment>
    )
}

type SapoHubOrdersProps = DeskSkinProps

/** The order tab: where each kind of order paper is reached. */
export const SapoHubOrders = (props: SapoHubOrdersProps): ReactElement => <SapoHub {...props} hub="orders" />

type SapoHubMoreProps = DeskSkinProps

/** The tab of everything else. */
export const SapoHubMore = (props: SapoHubMoreProps): ReactElement => <SapoHub {...props} hub="more" />
