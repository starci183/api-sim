import {
    CodeBlock,
    DescriptionList,
    Grid,
    Section,
    Stack,
    Tabs,
    Text,
    Timeline,
    type CodeBlockLabels,
} from "@starci/grammar/common"
import type { ReactElement } from "react"
import type { CodeColours, LogDetailView, LogPart } from "@/modules/types"

/** The names of the parts of an open line. */
export interface LogLineWords {
    readonly tries: string
    readonly facts: string
    readonly content: string
}

/** What one open line of the log draws. */
type LogLineProps = {
    readonly words: LogLineWords
    readonly detail: LogDetailView
    /** The side whose text is on show. */
    readonly part: string
    readonly codeLabels: Partial<CodeBlockLabels>
    /** The colours of the texts that have them. */
    readonly colours: CodeColours
    readonly onPart: (part: string) => void
}

/** The words and the line, for the parts that only read them. */
type AccountProps = Pick<LogLineProps, "words" | "detail">

/** Every try of the webhook, the one still to come, and what the list does not show. */
const Tries = ({ words, detail }: AccountProps): ReactElement => (
    <Section title={words.tries} count={detail.tries.filter(({ status }) => status !== "waiting").length}>
        <Timeline
            label={words.tries}
            items={detail.tries.map((each) => ({
                id: each.id,
                title: each.title,
                timeLabel: each.time,
                status: each.status,
                ...(each.about === "" ? {} : { description: each.about }),
            }))}
        />
        {detail.afterTries === "" ? null : (
            <Text role="caption" tone="muted">
                {detail.afterTries}
            </Text>
        )}
    </Section>
)

/** Where the line went and how the vendor behaves; how long it took stands with each try where there are tries. */
const Facts = ({ words, detail }: AccountProps): ReactElement => (
    <Section ariaLabel={words.facts}>
        <DescriptionList
            layout="stacked"
            items={detail.facts
                .filter(({ id }) => id !== "duration" || detail.tries.length === 0)
                .map((fact) =>
                    fact.id === "target" ? { ...fact, description: <Text mono>{fact.description}</Text> } : fact,
                )}
            isDivided={false}
        />
    </Section>
)

type ContentProps = Pick<LogLineProps, "words" | "detail" | "codeLabels" | "colours" | "onPart"> & {
    readonly shown: LogPart
}

/** What was sent or answered, one side at a time. */
const Content = ({ words, detail, shown, codeLabels, colours, onPart }: ContentProps): ReactElement => (
    <Section
        title={words.content}
        {...(detail.parts.length < 2
            ? {}
            : {
                  filter: (
                      <Tabs
                          kind="filter"
                          shape="pill"
                          label={words.content}
                          items={detail.parts.map(({ id, title }) => ({ id, label: title }))}
                          selectedKey={shown.id}
                          onSelect={onPart}
                      />
                  ),
              })}
    >
        <Stack gap="inline">
            {shown.blocks.map((block) => {
                const tokens = colours[block.code]
                return (
                    <CodeBlock
                        key={block.id}
                        title={block.title}
                        code={block.code}
                        labels={codeLabels}
                        maxLines={20}
                        lineNumbers={false}
                        {...(tokens === undefined ? {} : { tokens })}
                    />
                )
            })}
        </Stack>
    </Section>
)

/** One open line of the log: every try and where it went, beside what was sent and answered. */
export const LogLine = (props: LogLineProps): ReactElement => {
    const { detail } = props
    const shown = detail.parts.find(({ id }) => id === props.part) ?? detail.parts[0]
    const account = (
        <Stack gap="section">
            {detail.tries.length === 0 ? null : <Tries words={props.words} detail={detail} />}
            <Facts words={props.words} detail={detail} />
        </Stack>
    )
    if (shown === undefined) return account
    return (
        <Grid
            kind="pair"
            leading={account}
            trailing={
                <Content
                    words={props.words}
                    detail={detail}
                    codeLabels={props.codeLabels}
                    colours={props.colours}
                    onPart={props.onPart}
                    shown={shown}
                />
            }
        />
    )
}
