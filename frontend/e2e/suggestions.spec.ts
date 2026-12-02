import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const mockPost = {
    id: 42,
    platform: "bluesky",
    author: "test_user",
    content: "We finally bought our first house!",
    post_url: "https://bsky.app/profile/example/post/42",
    posted_at: "2026-11-29T10:00:00Z",
    intent_score: 60
};

const mockSuggestion = {
    id: 99,
    post_id: 42,
    suggested_message: "Congratulations on your new home!",
    status: "draft" as const,
    created_at: "2026-11-29T10:01:00Z"
};

type Suggestion = Omit<typeof mockSuggestion, "status"> & {
    status: "draft" | "approved";
};

async function mockSuggestionResponse(
    page: Page,
    suggestion: Suggestion | null = mockSuggestion
) {
    await page.route(
        "**/backend/posts/42/suggestion",
        (route) => route.fulfill({ json: suggestion })
    );
}

async function searchForPost(page: Page) {
    await page
        .getByRole("textbox", {
            name: "Search keywords or hashtags"
        })
        .fill("new house");

    await page.getByRole("button", {
        name: "Search",
        exact: true
    }).click();

    await expect(
        page.getByText(mockPost.content, { exact: true })
    ).toBeVisible();
}

test.beforeEach(async ({ page }) => {
    await page.route("**/backend/searches", (route) =>
        route.fulfill({ json: [] })
    );

    await page.route("**/backend/search", (route) =>
        route.fulfill({
            json: {
                message: "Search completed",
                search_id: 7,
                keywords: "new house",
                total_posts_found: 1,
                saved_posts: 1,
                skipped_posts: 0,
                posts: [mockPost]
            }
        })
    );

    await page.goto("/");
});


test("should edit and save a suggestion", async ({ page }) => {
    const updatedMessage =
        "Wishing you happiness in your new home!";

    await mockSuggestionResponse(page);

    await page.route(
        "**/backend/suggestions/99",
        async (route) => {
            expect(route.request().method()).toBe("PATCH");

            expect(route.request().postDataJSON()).toEqual({
                suggested_message: updatedMessage,
                status: "draft"
            });

            await route.fulfill({
                json: {
                    ...mockSuggestion,
                    suggested_message: updatedMessage
                }
            });
        }
    );

    await searchForPost(page);

    await page.getByRole("button", {
        name: "Edit",
        exact: true
    }).click();

    await page.getByRole("textbox", {
        name: "Edit suggestion"
    }).fill(updatedMessage);

    await page.getByRole("button", {
        name: "Save changes"
    }).click();

    await expect(
        page.getByText(updatedMessage, { exact: true })
    ).toBeVisible();

    await expect(
        page.getByRole("textbox", {
            name: "Edit suggestion"
        })
    ).toHaveCount(0);

    await expect(
        page.getByText("Draft", { exact: true })
    ).toBeVisible();
});


test("should cancel editing without saving changes", async ({ page }) => {
    await mockSuggestionResponse(page);

    let updateRequests = 0;

    await page.route(
        "**/backend/suggestions/99",
        async (route) => {
            updateRequests++;
            await route.fulfill({ json: mockSuggestion });
        }
    );

    await searchForPost(page);

    await page.getByRole("button", {
        name: "Edit",
        exact: true
    }).click();

    await page.getByRole("textbox", {
        name: "Edit suggestion"
    }).fill("This message should not be saved.");

    await page.getByRole("button", {
        name: "Cancel",
        exact: true
    }).click();

    await expect(
        page.getByText(
            mockSuggestion.suggested_message,
            { exact: true }
        )
    ).toBeVisible();

    await expect(
        page.getByRole("textbox", {
            name: "Edit suggestion"
        })
    ).toHaveCount(0);

    expect(updateRequests).toBe(0);
});


test("should approve a draft suggestion", async ({ page }) => {
    await mockSuggestionResponse(page);

    await page.route(
        "**/backend/suggestions/99",
        async (route) => {
            expect(route.request().method()).toBe("PATCH");

            expect(route.request().postDataJSON()).toEqual({
                suggested_message:
                    mockSuggestion.suggested_message,
                status: "approved"
            });

            await route.fulfill({
                json: {
                    ...mockSuggestion,
                    status: "approved"
                }
            });
        }
    );

    await searchForPost(page);

    await page.getByRole("button", {
        name: "Approve",
        exact: true
    }).click();

    await expect(
        page.getByText("Approved", { exact: true })
    ).toBeVisible();

    await expect(
        page.getByText("Approved by human reviewer")
    ).toBeVisible();
});


