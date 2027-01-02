import { Avatar, Button, Cluster, Section, Select, Stack, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { BankChoice, BankId, CastPerson, QuickAct } from "@/modules/types"

/** The names of the two lists, and of the way to everything else. */
export interface PreviewCastWords {
    readonly cast: string
    readonly quick: string
    readonly other: string
}

/** The two halves: who is played, and what they send with one press. */
export type PreviewCastPart = "people" | "quick"

/** What stands beside the phone on the side of the person. */
export interface PreviewCastView {
    readonly words: PreviewCastWords
    readonly people: ReadonlyArray<CastPerson>
    readonly playedId: string
    readonly isLoading: boolean
    readonly quick: ReadonlyArray<QuickAct>
    /** One thing is on its way: the next press waits for it. */
    readonly isPending: boolean
    /** The bank the played person pays with, where the vendor asks for one. */
    readonly choice: BankChoice | undefined
    readonly hasPeople: boolean
    /** Whether there is a form of everything else behind a button; beside a desk the form stands open. */
    readonly hasOther: boolean
    /** The half that is drawn; both when undefined. */
    readonly part: PreviewCastPart | undefined
}

/** What it reports. */
export interface PreviewCastActions {
    readonly play: (id: string) => void
    readonly send: (act: QuickAct) => void
    readonly openOther: () => void
    readonly chooseBank: (id: BankId) => void
}

/** Props for {@link PreviewCastBase}. */
export type PreviewCastBaseProps = { readonly props: PreviewCastView; readonly on: PreviewCastActions }

type DiscProps = PreviewCastBaseProps & { readonly person: CastPerson }

/** One person as a disc with a short name under it; the played one is ringed. */
const Disc = ({ person, props, on }: DiscProps): ReactElement => (
    <Stack gap="identity" align="center">
        <Avatar
            name={person.name}
            tone={person.tone}
            {...(person.picture === undefined ? {} : { src: person.picture })}
            isCurrent={person.id === props.playedId}
            isLoading={props.isLoading}
            onPress={() => on.play(person.id)}
        />
        <Text role="caption" tone={person.id === props.playedId ? "default" : "muted"} isLoading={props.isLoading}>
            {person.shortName}
        </Text>
    </Stack>
)

const People = (part: PreviewCastBaseProps): ReactElement => (
    <Section title={part.props.words.cast}>
        <Cluster gap="inline" justify="between" label={part.props.words.cast}>
            {part.props.people.map((person) => (
                <Disc key={person.id} person={person} {...part} />
            ))}
        </Cluster>
    </Section>
)

/** Whose bank, and what is done when another is picked. */
interface BankProps {
    readonly choice: BankChoice
    readonly onChoose: (id: BankId) => void
}

/** Whose bank, beside one field that holds it. */
const Bank = ({ choice, onChoose }: BankProps): ReactElement => (
    <Cluster gap="row" justify="between">
        <Text role="caption" tone="muted">
            {choice.title}
        </Text>
        <Select
            label={choice.title}
            isLabelHidden
            options={choice.banks.map((bank) => ({ id: bank.id, label: bank.name }))}
            value={choice.chosen}
            onValueChange={(next) => {
                const bank = choice.banks.find((each) => each.id === next)
                if (bank !== undefined) onChoose(bank.id)
            }}
        />
    </Cluster>
)

const Quick = ({ props, on }: PreviewCastBaseProps): ReactElement => (
    <Section
        title={props.words.quick}
        action={props.hasOther ? <Button onPress={on.openOther}>{props.words.other}</Button> : null}
    >
        <Stack gap="inline" align="stretch">
            {props.quick.map((act) => (
                <Button key={act.id} isDisabled={props.isPending} onPress={() => on.send(act)}>
                    {act.label}
                </Button>
            ))}
        </Stack>
    </Section>
)

/** Who is played, with which bank, and what they send with one press. */
export const PreviewCastBase = (props: PreviewCastBaseProps): ReactElement | null => {
    const { choice, hasOther, quick, part } = props.props
    const hasPeople = props.props.hasPeople && part !== "quick"
    const hasQuick = (quick.length > 0 || hasOther) && part !== "people"
    if (!hasPeople && !hasQuick) return null
    return (
        <Stack gap="section" align="stretch">
            {hasPeople ? (
                <Stack gap="row">
                    <People {...props} />
                    {choice === undefined ? null : <Bank choice={choice} onChoose={props.on.chooseBank} />}
                </Stack>
            ) : null}
            {hasQuick ? <Quick {...props} /> : null}
        </Stack>
    )
}
