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
    await expect(page.getByText("No previous searches.")).toBeVisible();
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
