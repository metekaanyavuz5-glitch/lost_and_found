import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Item, Claim } from "@/lib/types";
import { ListingRow } from "@/components/listing-row";

export interface ClaimWithClaimant extends Claim {
  claimant: { name: string | null } | null;
  claimantEmail: string | null;
}

export default async function MyListingsPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string }>;
}) {
  const { created } = await searchParams;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/my-listings");
  }

  const { data: items } = await supabase
    .from("items")
    .select("*")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: false });

  const foundItemIds = (items ?? [])
    .filter((item) => item.type === "found")
    .map((item) => item.id);

  let claimsByItem = new Map<string, ClaimWithClaimant[]>();

  if (foundItemIds.length > 0) {
    const { data: claims } = await supabase
      .from("claims")
      .select("*, claimant:public_profiles(name)")
      .in("item_id", foundItemIds)
      .order("created_at", { ascending: false });

    const claimsWithContact: ClaimWithClaimant[] = await Promise.all(
      ((claims ?? []) as unknown as Omit<ClaimWithClaimant, "claimantEmail">[]).map(
        async (claim) => {
          if (claim.status !== "accepted") {
            return { ...claim, claimantEmail: null };
          }
          const { data: contact } = await supabase
            .rpc("get_claimant_contact", { p_claim_id: claim.id })
            .single();
          return {
            ...claim,
            claimantEmail: (contact as { email: string } | null)?.email ?? null,
          };
        }
      )
    );

    claimsByItem = new Map();
    for (const claim of claimsWithContact) {
      const list = claimsByItem.get(claim.item_id) ?? [];
      list.push(claim);
      claimsByItem.set(claim.item_id, list);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-2xl font-semibold text-zinc-900">My Listings</h1>

      {created && (
        <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          İlanın yayınlandı.
        </p>
      )}

      {!items || items.length === 0 ? (
        <p className="mt-8 text-sm text-zinc-500">Henüz bir ilanın yok.</p>
      ) : (
        <div className="mt-6 flex flex-col gap-4">
          {(items as Item[]).map((item) => (
            <ListingRow
              key={item.id}
              item={item}
              claims={claimsByItem.get(item.id) ?? []}
            />
          ))}
        </div>
      )}
    </main>
  );
}
