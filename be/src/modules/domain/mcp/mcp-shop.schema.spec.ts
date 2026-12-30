import { mcpCreateShopInput, mcpLoadWorldInput, mcpShopIdInput, mcpUpdateShopInput } from "./mcp-shop.schema"

const takesNew = (value: unknown): boolean => mcpCreateShopInput.safeParse(value).success
const takesChange = (value: unknown): boolean => mcpUpdateShopInput.safeParse(value).success

describe("the MCP tool inputs about shops", () => {
    it("take a new shop with what it shows at a vendor, and its fields by the vendor's own keys", () => {
        const places = { kiosk: { name: "Shop", followers: 12, fields: { code: "a1" } } }

        expect(takesNew({ name: "Shop" })).toBe(true)
        expect(takesNew({ name: "Shop", places })).toBe(true)
        expect(takesNew({ places })).toBe(false)
    })

    it("refuse a field no vendor has, the old keys of a shop and too many entries", () => {
        const fields = Object.fromEntries(Array.from({ length: 41 }, (_, index) => [`k${index}`, "v"]))
        const bankAccounts = Array.from({ length: 6 }, () => ({ bank: "MBBank", number: "190000001" }))

        const old = mcpUpdateShopInput.safeParse({ shop: "second", zalo: { greeting: "Hello" } })

        expect(old.error?.issues).toMatchObject([{ code: "unrecognized_keys", keys: ["zalo"] }])
        expect(takesChange({ shop: "second", places: { kiosk: { colour: "red" } } })).toBe(false)
        expect(takesChange({ shop: "second", places: { kiosk: { handle: "shop" } } })).toBe(false)
        expect(takesChange({ shop: "second", places: { kiosk: { fields } } })).toBe(false)
        expect(takesChange({ shop: "second", bankAccounts })).toBe(false)
        expect(takesChange({ shop: "second", bankAccounts: bankAccounts.slice(1) })).toBe(true)
    })

    it("name the shop to delete, and let a world file through whole for the service to check", () => {
        const world = { apiSimWorld: 1, shops: [{ id: "second" }] }

        expect(mcpShopIdInput.safeParse({}).success).toBe(false)
        expect(mcpLoadWorldInput.safeParse({ world }).data?.world).toEqual(world)
        expect(mcpLoadWorldInput.safeParse({ world: { shops: [] } }).success).toBe(false)
    })
})
