import { Link } from "wouter";
import { PageLayout } from "../layout";

function WrenchIcon() {
    return (
        <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M14.7 6.3a4 4 0 0 0-5 5L3.5 17.5a2.1 2.1 0 0 0 3 3l6.2-6.2a4 4 0 0 0 5-5l-2.4 2.4-3-3 2.4-2.4Z" />
        </svg>
    );
}

function WalletIcon() {
    return (
        <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h11A2.5 2.5 0 0 1 19 8.5v8A2.5 2.5 0 0 1 16.5 19h-11A2.5 2.5 0 0 1 3 16.5v-8Z" />
            <path d="M15 12h5v5h-5a2 2 0 0 1-2-2v-1a2 2 0 0 1 2-2Z" />
            <path d="M3 9h16" />
        </svg>
    );
}

function PosterIcon() {
    return (
        <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="M8 15V9l4 3 4-6v12" />
        </svg>
    );
}

function CaptainsIcon() {
    return (
        <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="8" cy="8" r="3" />
            <circle cx="16" cy="8" r="3" />
            <path d="M2.5 20v-1.5A4.5 4.5 0 0 1 7 14h2a4.5 4.5 0 0 1 4.5 4.5V20" />
            <path d="M13 14h4a4.5 4.5 0 0 1 4.5 4.5V20" />
            <path d="m12 2 .8 1.7 1.9.2-1.4 1.3.4 1.8L12 6l-1.7 1 .4-1.8-1.4-1.3 1.9-.2L12 2Z" />
        </svg>
    );
}

export function Tools() {
    return (
        <PageLayout>
            <section className="mx-auto w-full max-w-3xl">
                <header className="mb-5">
                    <h1 className="text-xl font-semibold text-amber-400 sm:text-2xl">Tools</h1>
                    <p className="mt-1 text-sm text-zinc-400">Small utilities for match day.</p>
                </header>

                <div className="space-y-3">
                    <Link
                        href="/tools/captains-draft"
                        className="flex items-center gap-4 rounded-lg border border-white/10 bg-zinc-900/75 p-4 transition-colors hover:border-amber-400/50 hover:bg-zinc-900 focus-visible:outline-2 focus-visible:outline-amber-400"
                    >
                        <span className="text-emerald-400"><CaptainsIcon /></span>
                        <span className="min-w-0 flex-1">
                            <strong className="block text-sm font-semibold text-zinc-100">Captain&apos;s Draft</strong>
                            <span className="mt-1 block text-sm text-zinc-400">Choose captains, toss, and call alternating teams.</span>
                        </span>
                        <span className="text-xl text-zinc-500" aria-hidden="true">&#8250;</span>
                    </Link>

                    <Link
                        href="/tools/lineup-creator"
                        className="flex items-center gap-4 rounded-lg border border-white/10 bg-zinc-900/75 p-4 transition-colors hover:border-amber-400/50 hover:bg-zinc-900 focus-visible:outline-2 focus-visible:outline-amber-400"
                    >
                        <span className="text-amber-400"><WrenchIcon /></span>
                        <span className="min-w-0 flex-1">
                            <strong className="block text-sm font-semibold text-zinc-100">Lineup creator</strong>
                            <span className="mt-1 block text-sm text-zinc-400">Build and share both team lineups.</span>
                        </span>
                        <span className="text-xl text-zinc-500" aria-hidden="true">&#8250;</span>
                    </Link>

                    <Link
                        href="/tools/payment-tracker"
                        className="flex items-center gap-4 rounded-lg border border-white/10 bg-zinc-900/75 p-4 transition-colors hover:border-amber-400/50 hover:bg-zinc-900 focus-visible:outline-2 focus-visible:outline-amber-400"
                    >
                        <span className="text-emerald-400"><WalletIcon /></span>
                        <span className="min-w-0 flex-1">
                            <strong className="block text-sm font-semibold text-zinc-100">Payment tracker</strong>
                            <span className="mt-1 block text-sm text-zinc-400">Track player payments per matchday and balance UPI vs cash.</span>
                        </span>
                        <span className="text-xl text-zinc-500" aria-hidden="true">&#8250;</span>
                    </Link>

                    <Link
                        href="/tools/poster-kit"
                        className="flex items-center gap-4 rounded-lg border border-white/10 bg-zinc-900/75 p-4 transition-colors hover:border-amber-400/50 hover:bg-zinc-900 focus-visible:outline-2 focus-visible:outline-amber-400"
                    >
                        <span className="text-pink-400"><PosterIcon /></span>
                        <span className="min-w-0 flex-1">
                            <strong className="block text-sm font-semibold text-zinc-100">Poster Kit</strong>
                            <span className="mt-1 block text-sm text-zinc-400">Assemble a matchday poster reference sheet and prompt.</span>
                        </span>
                        <span className="text-xl text-zinc-500" aria-hidden="true">&#8250;</span>
                    </Link>

                    <Link
                        href="/tools/broadcast"
                        className="flex items-center gap-4 rounded-lg border border-white/10 bg-zinc-900/75 p-4 transition-colors hover:border-amber-400/50 hover:bg-zinc-900 focus-visible:outline-2 focus-visible:outline-amber-400"
                    >
                        <span className="text-amber-400" aria-hidden="true">
                            <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                                <rect x="3" y="5" width="13" height="14" rx="2" />
                                <path d="m16 10 5-3v10l-5-3" />
                            </svg>
                        </span>
                        <span className="min-w-0 flex-1">
                            <strong className="block text-sm font-semibold text-zinc-100">Broadcast Console</strong>
                            <span className="mt-1 block text-sm text-zinc-400">Manage live scores and broadcast graphics.</span>
                        </span>
                        <span className="text-xl text-zinc-500" aria-hidden="true">&#8250;</span>
                    </Link>
                </div>
            </section>
        </PageLayout>
    );
}
