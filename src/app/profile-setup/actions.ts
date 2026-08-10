"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function saveProfileName(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const next = String(formData.get("next") ?? "/");

  if (!name) {
    redirect(`/profile-setup?error=empty&next=${encodeURIComponent(next)}`);
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { error } = await supabase
    .from("profiles")
    .upsert({ id: user.id, email: user.email!, name }, { onConflict: "id" });

  if (error) {
    redirect(`/profile-setup?error=save&next=${encodeURIComponent(next)}`);
  }

  redirect(next);
}
