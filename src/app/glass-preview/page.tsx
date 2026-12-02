import type { Metadata } from "next";
import { Mail } from "lucide-react";

import { GlassNotification, GlassNotificationStack } from "@/components/ui/glass-notification";

export const metadata: Metadata = {
  title: "glass preview",
  description: "Preview of the glass notification.",
};

const icon = (
  <span className="grid place-items-center bg-[#2154D6] text-white">
    <Mail aria-hidden="true" className="size-5" strokeWidth={2.25} />
  </span>
);

export default function GlassPreviewPage() {
  return (
    <div className="mt-8 space-y-20 rounded-[26px] bg-gradient-to-br from-[#9eb6ef] via-[#f4efe6] to-[#b7c7a4] px-6 py-16">
      <div className="flex justify-center">
        <GlassNotification icon={icon} title="subscribed" time="now" app="mail">
          Success. Can&apos;t wait to share what I&apos;ve been working on.
        </GlassNotification>
      </div>

      <div className="flex justify-center pb-40">
        <GlassNotificationStack>
          <GlassNotification icon={icon} title="subscribed" time="now">
            Success. Can&apos;t wait to share what I&apos;ve been working on.
          </GlassNotification>
          <GlassNotification icon={icon} title="newsletter" time="2m">
            A note about what shipped this week.
          </GlassNotification>
          <GlassNotification icon={icon} title="photos" time="1h">
            The wall is up, with captions under each picture.
          </GlassNotification>
        </GlassNotificationStack>
      </div>
    </div>
  );
}
