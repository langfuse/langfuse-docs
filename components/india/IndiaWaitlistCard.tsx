"use client";

import { useId, useState, type FormEvent } from "react";
import { Check } from "lucide-react";
import posthog from "posthog-js";
import { Button, controlTextClassName } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { indiaLaunchSpecs } from "./content";

export function IndiaWaitlistCard() {
  const emailId = useId();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<
    "idle" | "submitting" | "success" | "error"
  >("idle");
  const [errorMessage, setErrorMessage] = useState("");

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setStatus("error");
      setErrorMessage("Please enter a valid work email address.");
      return;
    }

    setStatus("submitting");
    setErrorMessage("");

    try {
      const res = await fetch("/api/productUpdateSignup", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: trimmed,
          source: "india-cloud-waitlist",
          list: "india",
          eventName: "india_cloud_waitlist",
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setStatus("error");
        setErrorMessage(
          data?.error ??
            "Could not register your email right now. Please try again.",
        );
        return;
      }

      try {
        posthog.capture("india_cloud_waitlist:submitted", {
          source: "india-landing",
        });
      } catch {
        // Analytics must not block form confirmation.
      }

      setStatus("success");
      setEmail("");
    } catch {
      setStatus("error");
      setErrorMessage("Network error. Please try again in a moment.");
    }
  }

  return (
    <div className="relative w-full border border-line-structure bg-surface-bg p-5 corner-box-corners sm:p-6">
      {status === "success" ? (
        <div
          className="border border-line-structure bg-surface-1 p-4"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center border border-line-cta bg-surface-cta-primary text-text-primary">
              <Check className="h-3.5 w-3.5" strokeWidth={2.2} aria-hidden />
            </span>
            <div>
              <p className="text-[14px] font-medium leading-[1.35] text-text-primary">
                You are on the India waitlist
              </p>
              <p className="mt-1 text-[13px] leading-[1.45] text-text-secondary">
                We will notify you with early 2027 launch updates for Mumbai
                (ap-south-1). Need help sooner? Scroll to talk to our India
                team.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="flex flex-col gap-3" noValidate>
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor={emailId}
              className={cn(controlTextClassName, "text-text-secondary")}
            >
              Work email
            </label>
            <Input
              id={emailId}
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@company.in"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (status === "error") {
                  setStatus("idle");
                  setErrorMessage("");
                }
              }}
              aria-invalid={status === "error" || undefined}
              className="h-9 text-text-primary dark:border-line-cta"
            />
          </div>

          <Button
            type="submit"
            variant="primary"
            size="default"
            disabled={status === "submitting"}
            aria-label="Register for waitlist"
            wrapperClassName="-mx-1 w-[calc(100%+0.5rem)]"
            className="w-full"
          >
            {status === "submitting"
              ? "Registering..."
              : "Register for waitlist"}
          </Button>

          {status === "error" && errorMessage ? (
            <p
              role="alert"
              className="text-[13px] leading-[1.4] text-destructive"
            >
              {errorMessage}
            </p>
          ) : null}

          <p className="text-[12px] leading-[1.45] text-text-tertiary">
            Early 2027 launch updates and onboarding access for Mumbai
            (ap-south-1). Unsubscribe anytime.
          </p>
        </form>
      )}

      <dl className="mt-5 grid gap-2">
        {indiaLaunchSpecs.map((spec) => (
          <div
            key={spec.k}
            className={cn(
              "flex justify-between gap-3 border-t border-line-structure pt-2",
              controlTextClassName,
            )}
          >
            <dt className="text-text-tertiary">{spec.k}</dt>
            <dd className="text-right text-text-primary">{spec.v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
