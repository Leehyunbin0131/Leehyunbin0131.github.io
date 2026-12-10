import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import config from "@/config";
import { resolveTimezone } from "./resolveTimezone";

dayjs.extend(utc);
dayjs.extend(timezone);

/**
 * Reads `date` in the post's timezone, or the site timezone when the post has
 * none. Bylines, archive grouping and scheduled publishing all use this, so
 * they agree on which calendar day a post belongs to.
 */
export function postDay(date: dayjs.ConfigType, tz?: string) {
  return dayjs(date).tz(resolveTimezone(tz ?? config.site.timezone));
}
