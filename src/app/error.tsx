"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <div className="card max-w-sm p-6 text-center">
        <h1 className="text-lg font-semibold">Something went wrong</h1>
        <p className="mt-1 text-sm text-slate-500">Please try again. If it keeps happening, refresh the page.</p>
        <button onClick={reset} className="mt-4 h-10 rounded-[10px] bg-red-600 px-4 text-sm font-semibold text-white">
          Try again
        </button>
      </div>
    </main>
  );
}
