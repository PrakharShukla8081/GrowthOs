"use client";
import { Camera, ImageUp, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { FormAlert } from "@/components/ui/states";
import { ApiError, api } from "@/lib/api";
import type { ScanItem, ScanResult } from "@/lib/validation/ai";
import type { MealChoice } from "./meal-fields";

const CONFIDENCE = { low: "Low confidence", medium: "Medium confidence", high: "High confidence" };
type Numbers = "grams" | "calories" | "proteinG" | "carbsG" | "fatG";
type Row = Omit<ScanItem, Numbers> & Record<Numbers, string> & { key: number };
const FIELDS: [Numbers, string][] = [["grams", "Grams"], ["calories", "Calories"], ["proteinG", "Protein g"], ["carbsG", "Carbs g"], ["fatG", "Fat g"]];

/** Makes the photo small enough to send. This also drops the location stored in it. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const ratio = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * ratio);
  canvas.height = Math.round(bitmap.height * ratio);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error("canvas"))), "image/jpeg", 0.85));
}

export function PhotoScan({ date, meal, left }: { date: string; meal: MealChoice; left: number }) {
  const router = useRouter();
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  const clientKey = useRef("");
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [details, setDetails] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [questions, setQuestions] = useState<string[]>([]);
  const [busy, setBusy] = useState<"scan" | "save" | null>(null);
  const [error, setError] = useState("");
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);

  async function choose(file: File | undefined) {
    if (!file) return;
    setError("");
    setRows([]);
    setQuestions([]);
    try {
      const blob = await shrink(file);
      setPhoto({ blob, url: URL.createObjectURL(blob) });
    } catch {
      setError("This photo couldn't be opened. Use a JPG, PNG or WebP photo.");
    }
  }
  async function scan() {
    if (!photo || busy) return;
    setBusy("scan");
    setError("");
    try {
      const form = new FormData();
      form.set("file", photo.blob, "photo.jpg");
      form.set("details", details);
      const result = await api<ScanResult>("POST", "/api/ai/food-scan", form);
      clientKey.current = crypto.randomUUID();
      setRows(result.items.map((i, key) => ({ ...i, key, grams: String(i.grams), calories: String(i.calories), proteinG: String(i.proteinG), carbsG: String(i.carbsG), fatG: String(i.fatG) })));
      setQuestions(result.questions);
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "The estimate didn't work. Please try again.");
    } finally {
      setBusy(null);
    }
  }
  /** Changing the weight scales the other numbers. Each can still be typed over. */
  function edit(row: Row, field: Numbers | "name", value: string) {
    setRows((all) => all.map((r) => {
      if (r.key !== row.key) return r;
      const next = { ...r, [field]: value };
      const factor = Number(value) / Number(r.grams);
      if (field === "grams" && Number.isFinite(factor) && factor > 0) for (const f of ["calories", "proteinG", "carbsG", "fatG"] as const) next[f] = String(Math.round(Number(r[f]) * factor * 10) / 10);
      return next;
    }));
  }
  async function save() {
    if (rows.some((r) => !r.name.trim() || !(Number(r.grams) > 0) || FIELDS.some(([f]) => r[f].trim() === "" || !(Number(r[f]) >= 0)))) return setError("Every food needs a name, a weight above 0 and its numbers.");
    setBusy("save");
    setError("");
    try {
      await api("POST", "/api/food-logs", {
        date, meal: meal.meal, customMealName: meal.customMealName, clientKey: clientKey.current,
        entries: rows.map((r) => ({ kind: "estimate", name: r.name, grams: Number(r.grams), calories: Number(r.calories), proteinG: Number(r.proteinG), carbsG: Number(r.carbsG), fatG: Number(r.fatG) })),
      });
      toast.success("Added to your diary");
      router.push(`/app/nutrition?date=${date}`);
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiError ? (Object.values(e.fields)[0] ?? e.message) : "Couldn't save. Please try again.");
      setBusy(null);
    }
  }
  const picker = { type: "file", accept: "image/jpeg,image/png,image/webp", className: "sr-only", tabIndex: -1, onChange: (e: React.ChangeEvent<HTMLInputElement>) => { void choose(e.target.files?.[0]); e.target.value = ""; } } as const;

  return (
    <div className="space-y-5">
      <p className="text-muted-foreground">Get an estimate from a photo, then correct it before it is saved. A photo can&apos;t show oil, sugar or exact weight, so the numbers are never exact.</p>
      <input ref={camera} {...picker} capture="environment" aria-label="Take a food photo" />
      <input ref={gallery} {...picker} aria-label="Choose a food photo" />
      <div className="flex flex-wrap gap-2">
        <Button variant={photo ? "outline" : "default"} onClick={() => camera.current?.click()}><Camera aria-hidden /> Take photo</Button>
        <Button variant="outline" onClick={() => gallery.current?.click()}><ImageUp aria-hidden /> Choose photo</Button>
      </div>
      {photo && (
        <>
          {/* A local preview, so there is nothing for next/image to optimise. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.url} alt="The food photo you chose" className="max-h-72 rounded-card border object-contain" />
          <Field label="Anything the photo can't show" path="details" optional hint="For example: 2 rotis with ghee, about 1 bowl of dal, fried in little oil">{(c) => <Textarea {...c} maxLength={500} className="min-h-20" value={details} onChange={(e) => setDetails(e.target.value)} />}</Field>
          <div className="flex flex-wrap items-center gap-3">
            <Button variant={rows.length ? "outline" : "default"} loading={busy === "scan"} disabled={busy !== null || left === 0} onClick={scan}>{busy === "scan" ? "Looking at your photo" : rows.length ? "Estimate again" : "Estimate this meal"}</Button>
            <span className="text-sm text-muted-foreground">{left} left today</span>
          </div>
        </>
      )}
      <FormAlert>{error}</FormAlert>
      {rows.length > 0 && (
        <section aria-label="Estimate" className="space-y-4">
          <div><h2 className="text-xl font-semibold">Check the estimate</h2><p className="mt-1 text-sm text-muted-foreground">Nothing is saved yet. Change anything that looks wrong.</p></div>
          {questions.length > 0 && (
            <div className="rounded-card bg-primary-soft p-4 text-sm"><p className="font-medium">To get closer, answer these in the box above and estimate again:</p><ul className="mt-2 list-disc space-y-1 pl-5">{questions.map((q) => <li key={q}>{q}</li>)}</ul></div>
          )}
          {rows.map((r, i) => (
            <div key={r.key} className="rounded-card border p-4">
              <div className="flex items-end gap-2">
                <Field label="Food" path={`scan.${i}.name`} className="min-w-0 flex-1">{(c) => <Input {...c} maxLength={120} value={r.name} onChange={(e) => edit(r, "name", e.target.value)} />}</Field>
                <Button variant="ghost" size="icon" aria-label={`Remove ${r.name}`} onClick={() => setRows((all) => all.filter((x) => x.key !== r.key))}><Trash2 aria-hidden /></Button>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted-foreground"><Badge tone="accent">AI estimate</Badge><Badge>{CONFIDENCE[r.confidence]}</Badge>{r.portionText}</div>
              {r.assumptions && <p className="mt-2 text-sm text-muted-foreground">Assumed: {r.assumptions}</p>}
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {FIELDS.map(([f, label]) => <Field key={f} label={label} path={`scan.${i}.${f}`}>{(c) => <Input {...c} type="number" inputMode="decimal" min={0} step="any" value={r[f]} onChange={(e) => edit(r, f, e.target.value)} />}</Field>)}
              </div>
            </div>
          ))}
          <Button className="w-full sm:w-auto" loading={busy === "save"} disabled={busy !== null} onClick={save}>Add {rows.length === 1 ? "this food" : `these ${rows.length} foods`} to diary</Button>
        </section>
      )}
    </div>
  );
}
