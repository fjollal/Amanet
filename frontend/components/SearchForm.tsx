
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
                className="flex-1 rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-900 outline-none focus:border-blue-500 disabled:opacity-50"
            />

            <button
                type="submit"
                disabled={!keywords.trim() || isLoading}
                className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
                {isLoading ? "Searching..." : "Search"}
            </button>
        </form>
    );
}
