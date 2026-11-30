const { test, expect } = require("@playwright/test");

test.describe("StudentHub Core E2E Flows", () => {
  test("1. Login flow redirects authenticated student to feed", async ({ page }) => {
    await page.goto("/login.html?demo=1", { waitUntil: "domcontentloaded" });

    await page.fill("#login-email", "ahmed.alaa@eng.cu.edu.eg");
    await page.fill("#login-password", "123456");

    await Promise.all([
      page.waitForURL("**/index.html", { waitUntil: "domcontentloaded" }),
      page.click("#student-login-form button[type='submit']")
    ]);

    await expect(page.locator("#news-feed-container")).toBeVisible();
    await expect(page.locator(".sh-post-card").first()).toBeVisible();
  });

  test("2. Create post flow publishes new post into news feed", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        "sh_session",
        JSON.stringify({
          isAuthenticated: true,
          role: "student",
          verification_status: "approved",
          userId: 101,
          name: "أحمد علاء الدين"
        })
      );
    });

    await page.goto("/index.html", { waitUntil: "domcontentloaded" });
    const postText = `Playwright test post ${Date.now()}`;

    await page.fill("#new-post-content", postText);
    await page.click("#publish-post-btn");

    await expect(page.locator("#news-feed-container")).toContainText(postText);
  });

  test("3. Chat flow sends message in split messenger view", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        "sh_session",
        JSON.stringify({
          isAuthenticated: true,
          role: "student",
          verification_status: "approved",
          userId: 101,
          name: "أحمد علاء الدين"
        })
      );
    });

    await page.goto("/index.html", { waitUntil: "domcontentloaded" });

    // Switch to chat tab
    await page.click('[data-student-tab="chat"]');
    await expect(page.locator("#split-chat-text-input")).toBeVisible();

    const chatText = `Playwright chat msg ${Date.now()}`;
    await page.fill("#split-chat-text-input", chatText);
    await page.press("#split-chat-text-input", "Enter");

    await expect(page.locator("#split-chat-messages-pane")).toContainText(chatText);
  });
});
