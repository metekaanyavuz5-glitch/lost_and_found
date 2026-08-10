"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function closeItem(itemId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Giriş yapmalısın." };

  const { error } = await supabase
    .from("items")
    .update({ status: "closed" })
    .eq("id", itemId)
    .eq("owner_id", user.id);

  if (error) return { error: error.message };
  revalidatePath("/my-listings");
}

export async function deleteItem(itemId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Giriş yapmalısın." };

  const { data, error } = await supabase
    .from("items")
    .delete()
    .eq("id", itemId)
    .eq("owner_id", user.id)
    .select("id");

  if (error) return { error: error.message };
  if (!data || data.length === 0) {
    return { error: "Bu ilana claim geldiği için silinemez — Close Listing kullan." };
  }
  revalidatePath("/my-listings");
}

export async function markReturned(itemId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Giriş yapmalısın." };

  const { data: item, error: fetchError } = await supabase
    .from("items")
    .select("id, type, status, owner_id")
    .eq("id", itemId)
    .single();

  if (fetchError || !item) return { error: "İlan bulunamadı." };
  if (item.owner_id !== user.id) return { error: "Bu ilan sana ait değil." };

  const eligible =
    (item.type === "lost" && item.status === "open") ||
    (item.type === "found" && item.status === "claimed");

  if (!eligible) {
    return { error: "Bu ilan şu an 'returned' olarak işaretlenemez." };
  }

  const { error } = await supabase
    .from("items")
    .update({ status: "returned" })
    .eq("id", itemId)
    .eq("owner_id", user.id);

  if (error) return { error: error.message };
  revalidatePath("/my-listings");
}

export async function acceptClaim(claimId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Giriş yapmalısın." };

  const { error } = await supabase.rpc("accept_claim", { p_claim_id: claimId });
  if (error) return { error: error.message };
  revalidatePath("/my-listings");
}

export async function rejectClaim(claimId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Giriş yapmalısın." };

  const { error } = await supabase
    .from("claims")
    .update({ status: "rejected" })
    .eq("id", claimId);

  if (error) return { error: error.message };
  revalidatePath("/my-listings");
}
