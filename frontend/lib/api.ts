
import type {
    SearchRequest,
    SearchResponse,
    PostResponse,
    SearchResultResponse
} from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

async function request<T>(
    endpoint: string,
    options?: RequestInit
): Promise<T> {
    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...options?.headers
        }
    });

    if (!response.ok) {
        const error = await response.json().catch(() => null);

        throw new Error(
            typeof error?.detail === "string"
                ? error.detail
                : `Request failed with status ${response.status}`
        );
    }

    return response.json();
}

export async function search(
    keywords: string
): Promise<SearchResultResponse> {
    const body: SearchRequest = {
        keywords
    };

    return request<SearchResultResponse>("/search", {
        method: "POST",
        body: JSON.stringify(body)
    });
}

export async function getSearches(): Promise<SearchResponse[]> {
    return request<SearchResponse[]>("/searches");
}

export async function getPosts(
    searchId: number
): Promise<PostResponse[]> {
    return request<PostResponse[]>(
        `/posts?search_id=${searchId}`
    );
}
