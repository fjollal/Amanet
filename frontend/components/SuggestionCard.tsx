"use client";

import { useEffect, useState } from "react";

import {
    ApiError,
    generateSuggestion,
    getSuggestion,
    updateSuggestion
} from "../lib/api";

import type {
    SuggestionResponse
} from "../lib/types";

interface SuggestionCardProps {
    postId: number;
}

export default function SuggestionCard({
    postId
}: SuggestionCardProps) {

    const [suggestion, setSuggestion] =
        useState<SuggestionResponse | null>(null);

    const [message, setMessage] = useState("");
    const [isLoading, setIsLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [isCopied, setIsCopied] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isTemporaryError, setIsTemporaryError] = useState(false);
    const [hasLoadError, setHasLoadError] = useState(false);
    const [retryCount, setRetryCount] = useState(0);

    useEffect(() => {
        let active = true;

        async function loadSuggestion() {
            try {
                const result = await getSuggestion(postId);

                if (!active) return;

                setSuggestion(result);
                setMessage(result?.suggested_message ?? "");
                setHasLoadError(false);

            } catch {
                if (active) {
                    setError("Could not load suggestion");
                    setHasLoadError(true);
                }
            } finally {
                if (active) {
                    setIsLoading(false);
                }
            }
        }

        void loadSuggestion();

        return () => {
            active = false;
        };
    }, [postId, retryCount]);

    async function handleGenerate() {
        setIsLoading(true);
        setError(null);
        setIsTemporaryError(false);
        setIsCopied(false);

        try {
            const result = await generateSuggestion(postId);

            setSuggestion(result);
            setMessage(result.suggested_message);

        } catch (err) {
            setIsTemporaryError(
                err instanceof ApiError && err.statusCode === 503
            );
            setError(
                err instanceof Error
                    ? err.message
                    : "Could not generate suggestion"
            );
        } finally {
            setIsLoading(false);
        }
    }

    async function handleUpdate(
        status: "draft" | "approved"
    ) {
        if (!suggestion || !message.trim()) return;

        setIsLoading(true);
        setError(null);
        setIsTemporaryError(false);
        setIsCopied(false);

        try {
            const result = await updateSuggestion(
                suggestion.id,
                {
                    suggested_message: message.trim(),
                    status
                }
            );

            setSuggestion(result);
            setMessage(result.suggested_message);
            setIsEditing(false);

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Could not update suggestion"
            );
        } finally {
            setIsLoading(false);
        }
    }

    async function handleCopy() {
        try {
            await navigator.clipboard.writeText(message);
            setIsCopied(true);
            setError(null);

        } catch {
            setError("Could not copy suggestion");
        }
    }

    function handleRetry() {
        setError(null);
        setIsLoading(true);
        setRetryCount((previous) => previous + 1);
    }

    const isApproved = suggestion?.status === "approved";

    return (
        <section className="mt-5 border-t border-gray-200 pt-4">

            {error && (
                <p
                    role={isTemporaryError ? "status" : "alert"}
                    className={`mb-3 rounded-lg p-3 text-sm ${
                        isTemporaryError
                            ? "bg-amber-50 text-amber-800"
                            : "bg-red-50 text-red-700"
                    }`}
                >
                    {error}
                </p>
            )}

            {isLoading && (
                <p
                    role="status"
                    className="mb-3 text-sm text-gray-500"
                >
                    Processing suggestion...
                </p>
            )}

            {hasLoadError && (
                <button
                    type="button"
                    disabled={isLoading}
                    onClick={handleRetry}
                    className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm disabled:opacity-50"
                >
                    Retry
                </button>
            )}

            {!suggestion && !hasLoadError && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4">
                    <h4 className="font-semibold text-gray-900">
                        Reply suggestion
                    </h4>
                    <p className="mt-1 text-sm text-gray-600">
                        Generate an AI-assisted draft for this post.
                    </p>
                    <button
                        type="button"
                        onClick={handleGenerate}
                        disabled={isLoading}
                        className="mt-3 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                    >
                        {isLoading
                            ? "Please wait..."
                            : isTemporaryError
                                ? "Try again"
                                : "Generate suggestion"}
                    </button>
                </div>
            )}

            {suggestion && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-4">

                    <div className="flex items-center justify-between gap-2">

                        <h4 className="font-semibold text-gray-900">
                            AI suggestion
                        </h4>

                        <span
                            className={`rounded-full px-3 py-1 text-xs font-medium ${
                                isApproved
                                    ? "bg-green-100 text-green-700"
                                    : "bg-amber-100 text-amber-700"
                            }`}
                        >
                            {isApproved ? "Approved" : "Draft"}
                        </span>

                    </div>

                    <p className="mt-2 text-xs text-gray-500">
                        {isApproved
                            ? "Approved by human reviewer"
                            : "Draft: requires human review"}
                    </p>

                    {isEditing ? (
                        <textarea
                            aria-label="Edit suggestion"
                            value={message}
                            onChange={(event) => {
                                setMessage(event.target.value);
                                setIsCopied(false);
                            }}
                            disabled={isLoading}
                            maxLength={2000}
                            rows={4}
                            className="mt-3 w-full rounded-lg border border-gray-300 bg-white p-3 text-sm text-gray-900"
                        />
                    ) : (
                        <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-700">
                            {message}
                        </p>
                    )}

                    <div className="mt-4 flex flex-wrap gap-2">

                        {!isApproved && (
                            <>
                                {isEditing ? (
                                    <>
                                        <button
                                            type="button"
                                            disabled={
                                                isLoading ||
                                                !message.trim()
                                            }
                                            onClick={() =>
                                                handleUpdate("draft")
                                            }
                                            className="rounded-lg bg-indigo-600 px-3 py-2 text-sm text-white disabled:opacity-50"
                                        >
                                            Save changes
                                        </button>

                                        <button
                                            type="button"
                                            disabled={isLoading}
                                            onClick={() => {
                                                setMessage(
                                                    suggestion.suggested_message
                                                );
                                                setIsEditing(false);
                                                setError(null);
                                            }}
                                            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                                        >
                                            Cancel
                                        </button>
                                    </>
                                ) : (
                                    <button
                                        type="button"
                                        disabled={isLoading}
                                        onClick={() => {
                                            setIsEditing(true);
                                            setIsCopied(false);
                                        }}
                                        className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm disabled:opacity-50"
                                    >
                                        Edit
                                    </button>
                                )}
                            </>
                        )}

                        <button
                            type="button"
                            disabled={isLoading || isEditing}
                            onClick={handleCopy}
                            className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm disabled:opacity-50"
                        >
                            {isCopied ? "Copied!" : "Copy"}
                        </button>

                        {!isApproved && (
                            <button
                                type="button"
                                disabled={
                                    isLoading ||
                                    isEditing ||
                                    !message.trim()
                                }
                                onClick={() =>
                                    handleUpdate("approved")
                                }
                                className="rounded-lg bg-green-600 px-3 py-2 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
                            >
                                Approve
                            </button>
                        )}

                    </div>

                </div>
            )}

        </section>
    );
}