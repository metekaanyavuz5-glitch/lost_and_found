"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CATEGORIES, type Category } from "@/lib/types";

export interface EditFormState {
  error?: string;
}

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export async function updateItem(
  itemId: string,
  _prevState: EditFormState,
  formData: FormData
): Promise<EditFormState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const type = String(formData.get("type") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const category = String(formData.get("category") ?? "");
  const location = String(formData.get("location") ?? "").trim();
  const itemDate = String(formData.get("item_date") ?? "");
  const image = formData.get("image");

  if (type !== "lost" && type !== "found") return { error: "Lost ya da Found seç." };
  if (!title) return { error: "Başlık gerekli." };
  if (!description) return { error: "Açıklama gerekli." };
  if (!CATEGORIES.includes(category as Category)) return { error: "Bir kategori seç." };
  if (!location) return { error: "Konum gerekli." };
  if (!itemDate) return { error: "Tarih gerekli." };

  const updates: Record<string, unknown> = {
    type,
    title,
    description,
    category,
    location,
    item_date: itemDate,
  };

  if (image instanceof File && image.size > 0) {
    if (!ALLOWED_IMAGE_TYPES.includes(image.type)) {
      return { error: "Sadece JPG veya PNG yükleyebilirsin." };
    }
    if (image.size > MAX_IMAGE_BYTES) {
      return { error: "Görsel en fazla 5MB olabilir." };
    }

    const extension = image.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${user.id}/${crypto.randomUUID()}.${extension}`;

    const { error: uploadError } = await supabase.storage
      .from("item-images")
      .upload(path, image, { contentType: image.type });

    if (uploadError) return { error: `Görsel yüklenemedi: ${uploadError.message}` };

    const {
      data: { publicUrl },
    } = supabase.storage.from("item-images").getPublicUrl(path);
    updates.image_url = publicUrl;
  }

  const { error } = await supabase
    .from("items")
    .update(updates)
    .eq("id", itemId)
    .eq("owner_id", user.id);

  if (error) return { error: error.message };

  redirect("/my-listings");
}
