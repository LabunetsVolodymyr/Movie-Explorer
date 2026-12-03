export const LANGUAGES = { 'uk-UA': 'UA', 'en-US': 'EN' } as const;
export type Language = keyof typeof LANGUAGES;
