import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { MisaClose } from "@/components/branches/MisaClose"
import type { DeskSkinProps } from "@/modules/types"

const MASKED = "••••••••••••••••••••••••"

/** What the connection page is given. */
type MisaConnectProps = DeskSkinProps

/** The connection of other programs, the API card opened: whether another program may push data to the books. */
export const MisaConnect = (props: MisaConnectProps): ReactElement => {
    const books = props.props.desk.state?.vendor === "misa" ? props.props.desk.state : null
    if (books === null) return <Fragment reason="external: nothing to draw before the books are read">{[]}</Fragment>
    const { ui, data } = books
    const flip = (): void => void props.on.submit({ action: "connection", body: { connected: !data.connected } })
    return (
        <Fragment reason="external: MISA AMIS">
            <div className="misa-window">
                <section className="misa-full">
                    <div className="misa-head">
                        <h2>{ui("connect")}</h2>
                        <span className="misa-db">{ui("database")}</span>
                        <span className="misa-grow" />
                        <MisaClose label={ui("close")} close={() => props.on.go("list")} />
                    </div>
                    <div className="misa-connect">
                        <nav>
                            <span aria-current="page">{ui("apiList")}</span>
                        </nav>
                        <div>
                            <div className="misa-card">
                                <b>{ui("openApi")}</b>
                                <span className="misa-status" data-tone="success">
                                    {ui("configured")}
                                </span>
                                <p>{ui("apiCard")}</p>
                            </div>
                            <label className="misa-switch">
                                <input
                                    type="checkbox"
                                    role="switch"
                                    checked={data.connected}
                                    disabled={props.props.isPending}
                                    onChange={flip}
                                />
                                <span>{ui("allow")}</span>
                            </label>
                            <span className="misa-field">
                                <span>{ui("companyCode")}</span>
                                <span className="misa-input">{data.companyCode}</span>
                            </span>
                            <span className="misa-field">
                                <span>{ui("code")}</span>
                                <span className="misa-input">{MASKED}</span>
                            </span>
                            <h3>{ui("linked", { count: data.connected ? 1 : 0 })}</h3>
                            {data.connected ? (
                                <span className="misa-card">
                                    <b>{ui("app")}</b>
                                    <span className="misa-status" data-tone="success">
                                        {ui("connected")}
                                    </span>
                                </span>
                            ) : (
                                <p>{ui("unlinked")}</p>
                            )}
                        </div>
                    </div>
                </section>
            </div>
        </Fragment>
    )
}
