import type { OptionalXmlElement, XmlElement } from "./xml.contracts"

/** A name without its namespace prefix. */
const localName = (name: string): string => name.slice(name.indexOf(":") + 1)

/** The elements inside with this name, whatever prefix either side writes. */
export const childrenOf = (element: OptionalXmlElement, name: string): ReadonlyArray<XmlElement> =>
    (element?.children ?? []).filter((child) => localName(child.name) === localName(name))

/** The first element inside with this name, or undefined. */
export const childOf = (element: OptionalXmlElement, name: string): OptionalXmlElement => childrenOf(element, name)[0]

/** The element at the end of a chain of first children, or undefined when one link is missing. */
export const pathOf = (element: OptionalXmlElement, ...names: ReadonlyArray<string>): OptionalXmlElement =>
    names.reduce<OptionalXmlElement>((found, name) => childOf(found, name), element)

/** The text of the element at the end of a chain, or an empty text. */
export const xmlText = (element: OptionalXmlElement, ...names: ReadonlyArray<string>): string =>
    pathOf(element, ...names)?.text ?? ""
