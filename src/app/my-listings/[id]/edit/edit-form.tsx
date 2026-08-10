"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { CATEGORIES, type Item } from "@/lib/types";
import { updateItem, type EditFormState } from "./actions";

const initialState: EditFormState = {};

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="mt-2 rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-700 disabled:opacity-50"
    >
      {pending ? "Kaydediliyor…" : "Değişiklikleri kaydet"}
    </button>
  );
}

export function EditForm({ item }: { item: Item }) {
  const action = updateItem.bind(null, item.id);
  const [state, formAction] = useActionState(action, initialState);

  return (
    <form action={formAction} className="mt-6 flex flex-col gap-4">
      <fieldset className="flex gap-4 text-sm">
        <label className="flex items-center gap-2">
          <input
            type="radio"
            name="type"
            value="lost"
            defaultChecked={item.type === "lost"}
            required
          />
          Lost
        </label>
        <label className="flex items-center gap-2">
          <input
            type="radio"
            name="type"
            value="found"
            defaultChecked={item.type === "found"}
            required
          />
          Found
        </label>
      </fieldset>

      <label className="flex flex-col gap-1 text-sm">
        Title
        <input
          name="title"
          required
          defaultValue={item.title}
          className="rounded-lg border border-zinc-300 px-3 py-2 outline-none focus:border-zinc-900"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Description
        <textarea
          name="description"
          required
          rows={4}
          defaultValue={item.description}
          className="rounded-lg border border-zinc-300 px-3 py-2 outline-none focus:border-zinc-900"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Category
        <select
          name="category"
          required
          defaultValue={item.category}
          className="rounded-lg border border-zinc-300 px-3 py-2 outline-none focus:border-zinc-900"
        >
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
          defaultValue={item.item_date}
          className="rounded-lg border border-zinc-300 px-3 py-2 outline-none focus:border-zinc-900"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Location
        <input
          name="location"
          required
          defaultValue={item.location}
          className="rounded-lg border border-zinc-300 px-3 py-2 outline-none focus:border-zinc-900"
        />
      </label>

      <label className="flex flex-col gap-1 text-sm">
        Image (değiştirmek istemiyorsan boş bırak)
        <input
          type="file"
          name="image"
          accept="image/jpeg,image/png"
          className="rounded-lg border border-zinc-300 px-3 py-2 outline-none focus:border-zinc-900"
        />
      </label>

      {state?.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      )}

      <SubmitButton />
    </form>
  );
}
