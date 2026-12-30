import { Button, Heading, Page, Section, Stack, SurfaceCard, Text, type ListRowData } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { ConsentButtons, type ConsentButtonsWords } from "@/components/composites/ConsentButtons"
import { ConsentTicks, type ConsentOption, type ConsentTicksWords } from "@/components/composites/ConsentTicks"
import { ConsentNotice, type ConsentNoticeWords } from "@/components/composites/ConsentNotice"
import {
    ProfileDialog,
    type ProfileColorOption,
    type ProfileDialogForm,
    type ProfileDialogWords,
} from "@/components/composites/ProfileDialog"
import { SiteBrand } from "@/components/composites/SiteBrand"
import { VendorLogo } from "@/components/leaves/VendorLogo"
import type { ConsentVendorId } from "@/modules/types"

/** The words of the card. */
export interface ConsentCardWords
    extends ProfileDialogWords, ConsentTicksWords, ConsentButtonsWords, ConsentNoticeWords {
    readonly brand: string
    readonly eyebrow: string
    readonly question: string
    readonly questionPick: string
    readonly playing: string
    readonly change: string
    readonly people: string
    readonly create: string
    readonly accountTitle: string
    readonly note: string
    readonly failedTitle: string
    readonly unusableTitle: string
}

/** The arrangements of the card: the request, the choice of a person, and nothing to answer. */
export type ConsentCardShape = "request" | "picking" | "unusable"

/** One person, or the Official Account, as the card names them. */
export interface ConsentFace {
    readonly id: string
    readonly name: string
    readonly detail: string
    /** The token of the avatar's plate. */
    readonly soft: `var(--${string})`
    /** The token of the avatar's letters. */
    readonly ink: `var(--${string})`
}

/** What the card draws. */
export interface ConsentCardView {
    readonly vendor: ConsentVendorId
    readonly words: ConsentCardWords
    readonly isLoading: boolean
    /** Why nothing can be answered: the server, or the request itself. */
    readonly cause: "server" | "request"
    /** The app that asks: its host, its client id line and where the answer goes. */
    readonly appName: string
    readonly clientLine: string
    readonly replyLine: string
    /** The person who answers; nothing at a vendor that grants an account. */
    readonly person: ConsentFace | undefined
    readonly account: ConsentFace | undefined
    readonly people: ReadonlyArray<ConsentFace>
    readonly pages: ReadonlyArray<ConsentOption>
    readonly pageIds: ReadonlyArray<string>
    readonly scopes: ReadonlyArray<ConsentOption>
    readonly grantedScopes: ReadonlyArray<string>
    readonly isOffline: boolean
    /** False while nothing is ticked, or nothing can be answered yet. */
    readonly canAllow: boolean
    readonly sending: "allow" | "deny" | null
    readonly isSendFailed: boolean
    readonly logHref: string
    readonly form: ProfileDialogForm | null
    readonly colorOptions: ReadonlyArray<ProfileColorOption>
    readonly isPending: boolean
    /** On a phone the dialog's buttons stack, the primary one first. */
    readonly isPhone: boolean
    readonly problem: string
}

/** What the card reports. */
export interface ConsentCardActions {
    readonly allow: () => void
    readonly deny: () => void
    readonly retry: () => void
    readonly changePerson: () => void
    readonly pick: (id: string) => void
    readonly create: () => void
    readonly grantPages: (ids: ReadonlyArray<string>) => void
    readonly grantScopes: (scopes: ReadonlyArray<string>) => void
    readonly change: (key: string, value: string) => void
    readonly save: () => void
    readonly close: () => void
}

/** Props for {@link ConsentCardBase}. */
export type ConsentCardBaseProps = {
    readonly shape: ConsentCardShape
    readonly props: ConsentCardView
    readonly on: ConsentCardActions
}

type PartProps = Omit<ConsentCardBaseProps, "shape">

const faceRow = (face: ConsentFace): ListRowData => ({
    id: face.id,
    title: face.name,
    description: face.detail,
    leading: { avatar: { name: face.name, seed: face.id, tone: { soft: face.soft, ink: face.ink } } },
})

/** The shape of the person's row while the request is read. */
const WAITING_FACE: ConsentFace = {
    id: "waiting",
    name: "",
    detail: "",
    soft: "var(--color-blue-100)",
    ink: "var(--color-blue-800)",
}

