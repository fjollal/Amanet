import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
    await page.route("**/backend/searches", (route) =>
        route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify([])
        })
    );

    await page.goto("/");
    await expect(page.getByText("No previous searches yet.")).toBeVisible();
});

test("keeps Search disabled until keywords are entered", async ({ page }) => {
    const keywords = page.getByRole("textbox", {
        name: "Search keywords or hashtags"
    });
    const searchButton = page.getByRole("button", { name: "Search" });

    await expect(searchButton).toBeDisabled();
    await keywords.fill("   ");
    await expect(searchButton).toBeDisabled();
    await keywords.fill("climate");
    await expect(searchButton).toBeEnabled();
});

test("shows loading state and results from a same-origin search request", async ({
    page
}) => {
    let releaseSearch!: () => void;
    const searchResponseGate = new Promise<void>((resolve) => {
        releaseSearch = resolve;
    });

    await page.route("**/backend/search", async (route) => {
        await searchResponseGate;
        await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
                message: "Search completed",
                search_id: 1,
                keywords: "#climate",
                total_posts_found: 2,
                saved_posts: 1,
                skipped_posts: 1,
                posts: []
            })
        });
    });

    const keywords = page.getByRole("textbox", {
        name: "Search keywords or hashtags"
    });
    await keywords.fill("  #climate  ");

    const searchRequestPromise = page.waitForRequest(
        (request) =>
            new URL(request.url()).pathname === "/backend/search" &&
            request.method() === "POST"
    );
    await page.getByRole("button", { name: "Search" }).click();

    const searchRequest = await searchRequestPromise;
    expect(new URL(searchRequest.url()).origin).toBe(
        new URL(page.url()).origin
    );
    expect(searchRequest.postDataJSON()).toEqual({ keywords: "#climate" });

    await expect(page.getByRole("button", { name: "Searching..." })).toBeDisabled();
    await expect(page.getByRole("textbox")).toBeDisabled();
    await expect(page.getByRole("status")).toContainText(
        "Searching for posts..."
    );

    releaseSearch();

    await expect(
        page.getByRole("heading", { name: "Search results" })
    ).toBeVisible();
    await expect(page.getByText("Keywords: #climate")).toBeVisible();
    await expect(page.getByText("2", { exact: true })).toBeVisible();
});

test("shows a suggestion card for a post and renders the generated draft", async ({
    page
}) => {
    await page.route("**/backend/search", (route) =>
        route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
                message: "Search completed",
                search_id: 7,
                keywords: "community",
                total_posts_found: 1,
                saved_posts: 1,
                skipped_posts: 0,
                posts: [
                    {
                        id: 42,
                        platform: "bluesky",
                        author: "community_user",
                        content: "How can we support our local community?",
                        post_url: "https://bsky.app/profile/example/post/42",
                        posted_at: "2026-01-10T12:00:00Z",
                        intent_score: 90
                    }
                ]
            })
        })
    );

    await page.route("**/backend/posts/42/suggestion", (route) =>
        route.fulfill({
            status: 200,
            contentType: "application/json",
            body: "null"
        })
    );

    await page.route("**/backend/posts/42/suggest", (route) =>
        route.fulfill({
            status: 201,
            contentType: "application/json",
            body: JSON.stringify({
                id: 99,
                post_id: 42,
                suggested_message: "Here is a thoughtful draft.",
                status: "draft",
                created_at: "2026-01-10T12:01:00Z"
            })
        })
    );

    await page
        .getByRole("textbox", { name: "Search keywords or hashtags" })
        .fill("community");
    await page.getByRole("button", { name: "Search" }).click();

    await expect(
        page.getByText("How can we support our local community?")
    ).toBeVisible();
    await expect(
        page.getByText("Relevance score: 90/100")
    ).toBeVisible();
    await expect(
        page.getByRole("heading", { name: "Reply suggestion" })
    ).toBeVisible();
    await page.getByRole("button", { name: "Generate suggestion" }).click();
    await expect(
        page.getByRole("heading", { name: "AI suggestion" })
    ).toBeVisible();
    await expect(
        page.getByText("Here is a thoughtful draft.")
    ).toBeVisible();
});

test("shows an API error and re-enables the search form", async ({ page }) => {
    await page.route("**/backend/search", (route) =>
        route.fulfill({
            status: 503,
            contentType: "application/json",
            body: JSON.stringify({ detail: "Backend unavailable" })
        })
    );

    await page
        .getByRole("textbox", { name: "Search keywords or hashtags" })
        .fill("climate");
    await page.getByRole("button", { name: "Search" }).click();

    await expect(
        page.getByRole("alert").filter({ hasText: "Something went wrong" })
    ).toContainText("Backend unavailable");
    await expect(page.getByRole("button", { name: "Search" })).toBeEnabled();
    await expect(
        page.getByRole("textbox", { name: "Search keywords or hashtags" })
    ).toBeEnabled();
});

test("deletes one history item without deleting the others", async ({
    page
}) => {
    let searches = [
        { id: 11, keywords: "climate", created_at: "2026-11-29T10:00:00Z" },
        { id: 12, keywords: "energy", created_at: "2026-11-29T11:00:00Z" }
    ];

    await page.route("**/backend/searches**", async (route) => {
        const request = route.request();
        const pathname = new URL(request.url()).pathname;

        if (request.method() === "GET") {
            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify(searches)
            });
            return;
        }

        if (request.method() === "DELETE" && pathname === "/backend/searches/11") {
            searches = searches.filter((item) => item.id !== 11);
            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify({ message: "Search and related data deleted" })
            });
            return;
        }

        await route.fallback();
    });

    await page.reload();
    await expect(page.getByText("climate", { exact: true })).toBeVisible();
    await expect(page.getByText("energy", { exact: true })).toBeVisible();

    page.on("dialog", (dialog) => dialog.accept());
    const deleteRequest = page.waitForRequest(
        (request) =>
            request.method() === "DELETE" &&
            new URL(request.url()).pathname === "/backend/searches/11"
    );
    await page.getByRole("button", { name: "Delete search climate" }).click();

    await deleteRequest;
    await expect(page.getByText("climate", { exact: true })).toHaveCount(0);
    await expect(page.getByText("energy", { exact: true })).toBeVisible();
});

test("clears all search history after confirmation", async ({ page }) => {
    let searches = [
        { id: 21, keywords: "climate", created_at: "2026-11-29T10:00:00Z" },
        { id: 22, keywords: "energy", created_at: "2026-11-29T11:00:00Z" }
    ];

    await page.route("**/backend/searches**", async (route) => {
        const request = route.request();
        const pathname = new URL(request.url()).pathname;

        if (request.method() === "GET") {
            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify(searches)
            });
            return;
        }

        if (request.method() === "DELETE" && pathname === "/backend/searches") {
            searches = [];
            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify({ message: "Search history and related data deleted" })
            });
            return;
        }

        await route.fallback();
    });

    await page.reload();
    await expect(page.getByText("climate", { exact: true })).toBeVisible();
    await expect(page.getByText("energy", { exact: true })).toBeVisible();

    page.on("dialog", (dialog) => dialog.accept());
    const deleteRequest = page.waitForRequest(
        (request) =>
            request.method() === "DELETE" &&
            new URL(request.url()).pathname === "/backend/searches"
    );
    await page.getByRole("button", { name: "Clear history" }).click();

    await deleteRequest;
    await expect(page.getByText("No previous searches yet.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Clear history" })).toHaveCount(0);
});
