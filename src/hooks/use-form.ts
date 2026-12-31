"use client";
import { useRef, useState, type FormEvent } from "react";
import type { z } from "zod";
import { ApiError } from "@/lib/api";
import { fieldErrors } from "@/lib/validation/common";

/**
 * Shared form flow: validate, submit once, show errors, focus the first bad field.
 * The server validates again with the same schema.
 */
export function useForm<S extends z.ZodType>(schema: S, submit: (values: z.output<S>, form: HTMLFormElement) => Promise<void>) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const busy = useRef(false);

  function fail(form: HTMLFormElement, fields: Record<string, string>, text = "") {
    setErrors(fields);
    // An error goes away as soon as its field is changed. It is checked again on submit.
    form.oninput = ({ target }) => {
      const key = (target as HTMLInputElement).name || (target as HTMLElement).id;
      // After React's own change handler. Re-rendering sooner would put the old value back.
      setTimeout(() => setErrors((all) => (key in all ? Object.fromEntries(Object.entries(all).filter(([k]) => k !== key)) : all)));
    };
    const first = Object.keys(fields).map((n) => form.elements.namedItem(n)).find((el) => el instanceof HTMLElement);
    if (first) first.focus();
    else requestAnimationFrame(() => form.querySelector("[data-error], [role=alert]")?.scrollIntoView({ block: "center" }));
    // An error with no visible field still has to be shown somewhere.
    setMessage(text || (Object.keys(fields).length > 0 && !first ? Object.values(fields)[0]! : ""));
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>, extra: object = {}) {
    e.preventDefault();
    if (busy.current) return;
    const form = e.currentTarget;
    const parsed = schema.safeParse({ ...Object.fromEntries(new FormData(form)), ...extra });
    if (!parsed.success) return fail(form, fieldErrors(parsed.error));
    busy.current = true;
    setPending(true);
    setErrors({});
    setMessage("");
    try {
      await submit(parsed.data, form);
    } catch (err) {
      if (err instanceof ApiError) fail(form, err.fields, Object.keys(err.fields).length ? "" : err.message);
      else setMessage("Something went wrong. Please try again.");
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  return { onSubmit, errors, message, pending };
}
