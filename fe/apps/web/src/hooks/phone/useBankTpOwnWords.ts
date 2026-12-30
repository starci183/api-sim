"use client"

import { useTranslations } from "next-intl"
import type { BankOwnWords } from "@/modules/types"

/** The words TPBank writes its own way and the ones only it has. */
export const useBankTpOwnWords = (): BankOwnWords => {
    const t = useTranslations("phones.bank.own.tpbank")
    return {
        words: {
            title_scan: t("words.title_scan"),
            title_confirm: t("words.title_confirm"),
            title_history: t("words.title_history"),
            title_detail: t("words.title_detail"),
            hidden: t("words.hidden"),
            round_send: t("words.round_send"),
            round_history: t("words.round_history"),
            round_qr: t("words.round_qr"),
            round_more: t("words.round_more"),
            grid_bill: t("words.grid_bill"),
            grid_topup: t("words.grid_topup"),
            grid_card: t("words.grid_card"),
            grid_save: t("words.grid_save"),
            grid_special: t("words.grid_special"),
            grid_gift: t("words.grid_gift"),
            grid_loan: t("words.grid_loan"),
            grid_lookup: t("words.grid_lookup"),
            bar_home: t("words.bar_home"),
            bar_market: t("words.bar_market"),
            bar_scan: t("words.bar_scan"),
            bar_services: t("words.bar_services"),
            bar_me: t("words.bar_me"),
            chatTitle: t("words.chatTitle"),
            classic: t("words.classic"),
            pill_same: t("words.pill_same"),
            pill_other: t("words.pill_other"),
            pill_mine: t("words.pill_mine"),
            pill_paste: t("words.pill_paste"),
            findSaved: t("words.findSaved"),
            recent: t("words.recent"),
            scheduled: t("words.scheduled"),
            saved: t("words.saved"),
            newTitle: t("words.newTitle"),
            newHelp: t("words.newHelp"),
            sentWord: t("words.sentWord"),
            write: t("words.write"),
            keyNext: t("words.keyNext"),
            fromWord: t("words.fromWord"),
            fee: t("words.fee"),
            feeValue: t("words.feeValue"),
            confirm: t("words.confirm"),
            scanHelp: t("words.scanHelp"),
            scanPick: t("words.scanPick"),
            scanMine: t("words.scanMine"),
        },
    }
}
