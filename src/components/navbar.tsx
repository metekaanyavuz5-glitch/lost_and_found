import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { LogoutButton } from "./logout-button";

export async function Navbar() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let name: string | null = null;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("name")
      .eq("id", user.id)
      .single();
    name = profile?.name ?? null;
  }

  return (
    <header className="border-b border-zinc-200">
      <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4">
        <Link href="/" className="text-sm font-semibold text-zinc-900">
          Campus Lost &amp; Found
        </Link>

        <nav className="flex items-center gap-5 text-sm">
          <Link href="/browse" className="text-zinc-600 hover:text-zinc-900">
            Browse Items
          </Link>
          <Link href="/report" className="text-zinc-600 hover:text-zinc-900">
            Report Item
          </Link>
          {user && (
            <Link href="/my-listings" className="text-zinc-600 hover:text-zinc-900">
              My Listings
            </Link>
          )}

          {user ? (
            <div className="flex items-center gap-3 border-l border-zinc-200 pl-5">
              <span className="text-zinc-700">
                {name ?? user.email} <span className="text-zinc-400">{user.email}</span>
              </span>
              <LogoutButton />
            </div>
          ) : (
            <Link
              href="/login"
              className="rounded-lg bg-zinc-900 px-3 py-1.5 text-white hover:bg-zinc-700"
            >
              Login
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
