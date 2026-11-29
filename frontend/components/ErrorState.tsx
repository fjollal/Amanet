
interface ErrorStateProps {
    message: string;
}

export default function ErrorState({
    message
}: ErrorStateProps) {
    return (
        <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-6"
        >
            <h3 className="font-semibold text-red-800">
                Something went wrong
            </h3>

            <p className="mt-2 text-sm text-red-700">
                {message}
            </p>

            <p className="mt-2 text-sm text-red-600">
                Please try again.
            </p>
        </div>
    );
}
