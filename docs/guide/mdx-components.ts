import { useMDXComponents as getThemeComponents } from "nextra-theme-docs"

type ThemeComponents = ReturnType<typeof getThemeComponents>

const themeComponents = getThemeComponents()

export const useMDXComponents = (components?: Partial<ThemeComponents>): ThemeComponents => ({
    ...themeComponents,
    ...components,
})
