import { operatorsOf } from "./operators.policy"

describe("SIM_OPERATORS", () => {
    it.each([
        ["nobody when it is not set", undefined, []],
        ["nobody when it is empty", " ", []],
        ["the accounts it names", "one, two,", ["one", "two"]],
        ["everybody on a shared installation", " everyone ", "everyone"],
        ["no more than the accounts where the word is one of several", "one,everyone", ["one", "everyone"]],
    ])("means %s", (_case, value, operators) => {
        expect(operatorsOf(value)).toEqual(operators)
    })
})
