import type { Metadata } from "next"
import type { ComponentProps } from "react"
import { generateStaticParamsFor, importPage } from "nextra/pages"
import { useMDXComponents as getMDXComponents } from "../../../mdx-components"

export const generateStaticParams = generateStaticParamsFor("mdxPath", "lang")

interface PageProps {
    readonly params: Promise<{ lang: string; mdxPath?: string[] }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { mdxPath, lang } = await params
    const { metadata } = await importPage(mdxPath, lang)
    return metadata
}

const components = getMDXComponents()
const Wrapper = components.wrapper
const ThemeAnchor = components.a

/**
 * The pages link to each other by relative path, so that they also work on GitHub. A browser resolves such a path against
 * the address, which has no trailing slash on the first page; here it is resolved against the folder of the page.
 */
const linkFrom = (folder: string) => {
    return function PageLink({ href, ...props }: ComponentProps<typeof ThemeAnchor>) {
        const relative = typeof href === "string" && !/^([a-z][a-z0-9+.-]*:|\/|#)/i.test(href)
        const url = relative ? new URL(href, `http://site${folder}`) : null
        return <ThemeAnchor {...props} href={url ? `${url.pathname}${url.hash}` : href} />
    }
}

export default async function Page(props: PageProps) {
    const params = await props.params
    const { default: MDXContent, toc, metadata, sourceCode } = await importPage(params.mdxPath, params.lang)
    const folder = `/${[params.lang, ...(params.mdxPath ?? []).slice(0, -1)].join("/")}/`
    return (
        <Wrapper toc={toc} metadata={metadata} sourceCode={sourceCode}>
            <MDXContent {...props} params={params} components={{ a: linkFrom(folder) }} />
        </Wrapper>
    )
}
