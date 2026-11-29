
import type { SearchResponse } from "../lib/types";

interface SearchHistoryProps {
    searches: SearchResponse[];
    selectedSearchId: number | null;
    isLoading: boolean;
    isDisabled: boolean;
    error: string | null;
    onSelect: (search: SearchResponse) => Promise<void>;
    onDeleteSearch: (search: SearchResponse) => Promise<void>;
    onClearHistory: () => Promise<void>;
    onRefresh: () => Promise<void>;
}

export default function SearchHistory({
    searches,
    selectedSearchId,
    isLoading,
    isDisabled,
    error,
    onSelect,
    onDeleteSearch,
    onClearHistory,
    onRefresh
}: SearchHistoryProps) {
    return (
        <aside className="rounded-2xl border border-white bg-white/90 p-4 shadow-xl shadow-slate-200/50 ring-1 ring-slate-900/5 backdrop-blur">

            <div className="mb-4 flex items-start justify-between gap-2">
                <div>
                    <h2 className="text-base font-semibold tracking-tight text-slate-900">
                        Search history
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                        Recent searches
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    {searches.length > 0 && (
                        <button
                            type="button"
                            aria-label="Clear history"
                            onClick={() => {
                                if (window.confirm(
                                    "Delete all search history, saved posts, and reply drafts?"
                                )) {
                                    void onClearHistory();
                                }
                            }}
                            disabled={isLoading || isDisabled}
                            className="rounded-lg px-2 py-1 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                        >
                            Clear
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={() => void onRefresh()}
                        disabled={isLoading || isDisabled}
                        className="rounded-lg px-2 py-1 text-xs font-medium text-blue-700 transition hover:bg-blue-50 disabled:opacity-50"
                    >
                        Refresh
                    </button>
                </div>
            </div>

            {isLoading && (
                <p role="status" className="rounded-xl bg-slate-50 px-3 py-4 text-center text-sm text-slate-500">
                    Loading history...
                </p>
            )}

            {!isLoading && error && (
                <p role="alert" className="rounded-xl bg-red-50 px-3 py-4 text-sm text-red-700">
                    {error}
                </p>
            )}

            {!isLoading && !error && searches.length === 0 && (
                <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-3 py-5 text-center text-sm text-slate-500">
                    No previous searches yet.
                </p>
            )}

            {!isLoading && !error && (
                <div className="max-h-[600px] space-y-2 overflow-y-auto pr-1">

                    {searches.map((item) => (
                        <div key={item.id} className="flex items-stretch gap-2">
                            <button
                                type="button"
                                disabled={isDisabled}
                                aria-pressed={selectedSearchId === item.id}
                                onClick={() => void onSelect(item)}
                                className={`min-w-0 flex-1 rounded-xl border p-3 text-left transition disabled:opacity-50 ${
                                selectedSearchId === item.id
                                    ? "border-blue-200 bg-blue-50/80 shadow-sm"
                                    : "border-slate-200 bg-white hover:border-blue-200 hover:bg-blue-50/40"
                                }`}
                            >
                                <p className="break-words text-sm font-medium text-slate-800">
                                    {item.keywords}
                                </p>

                                <p className="mt-1 text-xs text-slate-400">
                                    {new Date(item.created_at).toLocaleString()}
                                </p>
                            </button>

                            <button
                                type="button"
                                aria-label={`Delete search ${item.keywords}`}
                                disabled={isDisabled}
                                onClick={() => {
                                    if (window.confirm(
                                        `Delete "${item.keywords}" and its saved posts and reply drafts?`
                                    )) {
                                        void onDeleteSearch(item);
                                    }
                                }}
                                title="Delete search"
                                className="shrink-0 rounded-xl border border-transparent px-2.5 text-red-400 transition hover:border-red-100 hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200 disabled:opacity-50"
                            >
                                <svg
                                    aria-hidden="true"
                                    className="h-4 w-4"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                    strokeWidth={1.8}
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        d="M4 7h16m-10 4v6m4-6v6M6 7l1 14h10l1-14M9 7V4h6v3"
                                    />
                                </svg>
                            </button>
                        </div>
                    ))}

                </div>
            )}

        </aside>
    );
}
