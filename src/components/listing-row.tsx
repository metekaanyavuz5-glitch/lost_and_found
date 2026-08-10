"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Item } from "@/lib/types";
import type { ClaimWithClaimant } from "@/app/my-listings/page";
import {
  acceptClaim,
  closeItem,
  deleteItem,
  markReturned,
  rejectClaim,
} from "@/app/my-listings/actions";

const STATUS_LABEL: Record<Item["status"], string> = {
  open: "Open",
  claimed: "Claimed",
  returned: "Returned",
  closed: "Closed",
};

export function ListingRow({
  item,
  claims,
}: {
  item: Item;
  claims: ClaimWithClaimant[];
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const hasActiveClaim = claims.some(
    (c) => c.status === "pending" || c.status === "accepted"
  );
  const canDelete = !hasActiveClaim;
  const canClose = item.status === "open" || item.status === "claimed";
  const canMarkReturned =
    (item.type === "lost" && item.status === "open") ||
    (item.type === "found" && item.status === "claimed");

  function run(action: () => Promise<{ error?: string } | undefined>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (result?.error) setError(result.error);
    });
  }

  return (
    <div className="rounded-xl border border-zinc-200 p-4">
      <div className="flex gap-4">
        <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-zinc-100">
          <Image src={item.image_url} alt={item.title} fill className="object-cover" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-zinc-900 px-2 py-0.5 text-[11px] font-medium uppercase text-white">
              {item.type}
            </span>
            <span className="rounded-full border border-zinc-300 px-2 py-0.5 text-[11px] text-zinc-600">
              {STATUS_LABEL[item.status]}
            </span>
            <h3 className="truncate text-sm font-semibold text-zinc-900">{item.title}</h3>
          </div>
          <p className="mt-1 text-xs text-zinc-500">
            {item.category} · {item.location} · {item.item_date}
          </p>

          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <Link
              href={`/my-listings/${item.id}/edit`}
              className="rounded-lg border border-zinc-300 px-2.5 py-1 hover:border-zinc-900"
            >
              Edit
            </Link>
            {canMarkReturned && (
              <button
                disabled={isPending}
                onClick={() => run(() => markReturned(item.id))}
                className="rounded-lg border border-zinc-300 px-2.5 py-1 hover:border-zinc-900 disabled:opacity-50"
              >
                Mark as Returned
              </button>
            )}
            {canClose && (
              <button
                disabled={isPending}
                onClick={() => {
                  if (confirm("Bu ilanı kapatmak istediğine emin misin?")) {
                    run(() => closeItem(item.id));
                  }
                }}
                className="rounded-lg border border-zinc-300 px-2.5 py-1 hover:border-zinc-900 disabled:opacity-50"
              >
                Close Listing
              </button>
            )}
            {canDelete && (
              <button
                disabled={isPending}
                onClick={() => {
                  if (confirm("Bu ilanı silmek istediğine emin misin?")) {
                    run(() => deleteItem(item.id));
                  }
                }}
                className="rounded-lg border border-red-300 px-2.5 py-1 text-red-600 hover:border-red-600 disabled:opacity-50"
              >
                Delete
              </button>
            )}
          </div>

          {error && <p className="mt-2 text-xs text-red-600">{error}</p>}
        </div>
      </div>

      {item.type === "found" && claims.length > 0 && (
        <div className="mt-4 border-t border-zinc-100 pt-3">
          <p className="text-xs font-medium text-zinc-500">Claims</p>
          <div className="mt-2 flex flex-col gap-2">
            {claims.map((claim) => (
              <div
                key={claim.id}
                className="rounded-lg bg-zinc-50 px-3 py-2 text-xs text-zinc-700"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">
                    {claim.claimant?.name ?? "İsimsiz kullanıcı"}
                    {claim.status === "accepted" && claim.claimant?.email && (
                      <span className="ml-1 font-normal text-zinc-500">
                        · {claim.claimant.email}
                      </span>
                    )}
                  </span>
                  <span className="rounded-full border border-zinc-300 px-2 py-0.5 text-[10px] uppercase text-zinc-500">
                    {claim.status}
                  </span>
                </div>
                <p className="mt-1 text-zinc-600">{claim.message}</p>

                {claim.status === "pending" && (
                  <div className="mt-2 flex gap-2">
                    <button
                      disabled={isPending}
                      onClick={() => run(() => acceptClaim(claim.id))}
                      className="rounded-lg bg-zinc-900 px-2.5 py-1 text-white disabled:opacity-50"
                    >
                      Accept
                    </button>
                    <button
                      disabled={isPending}
                      onClick={() => run(() => rejectClaim(claim.id))}
                      className="rounded-lg border border-zinc-300 px-2.5 py-1 disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
