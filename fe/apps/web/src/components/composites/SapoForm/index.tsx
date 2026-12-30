import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { SapoPartsIconButton } from "@/components/leaves/SapoParts"
import { SapoScreen, sapoSay } from "@/components/branches/SapoScreen"
import { SAPO_UI } from "@/modules/config"
import { SapoGlyph } from "@/components/leaves/SapoGlyph"
import { SkinForm, skinFormTitle } from "@/components/branches/SkinForm"
import type { DeskSkinProps } from "@/modules/types"

type SapoFormProps = DeskSkinProps

/** A job that asks for input: a page of the app with its fields. */
export const SapoForm = (props: SapoFormProps): ReactElement => {
    const view = props.props
    const t = sapoSay(view.desk)
    return (
        <SapoScreen
            title={skinFormTitle(view)}
            left={
                <SapoPartsIconButton
                    label={t("close")}
                    icon={<SapoGlyph name="close" size={24} />}
                    onPress={props.on.back}
                />
            }
            body={
                <Fragment reason="external: the simulated vendor's app">
                    <div className={SAPO_UI.section}>
                        <SkinForm app="sapo" view={view} actions={props.on} />
                    </div>
                </Fragment>
            }
        />
    )
}