const AppAsking = ({ props }: PartProps): ReactElement => (
    <Stack gap="identity">
        <Text isStrong isLoading={props.isLoading}>
            {props.appName}
        </Text>
        <Text role="caption" tone="muted" mono isLoading={props.isLoading}>
            {props.clientLine}
        </Text>
        <Text role="caption" tone="muted" mono isLoading={props.isLoading}>
            {props.replyLine}
        </Text>
    </Stack>
)

const Who = ({ props, on }: PartProps): ReactElement => {
    if (props.account !== undefined) {
        return <Section kind="list" title={props.words.accountTitle} items={[faceRow(props.account)]} empty="" />
    }
    const change = {
        label: props.words.change,
        press: on.changePerson,
        variant: "border",
        isDisabled: props.sending !== null,
    } as const
    return (
        <Section
            kind="list"
            title={props.words.playing}
            isLoading={props.isLoading}
            items={[{ ...faceRow(props.person ?? WAITING_FACE), action: change }]}
            empty=""
        />
    )
}

const Request = ({ props, on }: PartProps): ReactElement => (
    <>
        <AppAsking props={props} on={on} />
        <Who props={props} on={on} />
        <ConsentTicks
            words={props.words}
            isFixed={props.vendor === "zalo"}
            pages={props.pages}
            pageIds={props.pageIds}
            scopes={props.scopes}
            grantedScopes={props.grantedScopes}
            isOffline={props.isOffline}
            isDisabled={props.sending !== null}
            isLoading={props.isLoading}
            onPages={on.grantPages}
            onScopes={on.grantScopes}
        />
        <ConsentButtons
            words={props.words}
            sending={props.sending}
            isSendFailed={props.isSendFailed}
            canAllow={props.canAllow}
            canDeny={!props.isLoading}
            onAllow={on.allow}
            onDeny={on.deny}
        />
        <Text role="caption" tone="muted">
            {props.words.note}
        </Text>
    </>
)

const Picking = ({ props, on }: PartProps): ReactElement => (
    <>
        <AppAsking props={props} on={on} />
        <Stack gap="section">
            <Section
                kind="list"
                ariaLabel={props.words.people}
                items={props.people.map((face) => ({ ...faceRow(face), onPress: () => on.pick(face.id) }))}
                empty={props.words.people}
            />
            <Button variant="border" width="fill" onPress={on.create}>
                {props.words.create}
            </Button>
        </Stack>
        <Text role="caption" tone="muted">
            {props.words.note}
        </Text>
    </>
)

const Body = ({ shape, props, on }: ConsentCardBaseProps): ReactElement => {
    switch (shape) {
        case "request":
            return <Request props={props} on={on} />
        case "picking":
            return <Picking props={props} on={on} />
        case "unusable":
            return <ConsentNotice words={props.words} cause={props.cause} logHref={props.logHref} onRetry={on.retry} />
    }
}

const titleOf = ({ shape, props }: ConsentCardBaseProps): string => {
    switch (shape) {
        case "request":
            return props.words.question
        case "picking":
            return props.words.questionPick
        case "unusable":
            return props.cause === "server" ? props.words.failedTitle : props.words.unusableTitle
    }
}

/** The permission card of every vendor: who asks, who answers, what they hand over, and the answer. */
export const ConsentCardBase = (props: ConsentCardBaseProps): ReactElement => (
    <Page measure="narrow">
        <Stack gap="row" align="center">
            <SiteBrand name={props.props.words.brand} />
            <SurfaceCard measure="narrow" ariaLabel={props.props.words.eyebrow}>
                <Stack gap="section">
                    <Stack gap="inline">
                        <Text
                            role="caption"
                            tone="muted"
                            startContent={<VendorLogo vendor={props.props.vendor} size={16} />}
                        >
                            {props.props.words.eyebrow}
                        </Text>
                        <Heading level={1} isLoading={props.props.isLoading}>
                            {titleOf(props)}
                        </Heading>
                    </Stack>
                    <Body shape={props.shape} props={props.props} on={props.on} />
                </Stack>
            </SurfaceCard>
            <ProfileDialog
                form={props.props.form}
                words={props.props.words}
                colorOptions={props.props.colorOptions}
                isPending={props.props.isPending}
                isPhone={props.props.isPhone}
                problem={props.props.problem}
                onChange={props.on.change}
                onSave={props.on.save}
                onClose={props.on.close}
            />
        </Stack>
    </Page>
)
