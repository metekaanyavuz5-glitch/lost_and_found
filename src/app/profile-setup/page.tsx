import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { saveProfileName } from "./actions";

export default async function ProfileSetupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next = "/", error } = await searchParams;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-sm flex-col justify-center px-4 py-16">
      <h1 className="text-2xl font-semibold text-zinc-900">Seni tanıyalım</h1>
      <p className="mt-2 text-sm text-zinc-500">
        Devam etmeden önce ad soyadını kaydedelim. Email adresin ({user.email})
        hesabından otomatik alındı.
      </p>

      <form action={saveProfileName} className="mt-6 flex flex-col gap-3">
        <input type="hidden" name="next" value={next} />
        <input
          type="text"
          name="name"
          required
          placeholder="Ad Soyad"
          className="rounded-lg border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-zinc-900"
        />
        <button
          type="submit"
          className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
        >
          Kaydet ve devam et
        </button>
        {error && (
          <p className="text-sm text-red-600">
            {error === "empty" ? "Ad soyad boş bırakılamaz." : "Kaydedilemedi, tekrar dene."}
          </p>
        )}
      </form>
    </main>
  );
}
