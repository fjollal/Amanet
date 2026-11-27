
export interface SearchRequest {
    keywords: string;
}

export interface SearchResponse {
    id: number;
    keywords: string;
    created_at: string;
}

export interface PostResponse {
    id: number;
    platform: string;
    author: string | null;
    content: string;
    post_url: string | null;
    posted_at: string | null;
}

export interface SearchResultResponse {
    message: string;
    search_id: number;
    keywords: string;
    total_posts_found: number;
    saved_posts: number;
    skipped_posts: number;
    posts: PostResponse[];
}
