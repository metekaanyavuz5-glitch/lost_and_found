"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { CATEGORIES } from "@/lib/types";
import { createItem, type ReportFormState } from "./actions";

const initialState: ReportFormState = {};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="mt-2 rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50"
    >
      {pending ? "Kaydediliyor…" : "İlanı yayınla"}
    </button>
  );
}

export default function ReportPage() {
  const [state, formAction] = useActionState(createItem, initialState);

  return (
    <main className="mx-auto max-w-lg px-4 py-12">
      <h1 className="text-2xl font-semibold text-zinc-900">Report Item</h1>
      <p className="mt-1 text-sm text-zinc-500">
        Kaybettiğin ya da bulduğun eşyayı bildir.
      </p>

      <form action={formAction} className="mt-6 flex flex-col gap-4">
        <fieldset className="flex gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input type="radio" name="type" value="lost" defaultChecked required />
            Lost
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" name="type" value="found" required />
            Found
          </label>
        </fieldset>

        <label className="flex flex-col gap-1 text-sm">
          Title
          <input
            name="title"
            required
            className="rounded-lg border border-zinc-300 px-3 py-2 outline-none focus:border-zinc-900"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm">
          Description
          <textarea
            name="description"
            required
            rows={4}
            className="rounded-lg border border-zinc-300 px-3 py-2 outline-none focus:border-zinc-900"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm">
          Category
          <select
            name="category"
            required
            defaultValue=""
            className="rounded-lg border border-zinc-300 px-3 py-2 outline-none focus:border-zinc-900"
          >
            <option value="" disabled>
              Kategori seç
            </option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm">
          Date
          <input
            type="date"
            name="item_date"
            required
            className="rounded-lg border border-zinc-300 px-3 py-2 outline-none focus:border-zinc-900"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm">
          Location
          <input
            name="location"
            required
            placeholder="Örn: Library 2nd Floor"
            className="rounded-lg border border-zinc-300 px-3 py-2 outline-none focus:border-zinc-900"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm">
          Image (JPG/PNG, max 5MB)
          <input
            type="file"
            name="image"
            accept="image/jpeg,image/png"
            required
            className="rounded-lg border border-zinc-300 px-3 py-2 outline-none focus:border-zinc-900"
          />
        </label>

        {state?.error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
            {state.error}
          </p>
        )}

        <SubmitButton />
      </form>
    </main>
  );
}