test("should prevent editing an approved suggestion", async ({ page }) => {
    await mockSuggestionResponse(page, {
        ...mockSuggestion,
        status: "approved"
    });

    await searchForPost(page);

    await expect(
        page.getByText("Approved", { exact: true })
    ).toBeVisible();

    await expect(
        page.getByRole("button", {
            name: "Edit",
            exact: true
        })
    ).toHaveCount(0);

    await expect(
        page.getByRole("button", {
            name: "Approve",
            exact: true
        })
    ).toHaveCount(0);

    await expect(
        page.getByRole("button", {
            name: "Copy",
            exact: true
        })
    ).toBeEnabled();
});


test("should copy the suggestion to clipboard", async ({
    page,
    context
}) => {
    await context.grantPermissions([
        "clipboard-read",
        "clipboard-write"
    ]);

    await mockSuggestionResponse(page);
    await searchForPost(page);

    await page.getByRole("button", {
        name: "Copy",
        exact: true
    }).click();

    await expect(
        page.getByRole("button", {
            name: "Copied!",
            exact: true
        })
    ).toBeVisible();

    const clipboardText = await page.evaluate(
        () => navigator.clipboard.readText()
    );

    expect(clipboardText).toBe(
        mockSuggestion.suggested_message
    );
});


test("should prevent saving an empty suggestion", async ({ page }) => {
    await mockSuggestionResponse(page);
    await searchForPost(page);

    await page.getByRole("button", {
        name: "Edit",
        exact: true
    }).click();

    const editor = page.getByRole("textbox", {
        name: "Edit suggestion"
    });

    const saveButton = page.getByRole("button", {
        name: "Save changes"
    });

    await editor.fill("");
    await expect(saveButton).toBeDisabled();

    await editor.fill("   ");
    await expect(saveButton).toBeDisabled();

    await editor.fill("Valid suggestion.");
    await expect(saveButton).toBeEnabled();
});


test("should handle AI generation failure", async ({ page }) => {
    await mockSuggestionResponse(page, null);

    await page.route(
        "**/backend/posts/42/suggest",
        (route) =>
            route.fulfill({
                status: 502,
                json: {
                    detail: "Failed to generate AI suggestion"
                }
            })
    );

    await searchForPost(page);

    const generateButton = page.getByRole("button", {
        name: "Generate suggestion"
    });

    await generateButton.click();

    await expect(
        page.locator("p[role='alert']")
    ).toContainText("Failed to generate AI suggestion");

    await expect(generateButton).toBeEnabled();

    await expect(
        page.getByRole("heading", {
            name: "AI suggestion",
            exact: true
        })
    ).toHaveCount(0);
});

test("should show temporary AI failures as a recoverable notice", async ({
    page
}) => {
    await mockSuggestionResponse(page, null);

    let attempts = 0;
    await page.route(
        "**/backend/posts/42/suggest",
        async (route) => {
            attempts += 1;

            if (attempts === 1) {
                await route.fulfill({
                    status: 503,
                    json: {
                        detail: (
                            "AI suggestions are temporarily unavailable. "
                            + "No draft was saved. Please try again shortly."
                        )
                    }
                });
                return;
            }

            await route.fulfill({ json: mockSuggestion });
        }
    );

    await searchForPost(page);

    const generateButton = page.getByRole("button", {
        name: "Generate suggestion"
    });
    await generateButton.click();

    const notice = page.getByRole("status").filter({
        hasText: "AI suggestions are temporarily unavailable"
    });
    await expect(notice).toBeVisible();
    await expect(notice).toHaveClass(/bg-amber-50/);

    const retryButton = page.getByRole("button", {
        name: "Try again"
    });
    await retryButton.click();

    await expect(
        page.getByRole("heading", {
            name: "AI suggestion",
            exact: true
        })
    ).toBeVisible();
});


test("should handle suggestion update failure", async ({ page }) => {
    await mockSuggestionResponse(page);

    await page.route(
        "**/backend/suggestions/99",
        (route) =>
            route.fulfill({
                status: 500,
                json: {
                    detail: "Failed to update suggestion"
                }
            })
    );

    await searchForPost(page);

    await page.getByRole("button", {
        name: "Edit",
        exact: true
    }).click();

    const editor = page.getByRole("textbox", {
        name: "Edit suggestion"
    });

    await editor.fill("Updated suggestion.");

    const saveButton = page.getByRole("button", {
        name: "Save changes"
    });

    await saveButton.click();

    await expect(
        page.locator("p[role='alert']")
    ).toContainText("Failed to update suggestion");

    await expect(editor).toHaveValue("Updated suggestion.");
    await expect(saveButton).toBeEnabled();

    await expect(
        page.getByText("Draft", { exact: true })
    ).toBeVisible();
});


