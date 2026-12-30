"use client"

import { useTranslations } from "next-intl"
import type { BankOwnWords } from "@/modules/types"

/** The words BIDV writes its own way and the ones only it has. */
export const useBankBidvOwnWords = (): BankOwnWords => {
    const t = useTranslations("phones.bank.own.bidv")
    return {
        words: {
            title_scan: t("words.title_scan"),
            title_form: t("words.title_form"),
            title_confirm: t("words.title_confirm"),
            greeting: t("words.greeting"),
            method: t("words.method"),
            methodValue: t("words.methodValue"),
            fee: t("words.fee"),
            reviewInfo: t("words.reviewInfo"),
            reference: t("words.reference"),
            tabAll: t("words.tabAll"),
            cardService: t("words.cardService"),
            sourceShort: t("words.sourceShort"),
            balanceShort: t("words.balanceShort"),
            bankHint: t("words.bankHint"),
            numberHint: t("words.numberHint"),
            amountName: t("words.amountName"),
            categoryName: t("words.categoryName"),
            category_food: t("words.category_food"),
            category_snack: t("words.category_snack"),
            category_clothes: t("words.category_clothes"),
            category_other: t("words.category_other"),
            payeeAccount: t("words.payeeAccount"),
            payeeName: t("words.payeeName"),
            payeeBank: t("words.payeeBank"),
            debit: t("words.debit"),
            bookTitle: t("words.bookTitle"),
            filter: t("words.filter"),
            txCode: t("words.txCode"),
            txSum: t("words.txSum"),
            report: t("words.report"),
            scanHelp: t("words.scanHelp"),
            scanPick: t("words.scanPick"),
            scanMine: t("words.scanMine"),
        },
        acts: {
            gift: t("acts.gift"),
            scan: t("acts.scan"),
            places: t("acts.places"),
            products: t("acts.products"),
            settings: t("acts.settings"),
        },
    }
}
