export function MigrationLanding() {
  return <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-6 py-12">
    <div className="mb-4 inline-flex w-fit rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900">Development preview</div>
    <h1 className="text-4xl font-semibold tracking-tight">ApnaDabba Admin</h1>
    <p className="mt-4 text-base leading-7 text-slate-600">The independent React + Vite workspace is ready for feature migration. Administrative operations are disabled until the server-backed, HttpOnly-cookie session contract and role checks are verified.</p>
    <p className="mt-6 text-sm text-slate-500">Continue using the existing application for operational tasks.</p>
  </main>;
}
