import { Fragment } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankCode } from "@/components/leaves/BankCode"
import { PhoneGlyph, type PhoneGlyphName } from "@/components/branches/PhoneGlyph"
import type { BankActions, BankId, BankView } from "@/modules/types"
import { BANK_LENS } from "./classNames"

/** What the camera is drawn from. */
type BankViewfinderProps = { readonly view: BankView; readonly on: BankActions }

/** What one bank puts round its viewfinder. */
type Lens = {
    /** The marks of the codes it reads, in the order it writes them. */
    readonly nets: ReadonlyArray<string>
    readonly hasZoom?: boolean
    /** The words over the row of marks, where the bank writes some. */
    readonly accept?: boolean
    /** The buttons at the foot, after the one that reads a picture. */
    readonly sides: ReadonlyArray<PhoneGlyphName>
}

const LENSES: Readonly<Partial<Record<BankId, Lens>>> = {
    tpbank: { nets: ["VietQR", "napas247", "VNPAY-QR"], sides: ["bank/qr"] },
    techcombank: { nets: ["VietQR", "napas247", "VNPAY", "MDP"], accept: true, sides: ["bank/qr"] },
    vpbank: { nets: ["VPBank", "VNPAY-QR", "VietQR", "VietQR Cash", "Payoo", "napas247", "SmartPay"], sides: [] },
    bidv: { nets: ["BIDV", "VNPAY QR", "VietQR"], hasZoom: true, sides: ["bank/qr"] },
    acb: { nets: ["VietQR", "napas247", "VNPAY-QR"], sides: ["bank/qr"] },
    mbbank: { nets: ["VietQR Global", "VietQR", "napas 247", "VNPAY-QR"], accept: true, sides: ["bank/qr"] },
}

/** The camera over the shop's own code, with what the bank puts round it; pressing the code or a picture reads it. */
export const BankViewfinder = (props: BankViewfinderProps): ReactElement => {
    const lens = LENSES[props.view.theme.id] ?? { nets: [], sides: [] }
    const { own } = props.view.words
    return (
        <Fragment reason="external: a bank app">
            <p className={BANK_LENS.help}>{own.scanHelp}</p>
            <p className={BANK_LENS.nets}>
                {lens.accept === true ? <b>{own.scanAccept}</b> : null}
                {lens.nets.map((net) => (
                    <span key={net} className={BANK_LENS.net}>
                        {net}
                    </span>
                ))}
            </p>
            <button
                type="button"
                className={BANK_LENS.frame}
                aria-label={props.view.words.useCode}
                onClick={props.on.useScanned}
            >
                {own.scanAim === undefined ? null : <span>{own.scanAim}</span>}
                <BankCode size={props.view.codeSize} path={props.view.codePath} on="camera" />
                <span className={BANK_LENS.corners} aria-hidden="true" />
            </button>
            <button type="button" className={BANK_LENS.pick} onClick={props.on.useScanned}>
                <PhoneGlyph name="bank/image" />
                {own.scanPick}
            </button>
            {lens.hasZoom === true ? <span className={BANK_LENS.zoom} aria-hidden="true" /> : null}
            <span className={BANK_LENS.sides}>
                {lens.sides.map((glyph) => (
                    <button key={glyph} type="button" className={BANK_LENS.side} onClick={() => props.on.act("myQr")}>
                        <PhoneGlyph name={glyph} />
                        {own.scanMine}
                    </button>
                ))}
            </span>
        </Fragment>
    )
}