test("should restore an approved suggestion after refresh", async ({ page }) => {
    let storedSuggestion: Suggestion = {
        ...mockSuggestion
    };

    await page.route(
        "**/backend/posts/42/suggestion",
        (route) =>
            route.fulfill({
                json: storedSuggestion
            })
    );

    await page.route(
        "**/backend/suggestions/99",
        async (route) => {
            expect(route.request().method()).toBe("PATCH");

            const body = route.request().postDataJSON();

            expect(body.status).toBe("approved");

            storedSuggestion = {
                ...storedSuggestion,
                suggested_message: body.suggested_message,
                status: body.status
            };

            await route.fulfill({
                json: storedSuggestion
            });
        }
    );

    await page.route(
        "**/backend/searches",
        (route) =>
            route.fulfill({
                json: [
                    {
                        id: 7,
                        keywords: "new house",
                        created_at: "2026-11-29T10:00:00Z"
                    }
                ]
            })
    );

    await page.route(
        "**/backend/posts?search_id=7",
        (route) =>
            route.fulfill({ json: [mockPost] })
    );

    await searchForPost(page);

    await page.getByRole("button", {
        name: "Approve",
        exact: true
    }).click();

    await expect(
        page.getByText("Approved", { exact: true })
    ).toBeVisible();

    await page.reload();

    await page.getByRole("button", {
        name: /^new house/
    }).click();

    await expect(
        page.getByText("Approved", { exact: true })
    ).toBeVisible();

    await expect(
        page.getByText(
            storedSuggestion.suggested_message,
            { exact: true }
        )
    ).toBeVisible();

    await expect(
        page.getByRole("button", {
            name: "Edit",
            exact: true
        })
    ).toHaveCount(0);
});


test("should retry failed suggestion retrieval", async ({ page }) => {
    let shouldSucceed = false;

    await page.route(
        "**/backend/posts/42/suggestion",
        async (route) => {
            if (shouldSucceed) {
                return route.fulfill({
                    json: mockSuggestion
                });
            }

            await route.fulfill({
                status: 500,
                json: {
                    detail: "Could not load suggestion"
                }
            });
        }
    );

    await searchForPost(page);

    await expect(
        page.locator("p[role='alert']")
    ).toContainText("Could not load suggestion");

    shouldSucceed = true;
    await page.getByRole("button", {
        name: "Retry",
        exact: true
    }).click();

    await expect(
        page.getByText(
            mockSuggestion.suggested_message,
            { exact: true }
        )
    ).toBeVisible();

    await expect(
        page.locator("p[role='alert']")
    ).toHaveCount(0);

    await expect(
        page.getByRole("button", {
            name: "Retry",
            exact: true
        })
    ).toHaveCount(0);
});

test("should approve a suggestion without initiating a publishing request", async ({ page }) => {
    const unexpectedRequests: string[] = [];

    await page.route("**/*", async (route) => {
        const request = route.request();
        const method = request.method();
        const url = new URL(request.url());

        const isWriteRequest = [
            "POST",
            "PUT",
            "PATCH",
            "DELETE"
        ].includes(method);

        const isAllowedRequest =
            url.origin === new URL(page.url()).origin &&
            (
                (method === "POST" &&
                    url.pathname === "/backend/search") ||
                (method === "PATCH" &&
                    url.pathname === "/backend/suggestions/99")
            );

        if (isWriteRequest && !isAllowedRequest) {
            unexpectedRequests.push(
                `${method} ${request.url()}`
            );

            await route.abort();
            return;
        }

        await route.fallback();
    });

    await mockSuggestionResponse(page);

    await page.route(
        "**/backend/suggestions/99",
        async (route) => {
            expect(route.request().method()).toBe("PATCH");

            expect(route.request().postDataJSON()).toEqual({
                suggested_message:
                    mockSuggestion.suggested_message,
                status: "approved"
            });

            await route.fulfill({
                json: {
                    ...mockSuggestion,
                    status: "approved"
                }
            });
        }
    );

    await searchForPost(page);

    await expect(
        page.getByText("Draft: requires human review")
    ).toBeVisible();

    await expect(
        page.getByRole("button", {
            name: /^(send|publish|post reply)$/i
        })
    ).toHaveCount(0);

    await page.getByRole("button", {
        name: "Approve",
        exact: true
    }).click();

    await expect(
        page.getByText("Approved", { exact: true })
    ).toBeVisible();

    await expect(
        page.getByRole("button", {
            name: /^(send|publish|post reply)$/i
        })
    ).toHaveCount(0);

    expect(unexpectedRequests).toEqual([]);
});