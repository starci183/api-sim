import { SEED_NAMES, type SimulationProfile } from "@modules/platform/simulation-vendor"
import { simulationInputError } from "./simulation-input.mapper"
import type { ProfileInput } from "./simulation-runtime.contracts"

/** The colours of an avatar. */
export const PROFILE_COLORS: ReadonlyArray<string> = [
    "red",
    "orange",
    "amber",
    "green",
    "teal",
    "blue",
    "violet",
    "pink",
]

const LOCAL_PART = /^[a-z0-9][a-z0-9._+-]{0,39}$/
const PHONE = /^84\d{8,10}$/
const NAME_MAX = 60

/** The most people of one account, where each person has their own. */
export const PROFILES_PER_PERSON_MAX = 20

/** The people every fresh simulator starts with; all invented. */
export const SEED_PROFILES: ReadonlyArray<SimulationProfile> = [
    { id: "p-an", name: SEED_NAMES["p-an"], email: "an@example.test", phone: "84900000001", color: "teal" },
    { id: "p-binh", name: SEED_NAMES["p-binh"], email: "binh@example.test", phone: "84900000002", color: "blue" },
    { id: "p-chi", name: SEED_NAMES["p-chi"], email: "chi@example.test", phone: "84900000003", color: "violet" },
    { id: "p-dung", name: SEED_NAMES["p-dung"], email: "dung@example.test", phone: "84900000004", color: "orange" },
    { id: "p-em", name: SEED_NAMES["p-em"], email: "em@example.test", phone: "84900000005", color: "pink" },
]

const nameOf = (value: string): string => {
    const name = value.trim()
    if (name.length < 1 || name.length > NAME_MAX)
        throw simulationInputError(`The name must have 1 to ${NAME_MAX} characters.`)
    return name
}

const localPartOf = (value: string): string => value.trim().toLowerCase().split("@")[0] ?? ""

/** True for a text the email of a person can be made from. */
export const isEmailName = (value: string): boolean => LOCAL_PART.test(localPartOf(value))

/** Only the part before `@` is kept: every address is at `example.test`. */
const emailOf = (value: string): string => {
    const local = localPartOf(value)
    if (!LOCAL_PART.test(local)) throw simulationInputError("The email name may hold letters, digits and . _ + - only.")
    return `${local}@example.test`
}

const digitsOf = (value: string): string => value.replaceAll(/[\s.+()-]/g, "").replace(/^0/, "84")

/** True for a Vietnamese number in any of the ways people write it. */
export const isPhone = (value: string): boolean => PHONE.test(digitsOf(value))

/** The digits of a Vietnamese number, `84` first; another number is refused. */
export const phoneOf = (value: string): string => {
    const digits = digitsOf(value)
    if (!PHONE.test(digits))
        throw simulationInputError("The phone number must be a Vietnamese number such as 84900000001.")
    return digits
}

const colorOf = (value: string): string => {
    if (!PROFILE_COLORS.includes(value))
        throw simulationInputError(`The colour must be one of: ${PROFILE_COLORS.join(", ")}.`)
    return value
}

/** The profile after `input`: a given field is checked and replaced, a missing one stays, and so does whose it is. */
export const withInput = (current: SimulationProfile, input: ProfileInput): SimulationProfile => ({
    ...current,
    name: input.name === undefined ? current.name : nameOf(input.name),
    email: input.email === undefined ? current.email : emailOf(input.email),
    phone: input.phone === undefined ? current.phone : phoneOf(input.phone),
    color: input.color === undefined ? current.color : colorOf(input.color),
})

/** A new profile: the name is required, the rest is made up from the id's `digits`. */
export const newProfile = (id: string, digits: number, input: ProfileInput): SimulationProfile =>
    withInput(
        {
            id,
            name: nameOf(input.name ?? ""),
            email: `user${digits}@example.test`,
            phone: `849${String(digits).padStart(8, "0")}`,
            color: PROFILE_COLORS[digits % PROFILE_COLORS.length] ?? "teal",
        },
        input,
    )
