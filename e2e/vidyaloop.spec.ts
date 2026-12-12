import { expect, test } from "@playwright/test";

test.describe("VidyaLoop VTU 5th Sem AIML End-to-End", () => {
  test("client routing, deep-linking, browser back/forward, dark mode, Toolkit, Exam & RAG, Control Room, Profile, 404, logout & login", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error" && !msg.text().includes("401") && !msg.text().includes("404")) {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    const usn = `1XX22AI${String(Math.floor(100 + Math.random() * 899)).slice(0, 3)}`;
    const password = "vtu-e2e-password-123";

    // 1. Unauthenticated access to protected route redirects to /login and registers a VTU account
    await page.goto("/");
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText("VidyaLoop", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: /New VTU Account/i }).click();
    await page.getByPlaceholder("e.g. Shree Sampthkumar").fill("E2E Student");
    await page.getByPlaceholder("e.g. 1XX22AI045").fill(usn);
    await page.getByPlaceholder(/Minimum 4 characters/i).fill(password);
    await page.getByRole("button", { name: /Create Account & Enter Workspace/i }).click();

    // Dashboard loads at / with student's USN and VTU 5th Sem courses
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByText(usn).first()).toBeVisible();
    await expect(page.getByText("BCS502").first()).toBeVisible();

    // Toggle dark mode in Header and verify .dark class on <html>
    await page.getByRole("button", { name: /Switch to dark mode/i }).click();
    await expect(page.locator("html")).toHaveClass(/dark/);
    await page.getByRole("button", { name: /Switch to light mode/i }).click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);

    // 2. Navigate to Daily & CIE Toolkit -> URL updates to /toolkit & persists on reload
    await page.getByRole("tab", { name: /Daily & CIE Toolkit/i }).click();
    await expect(page).toHaveURL(/\/toolkit$/);
    await expect(page.getByText(/Daily Planner/i).first()).toBeVisible();
    const taskTitle = "Revise BCS503 Pumping Lemma";
    await page.getByPlaceholder(/Add study task/i).fill(taskTitle);
    await page.getByRole("button", { name: /^Add$/i }).click();
    await expect(page.getByText(taskTitle)).toBeVisible();

    await page.reload();
    await expect(page).toHaveURL(/\/toolkit$/);
    await expect(page.getByText(taskTitle)).toBeVisible();

    // 3. Navigate to Engineering Labs (/labs)
    await page.getByRole("tab", { name: /Engineering Labs/i }).click();
    await expect(page).toHaveURL(/\/labs$/);
    await expect(page.getByText(/Deterministic Finite Automaton/i)).toBeVisible();
    await page.getByRole("button", { name: /CRC & Subnetting/i }).click();
    await expect(page.getByText(/Modulo-2 XOR/i)).toBeVisible();

    // Browser Back/Forward support between /labs and /toolkit
    await page.goBack();
    await expect(page).toHaveURL(/\/toolkit$/);
    await page.goForward();
    await expect(page).toHaveURL(/\/labs$/);

    // 4. Navigate to 10-Mark Exam & RAG (/exam), grade a question, index a note, and search RAG
    await page.getByRole("tab", { name: /10-Mark Exam & RAG/i }).click();
    await expect(page).toHaveURL(/\/exam$/);
    await expect(page.getByText(/VTU SEE \/ CIE 10-Mark Exam Simulator/i)).toBeVisible();

    await page
      .getByPlaceholder(/Write your 10-mark structured answer here/i)
      .fill(
        "Extreme Programming uses user stories, pair programming, TDD test-driven development, and refactoring to flatten the exponential cost of change curve compared to Waterfall. McCall quality factors include Product Operation, Product Revision, and Product Transition.",
      );
    await page.getByRole("button", { name: /Grade Typed Answer/i }).click();
    await expect(page.getByText(/\/ 10 Marks/)).toBeVisible();

    await page.getByPlaceholder(/Note title/i).fill("E2E OSPF LSA Summary");
    await page
      .getByPlaceholder(/Or paste VTU module summary/i)
      .fill(
        "OSPF routers flood Link State Advertisements to build a shortest path first tree using Dijkstra.",
      );
    await page.getByRole("button", { name: /Save Note/i }).click();
    await expect(page.getByText(/Indexed .* searchable chunk/i)).toBeVisible();

    await page.getByPlaceholder(/Search any VTU concept/i).fill("Dijkstra LSAs");
    await page.getByRole("button", { name: /Search Notes/i }).click();
    await expect(page.getByText("My Note").first()).toBeVisible();

    // 5. Community (/community) & Profile (/profile) routes
    await page.goto("/community");
    await expect(page.getByText(/Claim your VidyaLoop handle/i)).toBeVisible();
    await page.getByRole("button", { name: /VTU profile settings/i }).click();
    await expect(page).toHaveURL(/\/profile$/);
    await expect(page.getByText(/VTU Engineer Profile Settings/i)).toBeVisible();
    await page
      .getByRole("button", { name: /← Home|Back|Cancel/i })
      .first()
      .click();

    // 6. Launch an AI Tutoring Session on BCS502 -> navigates to /session/:id & survives reload
    await page.goto("/");
    await page.getByText("BCS502").first().click();
    await page
      .getByRole("button", { name: /Practice/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/session\/[a-zA-Z0-9_-]+$/);
    await expect(page.getByText(/Correct my work/i)).toBeVisible();
    await expect(page.getByText("Your path")).toBeVisible();
    await expect(page.getByText("Progress", { exact: true })).toBeVisible();

    // Deep-link reload into /session/:id
    await page.reload();
    await expect(page).toHaveURL(/\/session\/[a-zA-Z0-9_-]+$/);
    await expect(page.getByText("Your path")).toBeVisible();

    // 7. Unknown route renders 404 view
    await page.goto("/unknown-route-check");
    await expect(page.getByText(/404 — Page not found/i)).toBeVisible();
    await page.getByRole("button", { name: /Go to Dashboard/i }).click();
    await expect(page).toHaveURL(/\/$/);

    // 8. Logout -> redirects to /login & Login with USN + password
    await page.getByRole("button", { name: /Sign out/i }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByPlaceholder("e.g. 1XX22AI045")).toBeVisible();
    await page.getByPlaceholder("e.g. 1XX22AI045").fill(usn);
    await page.getByPlaceholder("Enter your password").fill(password);
    await page.getByRole("button", { name: /Sign in to VTU Workspace/i }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByText(usn).first()).toBeVisible();

    expect(errors).toEqual([]);
  });
});
