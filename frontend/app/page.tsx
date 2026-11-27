
"use client";

import { useState } from "react";
import SearchForm from "../components/SearchForm";
import { search } from "../lib/api";
import type { SearchResultResponse } from "../lib/types";

export default function Home() {
    const [result, setResult] = useState<SearchResultResponse | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function handleSearch(keywords: string) {
        setIsLoading(true);
        setError(null);
        setResult(null);

        try {
            const response = await search(keywords);

            setResult(response);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "An unexpected error occurred"
            );
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <main className="min-h-screen bg-gray-50 text-gray-900">
            <div className="mx-auto max-w-5xl px-6 py-12">

                <header className="mb-8">
                    <h1 className="text-3xl font-bold">
                        Amanet
                    </h1>

                    <p className="mt-2 text-gray-500">
                        Social Listening Outreach Agent
                    </p>
                </header>

                <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                    <h2 className="mb-4 text-lg font-semibold">
                        Search social posts
                    </h2>

                    <SearchForm
                        onSearch={handleSearch}
                        isLoading={isLoading}
                    />
                </section>

                {error && (
                    <p role="alert" className="mt-6 text-red-600">
                        {error}
                    </p>
                )}

                {result && (
                    <section className="mt-8">
                        <h2 className="text-xl font-semibold">
                            Search results
                        </h2>

                        <p className="mt-2 text-gray-600">
                            {result.message}
                        </p>

                        <div className="mt-4 space-y-2">
                            <p>Keywords: {result.keywords}</p>
                            <p>Total posts found: {result.total_posts_found}</p>
                            <p>Saved posts: {result.saved_posts}</p>
                            <p>Skipped posts: {result.skipped_posts}</p>
                        </div>
                    </section>
                )}

            </div>
        </main>
    );
}
