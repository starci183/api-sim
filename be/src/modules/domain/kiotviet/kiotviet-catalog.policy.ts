/** What the store sells and is: products, stock, categories, branches, staff, bank accounts and settings. Read only. */
import type {
    SimulationContext,
    SimulationRequest,
    SimulationResponse,
    SimulationRoute,
} from "@modules/platform/simulation-vendor"
import type { KiotVietProduct, KiotVietStore } from "./kiotviet.contracts"
import { kiotvietMissing, kiotvietOk } from "./kiotviet-answer.policy"
import { listOf, pageOf, type KiotVietRow } from "./kiotviet-page.policy"
import { kiotvietRoute } from "./kiotviet-route.policy"
import { branchView, productView } from "./kiotviet-view.mapper"
import { kiotvietTime } from "./kiotviet-words.policy"

type Context = SimulationContext<KiotVietStore>

const products = ({ query }: SimulationRequest, { state }: Context): SimulationResponse => {
    const name = query.get("name")?.toLocaleLowerCase("vi") ?? ""
    const category = query.get("categoryId")
    const rows = state.products
        .filter((each) => each.name.toLocaleLowerCase("vi").includes(name))
        .filter((each) => !category || each.categoryId === category)
        // every product of the simulator is on sale
        .filter(() => query.get("isActive")?.toLowerCase() !== "false")
        .map((each) => productView(state, each))
    return kiotvietOk({ removeId: [], ...pageOf(rows, query) })
}

const product = (context: Context, found: KiotVietProduct | undefined): SimulationResponse =>
    found ? kiotvietOk(productView(context.state, found)) : kiotvietMissing("The product")

const onHands = ({ query }: SimulationRequest, { state }: Context): SimulationResponse => {
    const branches = listOf(query, "branchIds")
    const rows = state.products.map((each) => ({
        id: Number(each.id),
        code: each.code,
        createdDate: kiotvietTime(each.createdDate),
        modifiedDate: kiotvietTime(each.modifiedDate),
        inventories: each.stock
            .filter((stock) => branches.length === 0 || branches.includes(stock.branchId))
            .map((stock) => ({ branchId: Number(stock.branchId), onhand: stock.onHand, reserved: stock.reserved })),
    }))
    return kiotvietOk(pageOf(rows, query))
}

const categories = ({ query }: SimulationRequest, { state }: Context): SimulationResponse => {
    // a category of the simulator is as old as the store
    const at = kiotvietTime(state.branches[0]?.createdDate ?? "1970-01-01T00:00:00Z")
    const rows = state.categories.map((each) => ({
        categoryId: Number(each.id),
        parentId: null,
        categoryName: each.name,
        retailerId: state.retailerId,
        hasChild: false,
        modifiedDate: at,
        createdDate: at,
        children: [],
    }))
    return kiotvietOk(pageOf(rows, query))
}

const branches = ({ query }: SimulationRequest, { state, now }: Context): SimulationResponse => {
    const wanted = listOf(query, "status")
    // only the active ones unless asked
    const statuses = wanted.length > 0 ? wanted : ["1"]
    const rows = state.branches
        .filter((each) => statuses.includes(String(each.status)))
        .map((each) => branchView(state, each))
    return kiotvietOk({ removedIds: [], ...pageOf(rows, query), timestamp: kiotvietTime(now().toISOString()) })
}

const users = ({ query }: SimulationRequest, { state }: Context): SimulationResponse => {
    const rows: Array<KiotVietRow> = state.users.map((each) => ({
        id: Number(each.id),
        userName: each.userName,
        givenName: each.name,
        address: "",
        mobilePhone: each.phone,
        email: `${each.userName}@example.test`,
        description: "",
        retailerId: state.retailerId,
        birthDate: null,
        createdDate: kiotvietTime(each.createdDate),
    }))
    return kiotvietOk(pageOf(rows, query))
}

const bankAccounts = ({ query }: SimulationRequest, { state }: Context): SimulationResponse => {
    const rows = state.bankAccounts.map((each) => ({
        id: Number(each.id),
        bankName: each.bankName,
        accountNumber: each.accountNumber,
        description: "",
        retailerId: state.retailerId,
        modifiedDate: kiotvietTime(each.createdDate),
        createdDate: kiotvietTime(each.createdDate),
    }))
    return kiotvietOk(pageOf(rows, query))
}

const settings = (_request: SimulationRequest, context: Context): SimulationResponse =>
    kiotvietOk({
        ManagerCustomerByBranch: false,
        AllowOrderWhenOutStock: context.settings.values.allowOrders === "true",
        AllowSellWhenOrderOutStock: true,
        AllowSellWhenOutStock: true,
    })

/** The read-only routes. */
export const KIOTVIET_CATALOG_ROUTES: ReadonlyArray<SimulationRoute<KiotVietStore>> = [
    kiotvietRoute("GET", "/branches", branches),
    kiotvietRoute("GET", "/products", products),
    kiotvietRoute("GET", "/products/code/:code", (request, context) =>
        product(
            context,
            context.state.products.find((each) => each.code === request.params.code),
        ),
    ),
    kiotvietRoute("GET", "/products/:id", (request, context) =>
        product(
            context,
            context.state.products.find((each) => each.id === request.params.id),
        ),
    ),
    kiotvietRoute("GET", "/productOnHands", onHands),
    kiotvietRoute("GET", "/categories", categories),
    kiotvietRoute("GET", "/users", users),
    kiotvietRoute("GET", "/BankAccounts", bankAccounts),
    kiotvietRoute("GET", "/settings", settings),
]
