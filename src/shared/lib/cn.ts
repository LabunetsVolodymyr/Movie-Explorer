/** Склеює CSS-класи, пропускаючи false/null/undefined (для умовних класів Tailwind). */
export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ');
}
