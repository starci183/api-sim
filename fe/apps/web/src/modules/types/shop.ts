/** The web app's mirror of the control API's shops (`ShopResponse`, `ShopRequest`, `WorldCheckResponse`). */

import type { WorkbenchChoice } from "./workbench"

/** What customers see of a shop at one vendor. */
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

/** A shop's account at a vendor: what it shows, and what the vendor calls it by. */
export interface ShopPlaceAccount extends ShopAccount {
    readonly fields: Readonly<Record<string, string>>
    /** Whether each secret of the account is set, by key. */
    readonly secrets: Readonly<Record<string, boolean>>
}

/** One invented shop. `name` is what the simulator calls it; no customer sees it. */
export interface Shop {
    readonly id: string
    readonly name: string
    /** Its accounts at the vendors, by vendor id. */
    readonly places: Readonly<Record<string, ShopPlaceAccount>>
    readonly bankAccounts: ReadonlyArray<ShopBankAccount>
    /** True for the shop a person starts with, which has the sample data of the built-in one. */
    readonly isSample?: boolean | undefined
}

/** What a change of a profile gives: a left out field stays, a picture is a `data:` URL, null takes it away. */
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
}

/** One entry of the whole list of bank accounts: with an `id` it keeps that account, without one it is new. */
export interface ShopBankAccountChange {
    readonly id?: string
    readonly bank: string
    readonly number: string
    readonly holder?: string
}

/** A change of one shop. */
export interface ShopChange {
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

/** How a value is changed where it stands: `writeonly` is a secret nobody reads back, `copy` a value only taken away. */
export type SetupRowLook = "text" | "long" | "secret" | "writeonly" | "copy"

/** One value of a tab: a field where it can be typed, else its words and the one command at its end. */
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
    /** Set when the value is changed in its own field: how the field looks, and what stands in it. */
    readonly look?: SetupRowLook
    readonly typed?: string
    /** True for a secret, a picture or a bank account that stands and may be taken away. */
    readonly isRemovable?: boolean
}

/** A value somebody is typing, not saved yet, and what is wrong with it. */
export interface SetupDraft {
    readonly value: string
    readonly error: string
}

/** The drafts of a tab, by the id of the row. */
export type SetupDrafts = Readonly<Partial<Record<string, SetupDraft>>>

/** A tab in the order it is worked through: the address, the keys, then what is seldom touched. */
export interface SetupTab {
    /** Where the webhooks go; nothing where the app registers its addresses by call. */
    readonly webhook: SetupRow | undefined
    readonly keys: ReadonlyArray<SetupRow>
    readonly options: ReadonlyArray<SetupRow>
    readonly groups: ReadonlyArray<SetupGroup>
}

/** Whether the vendor reaches the app: nowhere to send, sending, or the last webhook was refused. */
export type WebhookState = "none" | "open" | "failed"

/** One group of rows under its heading. */
export interface SetupGroup {
    readonly id: string
    readonly title: string
    readonly rows: ReadonlyArray<SetupRow>
}

/** The words of the fields and of the small dialog. */
export interface SetupEditorWords {
    readonly save: string
    readonly undo: string
    readonly closeLabel: string
    readonly pick: string
    readonly removePicture: string
    readonly removeAccount: string
    readonly removeAccountAsk: string
    readonly removeAccountHint: string
    /** The name of the button of a row that opens its other commands. */
    readonly more: string
    readonly cancel: string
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
    readonly value: string
    readonly number: string
    readonly holder: string
    readonly choices: ReadonlyArray<WorkbenchChoice>
    readonly numberError: string
    readonly holderError: string
}

/** A picture the simulator did not take, at the row it was chosen for. */
export interface SetupPictureFault {
    readonly id: string
    readonly message: string
}
