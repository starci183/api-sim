import { CheckboxGroup, Stack, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"

/** One tick: a permission or a Page, with the vendor's own name under it. */
export interface ConsentOption {
    readonly value: string
    readonly label: string
    /** An empty string when the label is already the vendor's own name. */
    readonly detail: string
}

/** The words of the ticks. */
export interface ConsentTicksWords {
    readonly pagesTitle: string
    readonly grantsTitle: string
    readonly offline: string
    readonly offlineParameter: string
    readonly zaloGrant: string
    readonly zaloNoScope: string
    readonly noneTicked: string
}

/** What the person is asked to hand over. */
type ConsentTicksProps = {
    readonly words: ConsentTicksWords
    /** Zalo sends no scope: the grant is one sentence and nothing to tick. */
    readonly isFixed: boolean
    readonly pages: ReadonlyArray<ConsentOption>
    readonly pageIds: ReadonlyArray<string>
    readonly scopes: ReadonlyArray<ConsentOption>
    readonly grantedScopes: ReadonlyArray<string>
    readonly isOffline: boolean
    readonly isDisabled: boolean
    readonly isLoading: boolean
    readonly onPages: (ids: ReadonlyArray<string>) => void
    readonly onScopes: (scopes: ReadonlyArray<string>) => void
}

const optionsOf = (options: ReadonlyArray<ConsentOption>) =>
    options.map((option) => ({
        value: option.value,
        label: option.label,
        ...(option.detail === ""
            ? {}
            : {
                  description: (
                      <Text role="caption" tone="muted" mono>
                          {option.detail}
                      </Text>
                  ),
              }),
    }))

/** The Pages and permissions the app asks for, all ticked until the person takes one away. */
export const ConsentTicks = (props: ConsentTicksProps): ReactElement => {
    const { words } = props
    if (props.isFixed) {
        return (
            <Stack gap="identity">
                <Text isStrong>{words.grantsTitle}</Text>
                <Text>{words.zaloGrant}</Text>
                <Text role="caption" tone="muted" mono>
                    {words.zaloNoScope}
                </Text>
            </Stack>
        )
    }
    const isNoneTicked = !props.isLoading && props.grantedScopes.length === 0
    return (
        <Stack gap="row">
            {props.pages.length === 0 ? null : (
                <CheckboxGroup
                    name="pages"
                    label={words.pagesTitle}
                    options={optionsOf(props.pages)}
                    value={props.pageIds}
                    onValueChange={props.onPages}
                    isDisabled={props.isDisabled}
                />
            )}
            <CheckboxGroup
                name="scopes"
                label={words.grantsTitle}
                options={optionsOf(props.scopes)}
                value={props.grantedScopes}
                onValueChange={props.onScopes}
                isDisabled={props.isDisabled}
                isLoading={props.isLoading}
                {...(isNoneTicked ? { errorMessage: words.noneTicked, isInvalid: true } : {})}
            />
            {props.isOffline ? (
                <Stack gap="identity">
                    <Text>{words.offline}</Text>
                    <Text role="caption" tone="muted" mono>
                        {words.offlineParameter}
                    </Text>
                </Stack>
            ) : null}
        </Stack>
    )
}
