import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { HaravanButton } from "@/components/leaves/HaravanButton"
import { HaravanScreen, haravanSay, haravanLogo, haravanWaiting } from "@/components/branches/HaravanScreen"
import { HARAVAN_UI } from "@/modules/config"
import { SkinForm, skinFormTitle } from "@/components/branches/SkinForm"
import type { DeskSkinProps } from "@/modules/types"

type HaravanFormProps = DeskSkinProps

/** A job that asks for input: a page of the app with its fields. */
export const HaravanForm = (props: HaravanFormProps): ReactElement => {
    const view = props.props
    const t = haravanSay(view.desk)
    return (
        <HaravanScreen
            say={t}
            shop={view.desk.organization}
            logo={haravanLogo(view.desk)}
            current={view.kind.id}
            waiting={haravanWaiting(view.desk)}
            onOpen={props.on.openKind}
            body={
                <Fragment reason="external: the simulated vendor's app">
                    <div className={HARAVAN_UI.head}>
                        <HaravanButton label={t("back")} onPress={props.on.back} />
                        <h3>{skinFormTitle(view)}</h3>
                    </div>
                    <div className={HARAVAN_UI.card}>
                        <SkinForm app="haravan" view={view} actions={props.on} />
                    </div>
                </Fragment>
            }
        />
    )
}
