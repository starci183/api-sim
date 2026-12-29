import type { Metadata } from "next"
import type { ReactNode } from "react"
import { Footer, LastUpdated, Layout, Navbar } from "nextra-theme-docs"
import { Head, Search } from "nextra/components"
import { getPageMap } from "nextra/page-map"
import { ThemeWords } from "./ThemeWords"
import "nextra-theme-docs/style.css"

const VI = {
    title: "api-sim: hướng dẫn",
    footer: "api-sim. Giả lập, không phải dịch vụ của hãng. Mọi dữ liệu là bịa.",
    search: {
        placeholder: "Tìm trong tài liệu…",
        emptyResult: "Không có kết quả.",
        errorText: "Không tải được chỉ mục tìm kiếm.",
        loading: "Đang tải…",
    },
    toc: { title: "Trên trang này", backToTop: "Lên đầu trang" },
    themeSwitch: { dark: "Tối", light: "Sáng", system: "Theo máy" },
    lastUpdated: "Cập nhật lần cuối",
}

const EN: typeof VI = {
    title: "api-sim guide",
    footer: "api-sim. A simulator, not a vendor service. All data is invented.",
    search: {
        placeholder: "Search documentation…",
        emptyResult: "No results found.",
        errorText: "Failed to load search index.",
        loading: "Loading…",
    },
    toc: { title: "On this page", backToTop: "Scroll to top" },
    themeSwitch: { dark: "Dark", light: "Light", system: "System" },
    lastUpdated: "Last updated on",
}

const textOf = (lang: string): typeof VI => (lang === "en" ? EN : VI)

interface LocaleParams {
    readonly params: Promise<{ lang: string }>
}

export const generateMetadata = async ({ params }: LocaleParams): Promise<Metadata> => {
    const { title } = textOf((await params).lang)
    return {
        metadataBase: new URL("https://doc.api-sim.starci.org"),
        title: { default: title, template: `%s · ${title}` },
    }
}

export default async function LocaleLayout({ children, params }: LocaleParams & { readonly children: ReactNode }) {
    const { lang } = await params
    const text = textOf(lang)
    return (
        <html lang={lang} dir="ltr" suppressHydrationWarning>
            <Head />
            <body>
                <Layout
                    navbar={
                        <Navbar logo={<b>api-sim</b>} projectLink="https://github.com/starci183/api-sim">
                            <a href="https://api-sim.starci.org">api-sim.starci.org</a>
                        </Navbar>
                    }
                    footer={<Footer>{text.footer}</Footer>}
                    pageMap={await getPageMap(`/${lang}`)}
                    i18n={[
                        { locale: "vi", name: "Tiếng Việt" },
                        { locale: "en", name: "English" },
                    ]}
                    sidebar={{ defaultMenuCollapseLevel: 1 }}
                    search={<Search {...text.search} />}
                    toc={text.toc}
                    themeSwitch={text.themeSwitch}
                    lastUpdated={<LastUpdated locale={lang}>{text.lastUpdated}</LastUpdated>}
                    docsRepositoryBase="https://github.com/starci183/api-sim"
                    // Its words and its menu take no prop.
                    copyPageButton={false}
                    editLink={null}
                    feedback={{ content: null }}
                >
                    {children}
                </Layout>
                {lang === "vi" ? <ThemeWords /> : null}
            </body>
        </html>
    )
}
