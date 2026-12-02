"use client";

import { Mail } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { GlassNotification } from "@/components/ui/glass-notification";

function MailIcon() {
  return (
    <span className="grid place-items-center bg-[#2154D6] text-white">
      <Mail aria-hidden="true" className="size-5" strokeWidth={2.25} />
    </span>
  );
}

function SuccessBanners() {
  const [second, setSecond] = useState(false);
  const [slot, setSlot] = useState(0);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const id = window.setTimeout(() => setSecond(true), media.matches ? 0 : 700);
    return () => window.clearTimeout(id);
  }, []);

  return (
    <div className="mx-auto w-full max-w-sm" style={{ paddingBottom: second && slot ? slot + 8 : 0 }}>
      <div className="grid">
        {second ? (
          <div
            ref={(node) => {
              if (!node) return;
              const height = node.offsetHeight;
              setSlot((current) => (current === height ? current : height));
            }}
            className="glass-notification-drop relative z-10 col-start-1 row-start-1"
          >
            <Note>Can&apos;t wait to share what I&apos;ve been working on.</Note>
          </div>
        ) : null}
        <div
          className="signup-banner-nudge glass-notification-drop col-start-1 row-start-1 transition-transform duration-500 ease-[cubic-bezier(0.34,1.25,0.64,1)]"
          style={second && slot ? { transform: `translateY(${slot + 8}px)` } : undefined}
        >
          <Note>Success.</Note>
        </div>
      </div>
    </div>
  );
}

function Note({ children }: { children: string }) {
  return (
    <GlassNotification icon={<MailIcon />} title="subscribed" time="now">
      {children}
    </GlassNotification>
  );
}

export function SubscribeForm() {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [tone, setTone] = useState<"success" | "error" | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    setMessage("");
    setTone(null);

    try {
      const response = await fetch("/api/subscribe", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      const data = (await response.json()) as { error?: string; message?: string };

      if (response.ok) {
        setTone("success");
        setMessage(data.message ?? "Success. Can't wait to share what I've been working on.");
        setEmail("");
      } else {
        setTone("error");
        setMessage(data.error || "Something went wrong. Please try again.");
      }
    } catch (error) {
      console.error("Subscription error:", error);
      setTone("error");
      setMessage("Something went wrong. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="your@email.com"
          required
          className="paragraph w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <button
          type="submit"
          disabled={isSubmitting}
          className="paragraph w-full bg-black text-white py-2 rounded-lg hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? "Submitting..." : "Submit"}
        </button>
      </form>

      {tone === "success" ? (
        <div className="flex justify-center">
          <SuccessBanners />
        </div>
      ) : null}
      {message && tone === "error" ? <p className="paragraph text-center">{message}</p> : null}
    </>
  );
}
