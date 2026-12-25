import { site } from "@/content/site";

export function AnnouncementBar() {
  return <div className="bg-ink px-4 py-2 text-center text-sm text-white">{site.announcement}</div>;
}
