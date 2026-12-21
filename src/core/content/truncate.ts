/**
 * Trim text to `limit` characters on a word boundary. When text is cut, append an
 * ellipsis and the optional link so readers can find the full post.
 */
export function truncate(text: string, limit: number | null | undefined, link?: string | null): string {
  if (!limit || text.length <= limit) return text;
  const suffix = link ? `…\n${link}` : "…";
  const room = limit - suffix.length;
  if (room <= 0) return text.slice(0, limit);
  const slice = text.slice(0, room + 1);
  const lastSpace = slice.search(/\s\S*$/);
  const cut = lastSpace > room * 0.6 ? slice.slice(0, lastSpace) : text.slice(0, room);
  return cut.replace(/[\s.,;:!?-]+$/, "") + suffix;
}
