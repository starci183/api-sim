/**
 * The two calls a small app makes to the simulated vendors, as an example of the side under test: answering a customer
 * on a Page and sending a sales voucher to the books. In your own tests your app makes these calls, not the test.
 */
/** What these calls read of a shop of `api-sim-test.ts`. */
interface SimShop {
    connection(vendor: string): Promise<{ origin: string; settings: Record<string, string> }>
    data(vendor: string): Promise<unknown>
    act(vendor: string, action: string, input: object): Promise<unknown>
}

/** The part of a Meta conversation an app answers to. */
interface MetaData {
    readonly conversations: ReadonlyArray<{ readonly scopedId: string }>
}

/** The answer of the MISA token call. */
interface MisaToken {
    readonly Data: { readonly access_token: string }
}

/** Your app answers the customer on the Page, as it would after the webhook. */
export const answerOnPage = async (shop: SimShop, message: string): Promise<void> => {
    const { origin, settings } = await shop.connection("meta")
    const { conversations } = (await shop.data("meta")) as MetaData
    await fetch(`${origin}/me/messages`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
            access_token: settings.pageToken,
            recipient: { id: conversations.at(-1)?.scopedId },
            message: { text: message },
        }),
    })
}

/** Your app sends one sales voucher request to the books. */
export const sendVoucher = async (shop: SimShop, number: string, amount: number): Promise<void> => {
    const { origin, settings } = await shop.connection("misa")
    const clientid = settings.clientId ?? ""
    const call = async (path: string, headers: Record<string, string>, body: object): Promise<unknown> => {
        const answer = await fetch(`${origin}/apis/amiskt/v1/${path}`, {
            method: "POST",
            headers: { clientid, "content-type": "application/json", ...headers },
            body: JSON.stringify(body),
        })
        return answer.json()
    }
    const signIn = { access_code: settings.accessCode, org_company_code: "demoshop" }
    const { Data } = (await call("token", {}, signIn)) as MisaToken
    const voucher = {
        voucher_type: 13,
        reftype: 3530,
        org_refid: number,
        org_refno: number,
        branch_id: "a1d4e7c2-0b95-4f31-8c6a-2e9f70b13d55",
        account_object_id: "0f2b6c1e-6f0a-4c7d-9a1b-5d9c2e7b4a10",
        account_object_code: "KH0001",
        account_object_name: "A customer",
        is_sale_with_outward: true,
        refdate: "2026-01-15",
        posted_date: "2026-01-15",
        total_sale_amount: amount,
        total_sale_amount_oc: amount,
        total_discount_amount: 0,
        total_discount_amount_oc: 0,
        total_vat_amount: 0,
        total_vat_amount_oc: 0,
        total_amount: amount,
        total_amount_oc: amount,
        detail: [{ sort_order: 1, inventory_item_code: "LY01", quantity: 1, unit_price: amount, amount }],
    }
    await call(
        "save",
        { "x-misa-accesstoken": Data.access_token },
        { org_company_code: "demoshop", voucher: [voucher] },
    )
}

/** Your app posts on the Page and then comments under its own post. */
export const postOnPage = async (shop: SimShop, post: string, comment: string): Promise<string> => {
    const { origin, settings } = await shop.connection("meta")
    const call = async (path: string, message: string): Promise<{ id: string }> => {
        const answer = await fetch(`${origin}${path}`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ access_token: settings.pageToken, message }),
        })
        return (await answer.json()) as { id: string }
    }
    const { id } = await call("/me/feed", post)
    await call(`/${id}/comments`, comment)
    return id
}

/** Your app signs in at Zalo once, as the owner of the account allows it, and answers the customer who last wrote. */
export const answerOnZalo = async (shop: SimShop, message: string): Promise<void> => {
    const { origin, settings } = await shop.connection("zalo")
    const appId = settings.appId ?? ""
    const asked = new URLSearchParams({ app_id: appId, redirect_uri: "http://127.0.0.1/zalo" })
    const page = await fetch(`${origin}/v4/oa/permission?${asked.toString()}`, { redirect: "manual" })
    const requestId = new URL(page.headers.get("location") ?? "").searchParams.get("request")
    const { redirectTo } = (await shop.act("zalo", "sign-in", { requestId, allow: true })) as { redirectTo: string }
    const code = new URL(redirectTo).searchParams.get("code") ?? ""
    const exchanged = await fetch(`${origin}/v4/oa/access_token`, {
        method: "POST",
        headers: { secret_key: settings.appSecret ?? "", "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ code, app_id: appId, grant_type: "authorization_code" }).toString(),
    })
    const { access_token } = (await exchanged.json()) as { access_token: string }
    const { conversations } = (await shop.data("zalo")) as { conversations: Array<{ userId: string }> }
    await fetch(`${origin}/v3.0/oa/message/cs`, {
        method: "POST",
        headers: { access_token, "content-type": "application/json" },
        body: JSON.stringify({ recipient: { user_id: conversations.at(-1)?.userId }, message: { text: message } }),
    })
}
