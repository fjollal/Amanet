
import type { SearchResponse } from "../lib/types";

interface SearchHistoryProps {
    searches: SearchResponse[];
    selectedSearchId: number | null;
    isLoading: boolean;
    isDisabled: boolean;
    error: string | null;
    onSelect: (search: SearchResponse) => Promise<void>;
    onRefresh: () => Promise<void>;
}

export default function SearchHistory({
    searches,
    selectedSearchId,
    isLoading,
    isDisabled,
    error,
    onSelect,
    onRefresh
}: SearchHistoryProps) {
    return (
        <aside className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">

            <div className="mb-4 flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-gray-900">
                    Search history
                </h2>

                <button
                    type="button"
                    onClick={() => void onRefresh()}
                    disabled={isLoading || isDisabled}
                    className="text-sm text-blue-600 hover:underline disabled:opacity-50"
                >
                    Refresh
                </button>
            </div>

            {isLoading && (
                <p role="status" className="text-sm text-gray-500">
                    Loading history...
                </p>
            )}

            {!isLoading && error && (
                <p role="alert" className="text-sm text-red-600">
                    {error}
                </p>
            )}

            {!isLoading && !error && searches.length === 0 && (
                <p className="text-sm text-gray-500">
                    No previous searches.
                </p>
            )}

            {!isLoading && !error && (
                <div className="max-h-[600px] space-y-2 overflow-y-auto">

                    {searches.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            disabled={isDisabled}
                            aria-pressed={selectedSearchId === item.id}
                            onClick={() => void onSelect(item)}
                            className={`w-full rounded-lg border p-3 text-left transition disabled:opacity-50 ${
                                selectedSearchId === item.id
                                    ? "border-blue-300 bg-blue-50"
                                    : "border-gray-200 hover:bg-gray-50"
                            }`}
                        >
                            <p className="break-words text-sm font-medium text-gray-900">
                                {item.keywords}
                            </p>

                            <p className="mt-1 text-xs text-gray-500">
                                {new Date(item.created_at).toLocaleString()}
                            </p>
                        </button>
                    ))}

                </div>
            )}

        </aside>
    );
}
