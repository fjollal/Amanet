interface LoadingStateProps {
    title?: string;
    message?: string;
}

export default function LoadingState({
    title = "Searching for posts...",
    message = "Retrieving results from Bluesky."
}: LoadingStateProps) {
    return (
        <div
            role="status"
            className="flex flex-col items-center justify-center rounded-xl border border-gray-200 bg-white p-12"
        >
            <div
                aria-hidden="true"
                className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600"
            />

            <h3 className="mt-4 font-semibold text-gray-900">
                {title}
            </h3>

            <p className="mt-2 text-sm text-gray-500">
                {message}
            </p>
        </div>
    );
}