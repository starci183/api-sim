import { Cluster, CopyField, Text } from "@starci/grammar/common"
import type { ReactElement } from "react"
import { FIELD_CLASS_NAME } from "./classNames"

/** The words of the address. */
export interface VendorAddressWords {
    readonly label: string
    readonly copyLabel: string
    readonly copiedLabel: string
    readonly copyErrorLabel: string
}

type FieldProps = {
    readonly words: VendorAddressWords
    readonly address: string
    readonly isLoading: boolean
}

/** The address and how it stands. */
type VendorAddressProps = FieldProps & {
    /** A phone gives the whole line to the address. */
    readonly isPhone: boolean
}

const Field = (props: FieldProps): ReactElement => (
    <CopyField
        label={props.words.label}
        isLabelHidden
        value={props.address}
        copyLabel={props.words.copyLabel}
        copiedLabel={props.words.copiedLabel}
        copyErrorLabel={props.words.copyErrorLabel}
        isLoading={props.isLoading}
    />
)

/** The address an app calls in place of the vendor's own servers, ready to copy. */
export const VendorAddress = (props: VendorAddressProps): ReactElement =>
    props.isPhone ? (
        <Field words={props.words} address={props.address} isLoading={props.isLoading} />
    ) : (
        <Cluster gap="inline" align="center">
            <Text as="span" tone="muted">
                {props.words.label}
            </Text>
            <div className={FIELD_CLASS_NAME}>
                <Field words={props.words} address={props.address} isLoading={props.isLoading} />
            </div>
        </Cluster>
    )
