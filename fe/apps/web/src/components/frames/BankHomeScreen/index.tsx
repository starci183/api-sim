import type { ReactElement } from "react"
import { BankAcbHome } from "@/components/composites/BankAcbHome"
import { BankActs } from "@/components/composites/BankActs"
import { BankBidvHome } from "@/components/composites/BankBidvHome"
import { BankHome } from "@/components/composites/BankHome"
import { BankLines } from "@/components/composites/BankLines"
import { BankMbHome } from "@/components/composites/BankMbHome"
import { BankTcHome } from "@/components/composites/BankTcHome"
import { BankTpHome } from "@/components/composites/BankTpHome"
import { BankVpHome } from "@/components/composites/BankVpHome"
import type { BankActions, BankPhoneView, BankSection } from "@/modules/types"
import { BANK_HOME_SCREEN } from "./classNames"

/** What the home is drawn from. */
type BankHomeScreenProps = { readonly view: BankPhoneView; readonly on: BankActions }

/** One part of the home, in the place the bank gives it. */
type SectionProps = BankHomeScreenProps & { readonly section: BankSection }

const Section = ({ view, on, section }: SectionProps): ReactElement => {
    if (section === "recent")
        return (
            <BankLines
                title={view.words.recent}
                onOpen={() => on.act("history")}
                lines={view.history.slice(0, 2)}
                empty={view.words.noHistory}
                words={view.words.simulated}
                banner={view.words.banner}
            />
        )
    if (section === "shortcuts" || section === "pills" || section === "search" || section === "grid")
        return <BankActs view={view} on={on} section={section} />
    return <BankHome view={view} on={on} section={section} />
}

const HOMES = {
    skyline: BankBidvHome,
    tiles: BankAcbHome,
    blue: BankMbHome,
    green: BankVpHome,
    seasonal: BankTcHome,
    purple: BankTpHome,
}
/** The home, as one piece of the bank's own or as the sections the bank stacks. */
export const BankHomeScreen = (props: BankHomeScreenProps): ReactElement => {
    const { view, on } = props
    const { home } = view.theme.flow
    if (home !== undefined) {
        const Page = HOMES[home]
        return <Page view={view} on={on} />
    }
    return (
        <div className={BANK_HOME_SCREEN.home}>
            {view.theme.sections.map((section) => (
                <Section key={section} view={view} on={on} section={section} />
            ))}
        </div>
    )
}
