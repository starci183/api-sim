import { sapoSay, SapoScreen } from "@/components/branches/SapoScreen"
import { SapoPartsIconButton, SapoPartsToast } from "@/components/leaves/SapoParts"
import { SAPO_UI } from "@/modules/config"
import { SapoGlyph } from "@/components/leaves/SapoGlyph"
import { Fragment } from "@starci/grammar/common"
import { useState, type ReactElement } from "react"
import type { DeskSkinProps } from "@/modules/types"
import { SapoOrderBody, SapoOrderHead, SapoRecordFacts, SapoRecordJobs, splitJobs } from "./component"

type SapoRecordProps = DeskSkinProps

/** One record: an order as the app shows it, or the facts of a customer or a product, with what can be done now. */
export const SapoRecord = (props: SapoRecordProps): ReactElement => {
    const t = sapoSay(props.props.desk)
    const { row } = props.props
    const [isMenuOpen, setIsMenuOpen] = useState(false)
    const [presses, setPresses] = useState(0)
    if (row === null) return <SapoScreen title="" body={null} />
    const state = props.props.desk.state?.vendor === "sapo" ? props.props.desk.state.data : null
    const order =
        props.props.kind.id === "orders" ? state?.orders.find((each) => String(each.id) === row.id) : undefined
    const { rest } = splitJobs(row.jobs)
    return (
        <Fragment reason="external: the simulated vendor's app">
            <SapoScreen
                title={order === undefined ? props.props.kind.label : t("record")}
                left={
                    <SapoPartsIconButton
                        label={t("close")}
                        icon={<SapoGlyph name="close" size={24} />}
                        onPress={props.on.back}
                    />
                }
                {...(rest.length === 0
                    ? {}
                    : {
                          right: (
                              <SapoPartsIconButton
                                  label={t("menu")}
                                  icon={<SapoGlyph name="menu" size={24} />}
                                  onPress={() => setIsMenuOpen(true)}
                              />
                          ),
                      })}
                foot={
                    <>
                        <SapoPartsToast presses={presses} label={t("soon")} />
                        <SapoRecordJobs
                            jobs={row.jobs}
                            isMenuOpen={isMenuOpen}
                            isPending={props.props.isPending}
                            closeLabel={t("close")}
                            onClose={() => setIsMenuOpen(false)}
                            onPress={(job) => {
                                setIsMenuOpen(false)
                                props.on.press(row.id, job)
                            }}
                        />
                    </>
                }
                body={
                    <>
                        {order === undefined ? (
                            <SapoRecordFacts row={row} />
                        ) : (
                            <>
                                <SapoOrderHead
                                    order={order}
                                    person={state?.customers.find((each) => each.id === order.customer?.id)}
                                    t={t}
                                    onSoon={() => setPresses((count) => count + 1)}
                                />
                                <SapoOrderBody order={order} t={t} />
                            </>
                        )}
                        {props.props.failed === null ? null : (
                            <p className={SAPO_UI.toast}>{props.props.failed.label}</p>
                        )}
                    </>
                }
            />
        </Fragment>
    )
}
