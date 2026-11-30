import type { PostResponse } from "../lib/types";
import SuggestionCard from "./SuggestionCard";

interface PostCardProps {
    post: PostResponse;
}

export default function PostCard({
    post
}: PostCardProps) {

    const formattedDate = post.posted_at
        ? new Date(post.posted_at).toLocaleString()
        : "Date unavailable";

    return (
        <article className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md">

            <div className="flex flex-wrap items-center justify-between gap-2">

                <h3 className="break-all font-semibold text-gray-900">
                    {post.author
                        ? `@${post.author}`
                        : "Unknown author"}
                </h3>

                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-medium capitalize text-blue-700">
                    {post.platform}
                </span>

            </div>

            <p className="mt-2 text-sm font-medium text-blue-700">
                Relevance score: {post.intent_score}/100
            </p>

            <p className="mt-1 text-xs text-gray-500">
                {formattedDate}
            </p>

            <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-700">
                {post.content}
            </p>

            {post.post_url && (
                <a
                    href={post.post_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 inline-block text-sm font-medium text-blue-600 hover:underline"
                >
                    View original post ↗
                </a>
            )}

            <SuggestionCard
                key={post.id}
                postId={post.id}
            />

        </article>
    );
}