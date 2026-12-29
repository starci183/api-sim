import { Test } from "@nestjs/testing"
import { fakeIds } from "@starci/jest-preset"
import { IDS } from "@modules/platform/ids"
import { RandomHexService } from "./random-hex.service"

const build = async () => {
    const ids = fakeIds("abcd01")
    const moduleRef = await Test.createTestingModule({
        providers: [RandomHexService, { provide: IDS, useValue: ids }],
    }).compile()
    return moduleRef.get(RandomHexService)
}

describe("RandomHexService", () => {
    it("joins the hex characters of as many ids as it needs, to the exact length", async () => {
        const hex = await build()

        expect(hex.of(40)).toBe("00abcd01000040008000000000000001" + "00abcd01")
    })
})
