import { Avatar, Button, Cluster, Fragment, ListBox, Section, Stack } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { BankPicker } from "@/components/composites/BankPicker"
import type { BankChoice, BankId, CastPerson, QuickAct } from "@/modules/types"
import "./bank-picker.fragment.css"

/** The names of the two lists, and of the way to everything else. */
export interface PreviewCastWords {
    readonly cast: string
    readonly quick: string
    readonly other: string
}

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

/** One person as a line of the list. */
const personItem = (person: CastPerson) => ({
    id: person.id,
    label: person.name,
    ...(person.role === undefined ? {} : { description: person.role }),
    leading: (
        <Avatar
            name={person.name}
            {...(person.picture === undefined ? {} : { src: person.picture })}
            tone={person.tone}
            isDecorative
        />
    ),
})

const People = ({ props, on }: PreviewCastBaseProps): ReactElement => (
    <Section title={props.words.cast}>
        <ListBox
            label={props.words.cast}
            inset="panel"
            selectionMode="single"
            selectionIndicator="none"
            isLoading={props.isLoading}
            items={props.people.map((person) => personItem(person))}
            selectedIds={props.playedId === "" ? [] : [props.playedId]}
            onSelectionChange={([id]) => (id === undefined ? undefined : on.play(id))}
        />
    </Section>
)

const Quick = ({ props, on }: PreviewCastBaseProps): ReactElement => (
    <Section title={props.words.quick}>
        <Stack gap="inline" align="start">
            {props.quick.map((act) => (
                <Button key={act.id} isDisabled={props.isPending} onPress={() => on.send(act)}>
                    {act.label}
                </Button>
            ))}
        </Stack>
    </Section>
)

/** Who is played, what they send with one press, and the way to what the phone cannot do. */
export const PreviewCastBase = (props: PreviewCastBaseProps): ReactElement => (
    <Stack gap="section" align="stretch">
        {props.props.hasPeople ? <People {...props} /> : null}
        {props.props.choice === undefined ? null : (
            <Fragment reason="external: the logos of the banks">
                <BankPicker view={props.props.choice} on={{ choose: props.on.chooseBank }} />
            </Fragment>
        )}
        {props.props.quick.length === 0 ? null : <Quick {...props} />}
        {props.props.hasOther ? (
            <Cluster gap="inline">
                <Button onPress={props.on.openOther}>{props.props.words.other}</Button>
            </Cluster>
        ) : null}
    </Stack>
)
