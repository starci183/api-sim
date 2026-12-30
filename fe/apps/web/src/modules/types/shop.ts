/** The web app's mirror of the control API's shops (`ShopResponse`, `ShopRequest`, `WorldCheckResponse`). */

import type { ShopPlace } from "@/modules/config"
import type { WorkbenchChoice } from "./workbench"

/** What customers see of a shop at one place. */
export interface ShopAccount {
    readonly name: string
    /** The id of a kept picture, or null. */
    readonly logo: string | null
    /** The id of a kept picture, or null. */
    readonly cover: string | null
    readonly kind: string
    readonly description: string
    readonly greeting: string
    /** `84` first and digits only; empty for none. */
    readonly phone: string
    readonly address: string
    readonly followers: number
    readonly verified: boolean
    /** The name in links at Instagram, TikTok or Telegram; empty elsewhere. */
    readonly handle: string
}

/** One bank account a shop is paid on. */
export interface ShopBankAccount {
    readonly id: string
    readonly bank: string
    readonly number: string
    readonly holder: string
    readonly connection: string
    readonly balance: number
}

/** A shop's account at a vendor that declares the form of one: what it shows, and what the vendor calls it by. */
export interface ShopPlaceAccount extends ShopAccount {
    readonly fields: Readonly<Record<string, string>>
    /** Whether each secret of the account is set, by key. */
    readonly secrets: Readonly<Record<string, boolean>>
}

/** One invented shop. `name` is what the simulator calls it; no customer sees it. */
export interface Shop {
    readonly id: string
    readonly name: string
    readonly accounts: Readonly<Record<ShopPlace, ShopAccount>>
    /** Its accounts at the vendors that declare the form of one, by vendor id. */
    readonly places: Readonly<Record<string, ShopPlaceAccount>>
    readonly bankAccounts: ReadonlyArray<ShopBankAccount>
}

/** What a change of one place gives: a left out field stays, a picture is a `data:` URL, null takes it away. */
export interface ShopAccountChange {
    readonly name?: string
    readonly logo?: string | null
    readonly cover?: string | null
    readonly kind?: string
    readonly description?: string
    readonly greeting?: string
    readonly phone?: string
    readonly address?: string
    readonly followers?: number
    readonly verified?: boolean
    readonly handle?: string
}

/** One entry of the whole list of bank accounts: with an `id` it keeps that account, without one it is new. */
export interface ShopBankAccountChange {
    readonly id?: string
    readonly bank: string
    readonly number: string
    readonly holder?: string
}

/** A change of one shop. */
export interface ShopChange extends Partial<Record<ShopPlace, ShopAccountChange>> {
    readonly name?: string
    readonly bankAccounts?: ReadonlyArray<ShopBankAccountChange>
    readonly places?: Readonly<Record<string, ShopPlaceChange>>
}

/** What a change of one vendor's account gives; a left out value stays. */
export interface ShopPlaceChange extends ShopAccountChange {
    readonly fields?: Readonly<Record<string, string>>
}

/** One mistake of a world file. */
export interface WorldProblem {
    /** Where in the file, such as `shops[1].posts[0].on`; empty for the file itself. */
    readonly at: string
    readonly code: string
    /** The English sentence of the server. */
    readonly message: string
    readonly values: Readonly<Record<string, unknown>>
}

/** One shop a world file holds. */
export interface WorldShop {
    readonly id: string
    readonly name: string
    /** True when a shop of this id is here now. */
    readonly isKnown: boolean
}

/** What a check or a load of a world file says. */
export interface WorldReport {
    readonly ok: boolean
    readonly problems: ReadonlyArray<WorldProblem>
    readonly name: string
    readonly shops: ReadonlyArray<WorldShop>
    readonly people: number
    readonly posts: number
    readonly conversations: number
    readonly transactions: number
    readonly hasKeys: boolean
}

/** A shop as the switch draws it. */
export interface ShopChoice {
    readonly id: string
    readonly name: string
    /** The address of its picture, or none. */
    readonly picture: string | undefined
}

/** One thing the switch's menu does. */
export interface ShopCommand {
    readonly id: string
    readonly label: string
}

/** The words of the switch. */
export interface ShopMenuWords {
    readonly trigger: string
    readonly menu: string
    readonly list: string
    readonly commandsLabel: string
    readonly commands: ReadonlyArray<ShopCommand>
}

/** How a value of a tab is edited. */
export type SetupEditorKind = "text" | "long" | "number" | "picture" | "secret" | "writeonly" | "choice" | "bank"

/** One row of a tab: the value, and the one command at its end. */
export interface SetupRow {
    readonly id: string
    readonly title: string
    readonly value: string
    /** The command at the row's end; a row with a switch has none. */
    readonly command?: string
    /** Set when the row shows a picture beside its command: its address, or an empty string for none. */
    readonly picture?: string
    /** Set when the row is a switch. */
    readonly isOn?: boolean
    /** Set when the row picks one of these. */
    readonly options?: ReadonlyArray<ShopCommand>
}

/** One group of rows under its heading. */
export interface SetupGroup {
    readonly id: string
    readonly title: string
    readonly rows: ReadonlyArray<SetupRow>
}

/** The words of the small dialog. */
export interface SetupEditorWords {
    readonly save: string
    readonly closeLabel: string
    readonly pick: string
    readonly removePicture: string
    readonly removeAccount: string
    readonly removeSecret: string
    readonly bank: string
    readonly number: string
    readonly holder: string
    readonly show: string
    readonly hide: string
    readonly copy: string
    readonly copied: string
}

/** The open editor. */
export interface SetupEditorView {
    readonly title: string
    readonly hint: string
    readonly kind: SetupEditorKind
    readonly value: string
    readonly number: string
    readonly holder: string
    readonly choices: ReadonlyArray<WorkbenchChoice>
    readonly error: string
    readonly numberError: string
    readonly holderError: string
    /** True when a picture stands now, or an account may be deleted. */
    readonly isRemovable: boolean
}

/** The small card beside the settings of a vendor that declares an account. */
export interface AccountCardView {
    readonly name: string
    /** The address of the logo, or an empty string where there is none. */
    readonly logo: string
    readonly previewLabel: string
    readonly previewHref: string
}

/** A form a vendor declares for one of its values. */
export interface SetupOwnRule {
    readonly pattern: string
    readonly message: string
    /** True for a secret: its box may be left empty, and a typed one has at least 8 characters. */
    readonly isSecret: boolean
}
