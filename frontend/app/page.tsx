
"use client";

import { useEffect, useState } from "react";
import SearchForm from "../components/SearchForm";
import PostCard from "../components/PostCard";
import LoadingState from "../components/LoadingState";
import ErrorState from "../components/ErrorState";
import EmptyState from "../components/EmptyState";
import SearchHistory from "../components/SearchHistory";

import {
    search,
    getSearches,
    getPosts,
    deleteSearch,
    clearSearchHistory
} from "../lib/api";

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
    const [isHistoryMutating, setIsHistoryMutating] = useState(false);

    const [error, setError] = useState<string | null>(null);
    const [historyError, setHistoryError] = useState<string | null>(null);

    const [viewMode, setViewMode] =
        useState<"search" | "history" | null>(null);

    async function loadSearchHistory() {
        try {
            const response = await getSearches();
            setSearches(response);
            setHistoryError(null);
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

    async function refreshSearchHistory() {
        setIsHistoryLoading(true);
        setHistoryError(null);
        await loadSearchHistory();
    }

    useEffect(() => {
        let isActive = true;

        getSearches()
            .then((response) => {
                if (isActive) {
                    setSearches(response);
                    setHistoryError(null);
                }
            })
            .catch((err: unknown) => {
                if (isActive) {
                    setHistoryError(
                        err instanceof Error
                            ? err.message
                            : "Could not load search history"
                    );
                }
            })
            .finally(() => {
                if (isActive) {
                    setIsHistoryLoading(false);
                }
            });

        return () => {
            isActive = false;
        };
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

    function clearSelectedSearch() {
        setResult(null);
        setPosts([]);
        setSelectedSearchId(null);
        setSelectedKeywords(null);
        setViewMode(null);
        setError(null);
    }

    async function handleDeleteSearch(item: SearchResponse) {
        setHistoryError(null);
        setIsHistoryMutating(true);

        try {
            await deleteSearch(item.id);
            setSearches((current) =>
                current.filter((searchItem) => searchItem.id !== item.id)
            );

            if (selectedSearchId === item.id) {
                clearSelectedSearch();
            }
        } catch (err) {
            setHistoryError(
                err instanceof Error
                    ? err.message
                    : "Could not delete search"
            );
        } finally {
            setIsHistoryMutating(false);
        }
    }

    async function handleClearHistory() {
        setHistoryError(null);
        setIsHistoryMutating(true);

        try {
            await clearSearchHistory();
            setSearches([]);
            clearSelectedSearch();
        } catch (err) {
            setHistoryError(
                err instanceof Error
                    ? err.message
                    : "Could not clear search history"
            );
        } finally {
            setIsHistoryMutating(false);
        }
    }

    return (
        <main className="min-h-screen bg-gradient-to-br from-blue-50/70 via-slate-50 to-white text-slate-900">
            <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">

                <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-200/70">
                            <svg
                                aria-hidden="true"
                                className="h-6 w-6"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={1.8}
                            >
                                <circle cx="10.8" cy="10.8" r="6.8" />
                                <path d="m16 16 4.5 4.5M8 10.8h5.6M10.8 8v5.6" />
                            </svg>
                        </div>

                        <div>
                            <h1 className="text-3xl font-bold tracking-tight text-slate-900">
                                Amanet
                            </h1>
                            <p className="mt-1 text-sm text-slate-500 sm:text-base">
                                Social Listening Outreach Agent
                            </p>
                        </div>
                    </div>

                    <span className="inline-flex items-center gap-2 rounded-full border border-blue-100 bg-white/80 px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm">
                        <span className="h-2 w-2 rounded-full bg-sky-500" />
                        Bluesky search
                    </span>
                </header>

                <div className="grid items-start gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">

                    <SearchHistory
                        searches={searches}
                        selectedSearchId={selectedSearchId}
                        isLoading={isHistoryLoading}
                        isDisabled={isLoading || isHistoryMutating}
                        error={historyError}
                        onSelect={handleSelectSearch}
                        onDeleteSearch={handleDeleteSearch}
                        onClearHistory={handleClearHistory}
                        onRefresh={refreshSearchHistory}
                    />

                    <div className="min-w-0">

                        <section className="rounded-2xl border border-white bg-white/90 p-5 shadow-xl shadow-slate-200/50 ring-1 ring-slate-900/5 backdrop-blur sm:p-6">
                            <div className="mb-5">
                                <h2 className="text-lg font-semibold tracking-tight text-slate-900">
                                    Search social posts
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    Find conversations and explore relevant posts.
                                </p>
                            </div>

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
                                            <p className="mt-2 text-slate-600">
                                                {result.message}
                                            </p>

                                            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">

                                                <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm">
                                                    <p className="text-sm text-gray-500">
                                                        Total posts found
                                                    </p>
                                                    <p className="mt-1 text-2xl font-bold">
                                                        {result.total_posts_found}
                                                    </p>
                                                </div>

                                                <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm">
                                                    <p className="text-sm text-gray-500">
                                                        Saved posts
                                                    </p>
                                                    <p className="mt-1 text-2xl font-bold text-green-600">
                                                        {result.saved_posts}
                                                    </p>
                                                </div>

                                                <div className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm">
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
