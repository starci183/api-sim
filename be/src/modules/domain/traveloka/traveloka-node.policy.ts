import { writeXml, type XmlNode } from "@modules/platform/xml"

/** An element with attributes and elements under it. */
export const node = (
    name: string,
    attributes: Readonly<Record<string, string>> = {},
    children: ReadonlyArray<XmlNode> = [],
): XmlNode => ({ name, attributes, children })

/** An element that holds words. */
export const leaf = (name: string, text: string): XmlNode => ({ name, text })

/** An OpenTravel document. */
export const otaDocument = (
    name: string,
    attributes: Readonly<Record<string, string>>,
    children: ReadonlyArray<XmlNode>,
): string => writeXml({ name, attributes, children: [...children] })
