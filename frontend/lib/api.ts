
import type {
    SearchRequest,
    SearchResponse,
    PostResponse,
    SearchResultResponse,
    SuggestionResponse,
    SuggestionUpdate
} from "./types";

const API_URL = "/backend";

export class ApiError extends Error {
    readonly statusCode: number;

    constructor(message: string, statusCode: number) {
        super(message);
        this.name = "ApiError";
        this.statusCode = statusCode;
    }
}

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

        throw new ApiError(
            typeof error?.detail === "string"
                ? error.detail
                : `Request failed with status ${response.status}`,
            response.status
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

export async function deleteSearch(searchId: number): Promise<void> {
    await request<{ message: string }>(`/searches/${searchId}`, {
        method: "DELETE"
    });
}

export async function clearSearchHistory(): Promise<void> {
    await request<{ message: string }>("/searches", {
        method: "DELETE"
    });
}

export async function getPosts(
    searchId: number
): Promise<PostResponse[]> {
    return request<PostResponse[]>(
        `/posts?search_id=${searchId}`
    );
}

export async function generateSuggestion(
    postId: number
): Promise<SuggestionResponse> {
    return request<SuggestionResponse>(
        `/posts/${postId}/suggest`,
        {
            method: "POST"
        }
    );
}

export async function getSuggestion(
    postId: number
): Promise<SuggestionResponse | null> {
    return request<SuggestionResponse | null>(
        `/posts/${postId}/suggestion`
    );
}

export async function updateSuggestion(
    suggestionId: number,
    data: SuggestionUpdate
): Promise<SuggestionResponse> {
    return request<SuggestionResponse>(
        `/suggestions/${suggestionId}`,
        {
            method: "PATCH",
            body: JSON.stringify(data)
        }
    );
}