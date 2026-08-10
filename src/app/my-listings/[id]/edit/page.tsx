import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Item } from "@/lib/types";
import { EditForm } from "./edit-form";

export default async function EditListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect(`/login?next=/my-listings/${id}/edit`);

  const { data: item } = await supabase
    .from("items")
    .select("*")
    .eq("id", id)
    .eq("owner_id", user.id)
    .single();

  if (!item) notFound();

  return (
    <main className="mx-auto max-w-lg px-4 py-12">
      <h1 className="text-2xl font-semibold text-zinc-900">Edit Listing</h1>
      <EditForm item={item as Item} />
    </main>
  );
}
