
"use client";

import { useEffect, useState } from "react";
import SearchForm from "../components/SearchForm";
import PostCard from "../components/PostCard";
import LoadingState from "../components/LoadingState";
import ErrorState from "../components/ErrorState";
import EmptyState from "../components/EmptyState";
import SearchHistory from "../components/SearchHistory";

import { search, getSearches, getPosts } from "../lib/api";

import type {
    SearchResultResponse,
    SearchResponse,
    PostResponse
} from "../lib/types";

export default function Home() {
    const [result, setResult] =
        useState<SearchResultResponse | null>(null);

    const [posts, setPosts] = useState<PostResponse[]>([]);

    const [searches, setSearches] =
        useState<SearchResponse[]>([]);

    const [selectedSearchId, setSelectedSearchId] =
        useState<number | null>(null);

    const [selectedKeywords, setSelectedKeywords] =
        useState<string | null>(null);

    const [isLoading, setIsLoading] = useState(false);
    const [isHistoryLoading, setIsHistoryLoading] = useState(true);

    const [error, setError] = useState<string | null>(null);
    const [historyError, setHistoryError] = useState<string | null>(null);

    const [viewMode, setViewMode] =
        useState<"search" | "history" | null>(null);

    async function loadSearchHistory() {
        setIsHistoryLoading(true);
        setHistoryError(null);

        try {
            const response = await getSearches();
            setSearches(response);
        } catch (err) {
            setHistoryError(
                err instanceof Error
                    ? err.message
                    : "Could not load search history"
            );
        } finally {
            setIsHistoryLoading(false);
        }
    }

    useEffect(() => {
        void loadSearchHistory();
    }, []);

    async function handleSearch(keywords: string) {
        setIsLoading(true);
        setError(null);
        setResult(null);
        setPosts([]);
        setSelectedSearchId(null);
        setSelectedKeywords(keywords);
        setViewMode("search");

        try {
            const response = await search(keywords);

            setResult(response);
            setPosts(response.posts);
            setSelectedSearchId(response.search_id);
            setSelectedKeywords(response.keywords);

            await loadSearchHistory();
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

    async function handleSelectSearch(item: SearchResponse) {
        setIsLoading(true);
        setError(null);
        setResult(null);
        setPosts([]);

        setSelectedSearchId(item.id);
        setSelectedKeywords(item.keywords);
        setViewMode("history");

        try {
            const response = await getPosts(item.id);
            setPosts(response);
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Could not load saved posts"
            );
        } finally {
            setIsLoading(false);
        }
    }

    return (
        <main className="min-h-screen bg-gray-50 text-gray-900">
            <div className="mx-auto max-w-7xl px-6 py-12">

                <header className="mb-8">
                    <h1 className="text-3xl font-bold">
                        Amanet
                    </h1>

                    <p className="mt-2 text-gray-500">
                        Social Listening Outreach Agent
                    </p>
                </header>

                <div className="grid items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">

                    <SearchHistory
                        searches={searches}
                        selectedSearchId={selectedSearchId}
                        isLoading={isHistoryLoading}
                        isDisabled={isLoading}
                        error={historyError}
                        onSelect={handleSelectSearch}
                        onRefresh={loadSearchHistory}
                    />

                    <div className="min-w-0">

                        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                            <h2 className="mb-4 text-lg font-semibold">
                                Search social posts
                            </h2>

                            <SearchForm
                                onSearch={handleSearch}
                                isLoading={isLoading}
                            />
                        </section>

                        <div className="mt-8" aria-busy={isLoading}>

                            {isLoading && (
                                <LoadingState
                                    title={
                                        viewMode === "history"
                                            ? "Loading saved posts..."
                                            : "Searching for posts..."
                                    }
                                    message={
                                        viewMode === "history"
                                            ? "Retrieving posts from search history."
                                            : "Retrieving results from Bluesky."
                                    }
                                />
                            )}

                            {!isLoading && error && (
                                <ErrorState message={error} />
                            )}

                            {!isLoading && !error && !viewMode && (
                                <EmptyState
                                    title="Start your first search"
                                    message="Enter keywords or hashtags, or select a previous search."
                                />
                            )}

                            {!isLoading && !error && viewMode && (
                                <section>

                                    <h2 className="text-xl font-semibold">
                                        {viewMode === "history"
                                            ? "Saved search results"
                                            : "Search results"}
                                    </h2>

                                    {result && (
                                        <>
                                            <p className="mt-2 text-gray-600">
                                                {result.message}
                                            </p>

                                            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">

                                                <div className="rounded-xl border border-gray-200 bg-white p-4">
                                                    <p className="text-sm text-gray-500">
                                                        Total posts found
                                                    </p>
                                                    <p className="mt-1 text-2xl font-bold">
                                                        {result.total_posts_found}
                                                    </p>
                                                </div>

                                                <div className="rounded-xl border border-gray-200 bg-white p-4">
                                                    <p className="text-sm text-gray-500">
                                                        Saved posts
                                                    </p>
                                                    <p className="mt-1 text-2xl font-bold text-green-600">
                                                        {result.saved_posts}
                                                    </p>
                                                </div>

                                                <div className="rounded-xl border border-gray-200 bg-white p-4">
                                                    <p className="text-sm text-gray-500">
                                                        Skipped posts
                                                    </p>
                                                    <p className="mt-1 text-2xl font-bold text-amber-600">
                                                        {result.skipped_posts}
                                                    </p>
                                                </div>

                                            </div>
                                        </>
                                    )}

                                    <p className="mt-4 text-sm text-gray-500">
                                        Keywords: {selectedKeywords}
                                    </p>

                                    {viewMode === "history" && (
                                        <p className="mt-1 text-sm text-gray-500">
                                            Saved posts: {posts.length}
                                        </p>
                                    )}

                                    <div className="mt-6">
                                        {posts.length === 0 ? (
                                            <EmptyState
                                                title={
                                                    viewMode === "history"
                                                        ? "No saved posts"
                                                        : result?.total_posts_found === 0
                                                            ? "No posts found"
                                                            : "No new posts found"
                                                }
                                                message={
                                                    viewMode === "history"
                                                        ? "There are no saved posts associated with this search."
                                                        : result?.total_posts_found === 0
                                                            ? "Try different keywords or hashtags."
                                                            : "Matching posts may already be saved. Try different keywords."
                                                }
                                            />
                                        ) : (
                                            <div className="grid gap-4">
                                                {posts.map((post) => (
                                                    <PostCard
                                                        key={post.id}
                                                        post={post}
                                                    />
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                </section>
                            )}

                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
}
