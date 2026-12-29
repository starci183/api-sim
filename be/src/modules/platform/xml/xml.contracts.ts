/** An element to write. A name may carry a prefix, as `soap:Body`; values are escaped by the writer. */
export interface XmlNode {
    /** The name as it stands in the tag. */
    readonly name: string
    /** The attributes in the order they are written; one without a value is left out. */
    readonly attributes?: Readonly<Record<string, string | number | boolean | undefined>>
    /** The elements inside; a missing one is left out, so that an optional part needs no branch of its own. */
    readonly children?: ReadonlyArray<XmlNode | undefined>
    /** The text inside, before any child. */
    readonly text?: string | number
}

/** An element that was read: every part is there, with the entities already resolved. */
export interface XmlElement extends XmlNode {
    /** The attributes by the name they carry. */
    readonly attributes: Readonly<Record<string, string>>
    /** The elements inside, in the order of the document. */
    readonly children: ReadonlyArray<XmlElement>
    /** The text directly inside; trimmed when the element has children. */
    readonly text: string
}

/** How much a document may ask of the reader; what is left out takes the default. */
export interface XmlLimits {
    /** The largest document, in bytes; 1 MiB by default. */
    readonly maxBytes?: number
    /** The deepest nesting of elements; 32 by default. */
    readonly maxDepth?: number
    /** The most elements; 20 000 by default. */
    readonly maxElements?: number
}

/**
 * Why a document is refused: `too-large` in bytes, `doctype` when it declares a type or an entity of its own, `too-deep`,
 * `too-many` elements, and `malformed` for everything that is not well-formed.
 */
export type XmlRefusal = "too-large" | "doctype" | "too-deep" | "too-many" | "malformed"

/** A document read, or the reason it is not. */
export type XmlRead =
    { readonly ok: true; readonly root: XmlElement } | { readonly ok: false; readonly reason: XmlRefusal }

/** An element that may not be there. */
export type OptionalXmlElement = XmlElement | undefined
