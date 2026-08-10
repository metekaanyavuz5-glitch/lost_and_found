import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col items-center px-4 py-20 text-center">
      <h1 className="text-4xl font-semibold leading-tight sm:text-5xl">
        Campus Lost &amp; Found
      </h1>
      <p className="mt-5 max-w-md text-sm text-zinc-500">
        Kampüste bir şey mi kaybettin ya da birinin eşyasını mı buldun? İlanını
        oluştur, sahibi seni bulsun — ya da kaybettiğin eşyayı ara ve sahiplen.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/browse"
          className="rounded-lg border border-zinc-300 px-5 py-2.5 text-sm font-medium text-zinc-900 hover:border-zinc-900"
        >
          Browse Items
        </Link>
        <Link
          href="/report"
          className="rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-700"
        >
          Report Item
        </Link>
      </div>
    </main>
  );
}
