type SvgComponent = (_props: Record<string, unknown>) => unknown;

const icons = import.meta.glob<{ default: SvgComponent }>(
  "/src/assets/icons/socials/*.svg"
);

/**
 * Loads `src/assets/icons/socials/{name}.svg` as a component, or returns
 * undefined when no icon with that name exists.
 */
export async function loadSocialIcon(
  name: string
): Promise<SvgComponent | undefined> {
  const mod = await icons[`/src/assets/icons/socials/${name}.svg`]?.();
  return mod?.default;
}

/** "github" → "Github", used in the default link titles. */
export function platformLabel(name: string): string {
  return name.charAt(0).toUpperCase() + name.slice(1);
}
