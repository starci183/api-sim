import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { AgodaBar } from "@/components/leaves/AgodaBar"
import { AgodaOff } from "@/components/leaves/AgodaOff"
import { AgodaTabs } from "@/components/leaves/AgodaTabs"
import { PhoneFace } from "@/components/leaves/PhoneFace"
import type { AgodaView, DeskSkinProps } from "@/modules/types"
import { AGODA_MENU } from "./classNames"

/** What the screen is given. */
type AgodaMenuProps = DeskSkinProps

type ViewProps = { readonly view: AgodaView }

/** The property the account is signed in to. */
const Property = ({ view }: ViewProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <div className={AGODA_MENU.account}>{view.menu.account}</div>
        <div className={AGODA_MENU.property}>
            <span className={AGODA_MENU.mark}>
                <PhoneFace initials={view.bar.initials} picture={view.bar.photo} size={48} />
            </span>
            <div>
                <div className={AGODA_MENU.name}>{view.bar.name}</div>
                <div className={AGODA_MENU.grey}>
                    <span className={AGODA_MENU.status}>{view.menu.active}</span> · {view.menu.number}
                </div>
                <div className={AGODA_MENU.grey}>{view.menu.address}</div>
            </div>
        </div>
        <div className={AGODA_MENU.links}>
            {view.menu.links.map((link) => (
                <Fragment key={link.id} reason="external: the simulated vendor's app">
                    <AgodaOff kind="link" notHere={view.bar.notHere} icon={link.value}>
                        {link.label}
                    </AgodaOff>
                </Fragment>
            ))}
        </div>
    </Fragment>
)

/** The pages of the app the simulator has nothing for. */
const Entries = ({ view }: ViewProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <div className={AGODA_MENU.group}>{view.menu.manage}</div>
        {view.menu.off.map((entry) => (
            <Fragment key={entry.id} reason="external: the simulated vendor's app">
                <AgodaOff kind="entry" notHere={view.bar.notHere} icon={entry.value}>
                    {entry.label}
                </AgodaOff>
            </Fragment>
        ))}
    </Fragment>
)

type ScreenProps = AgodaMenuProps & ViewProps

/** The menu's bar, its entries and the tabs. */
const Screen = ({ view, on }: ScreenProps): ReactElement => (
    <Fragment reason="external: the simulated vendor's app">
        <AgodaBar
            kind="plain"
            title={view.menu.title}
            label={view.bar.back}
            notHere={view.bar.notHere}
            onPress={() => on.go("home")}
        />
        <div className={AGODA_MENU.body}>
            <Property view={view} />
            <Entries view={view} />
        </div>
        <AgodaTabs on="menu" bar={view.bar} go={on.go} openKind={on.openKind} />
    </Fragment>
)

/** The menu of Agoda's hotel app, behind its last tab. */
export const AgodaMenu = (props: AgodaMenuProps): ReactElement => {
    const view = props.props.desk.state?.vendor === "agoda" ? props.props.desk.state.data : undefined
    return (
        <Fragment reason="external: the simulated vendor's app">
            <div className={AGODA_MENU.app}>{view === undefined ? null : <Screen {...props} view={view} />}</div>
        </Fragment>
    )
}
