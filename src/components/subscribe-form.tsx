"use client";

import { Mail } from "lucide-react";
import { useState, type FormEvent } from "react";

import { GlassNotification } from "@/components/ui/glass-notification";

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

      {message && tone === "success" ? (
        <div className="flex justify-center">
          <GlassNotification
            icon={
              <span className="grid place-items-center bg-[#2154D6] text-white">
                <Mail aria-hidden="true" className="size-5" strokeWidth={2.25} />
              </span>
            }
            title="subscribed"
            time="now"
          >
            {message}
          </GlassNotification>
        </div>
      ) : null}
      {message && tone === "error" ? <p className="paragraph text-center">{message}</p> : null}
    </>
  );
}
