import { z } from "zod"
import type { MisaEntryRecord, MisaLine, MisaRequestRecord, MisaStateData } from "@/modules/types"

const TEXT = z.string().catch("")
const NUMBER = z.number().catch(0)

const LINE = z.looseObject({
    inventory_item_code: TEXT,
    description: TEXT,
    unit_name: TEXT,
    quantity: NUMBER,
    unit_price: NUMBER,
    amount: NUMBER,
})

const VOUCHER = z.looseObject({
    refdate: TEXT,
    account_object_code: TEXT,
    account_object_name: TEXT,
    account_object_address: TEXT,
    account_object_tax_code: TEXT,
    journal_memo: TEXT,
    currency_id: TEXT,
    total_sale_amount: z.number().optional(),
    total_vat_amount: NUMBER,
    total_amount: z.number().optional(),
    detail: z.array(LINE).catch([]),
})

const ENTRY = z.object({ id: z.string(), name: z.string(), data: z.record(z.string(), z.unknown()) })

const STATE = z.object({
    companyName: TEXT,
    companyCode: TEXT,
    connected: z.boolean(),
    requests: z.array(
        z.object({
            id: z.string(),
            orgRefNo: z.string(),
            voucherType: z.number(),
            status: z.number(),
            refNoFinance: z.string(),
            errorMessage: z.string(),
            createdAt: z.string(),
            voucher: VOUCHER,
        }),
    ),
    objects: z.array(ENTRY),
    items: z.array(ENTRY),
})

type Raw = z.infer<typeof STATE>

const textOf = (value: unknown): string => (typeof value === "string" ? value : "")

const numberOf = (value: unknown): number => (typeof value === "number" ? value : 0)

const entryOf = (entry: Raw["items"][number], code: string): MisaEntryRecord => ({
    id: entry.id,
    name: entry.name,
    code: textOf(entry.data[code]),
    phone: textOf(entry.data.mobile),
    price: numberOf(entry.data.sale_price1),
    unit: textOf(entry.data.unit_name),
})

/** A line takes its name and unit from the catalogue when the app sent the code alone. */
const lineOf = (line: z.infer<typeof LINE>, no: number, items: ReadonlyArray<MisaEntryRecord>): MisaLine => {
    const item = items.find((each) => each.code === line.inventory_item_code)
    return {
        no,
        code: line.inventory_item_code,
        name: item?.name ?? line.description,
        unit: line.unit_name || (item?.unit ?? ""),
        quantity: line.quantity,
        unitPrice: line.unit_price,
        amount: line.amount || line.quantity * line.unit_price,
    }
}

const requestOf = (
    { voucher, ...request }: Raw["requests"][number],
    customers: ReadonlyArray<MisaEntryRecord>,
    items: ReadonlyArray<MisaEntryRecord>,
): MisaRequestRecord => {
    const lines = voucher.detail.map((line, index) => lineOf(line, index + 1, items))
    const goodsTotal = voucher.total_sale_amount ?? lines.reduce((sum, line) => sum + line.amount, 0)
    const customer = customers.find((each) => each.code === voucher.account_object_code)
    return {
        ...request,
        date: voucher.refdate || request.createdAt,
        customerCode: voucher.account_object_code,
        customerName: voucher.account_object_name || (customer?.name ?? ""),
        address: voucher.account_object_address,
        taxCode: voucher.account_object_tax_code,
        memo: voucher.journal_memo,
        currency: voucher.currency_id || "VND",
        goodsTotal,
        vatTotal: voucher.total_vat_amount,
        total: voucher.total_amount ?? goodsTotal + voucher.total_vat_amount,
        lines,
    }
}

/** MISA's books, the newest first; null for data that is not MISA's, or not read yet. */
export const misaStateOf = (data: unknown): MisaStateData | null => {
    const state = STATE.safeParse(data).data
    if (state === undefined) return null
    const items = state.items.map((entry) => entryOf(entry, "inventory_item_code"))
    const customers = state.objects.map((entry) => entryOf(entry, "account_object_code"))
    return {
        companyName: state.companyName,
        companyCode: state.companyCode,
        connected: state.connected,
        requests: state.requests.map((request) => requestOf(request, customers, items)).toReversed(),
        customers: customers.toReversed(),
        items: items.toReversed(),
    }
}
