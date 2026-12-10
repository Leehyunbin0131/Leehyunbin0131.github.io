import type { CollectionEntry } from "astro:content";
import { postDay } from "./postDate";

/**
 * Determines whether a post is eligible to be listed/rendered.
 *
 * - Excludes drafts always
 * - In production, excludes posts whose `pubDatetime` falls on a later calendar
 *   day than the build date, both read in the site (or per-post) timezone
 * - In dev, always shows non-draft posts to make authoring easier
 *
 * Publishing is day-granular by design: a post becomes visible on its
 * `pubDatetime` day, not at a time of day. `Datetime.astro` uses the same
 * timezone, so the byline shows that day unless a later `modDatetime` is set.
 */
export function postFilter({ data }: CollectionEntry<"posts">) {
  if (data.draft) return false;
  if (import.meta.env.DEV) return true;

  const publishDay = postDay(data.pubDatetime, data.timezone).startOf("day");
  const buildDay = postDay(new Date(), data.timezone).startOf("day");

  return !publishDay.isAfter(buildDay);
}
