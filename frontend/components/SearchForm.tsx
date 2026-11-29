
"use client";

import { useState } from "react";
import type { FormEvent } from "react";

interface SearchFormProps {
    onSearch: (keywords: string) => Promise<void>;
    isLoading: boolean;
}

export default function SearchForm({
    onSearch,
    isLoading
}: SearchFormProps) {
    const [keywords, setKeywords] = useState("");

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const trimmedKeywords = keywords.trim();

        if (!trimmedKeywords || isLoading) {
            return;
        }

        await onSearch(trimmedKeywords);
    }

    return (
        <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-3 sm:flex-row"
        >
            <input
                type="text"
                aria-label="Search keywords or hashtags"
                value={keywords}
                onChange={(event) => setKeywords(event.target.value)}
                placeholder="Enter keywords or hashtags..."
                disabled={isLoading}
                className="h-12 flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-4 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100 disabled:opacity-50"
            />

            <button
                type="submit"
                disabled={!keywords.trim() || isLoading}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-6 font-medium text-white shadow-md shadow-blue-200/70 transition hover:from-blue-700 hover:to-indigo-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
            >
                {!isLoading && (
                    <svg
                        aria-hidden="true"
                        className="h-4 w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                    >
                        <circle cx="10.8" cy="10.8" r="6.8" />
                        <path d="m16 16 4.5 4.5" />
                    </svg>
                )}
                {isLoading ? "Searching..." : "Search"}
            </button>
        </form>
    );
}
