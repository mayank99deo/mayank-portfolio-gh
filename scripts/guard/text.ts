/** Deep walk of every string in a value, with a readable path such as `projects[4].oneLiner`. */
export function collectText(
  value: unknown,
  path: string,
): { path: string; text: string }[] {
  if (typeof value === "string") return [{ path, text: value }];
  if (Array.isArray(value))
    return value.flatMap((v, i) => collectText(v, `${path}[${i}]`));
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([k, v]) =>
      collectText(v, `${path}.${k}`),
    );
  }
  return [];
}
