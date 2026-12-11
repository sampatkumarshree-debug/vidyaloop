import { expect, test } from "@playwright/test";

test.describe("VidyaLoop VTU 5th Sem AIML End-to-End", () => {
  test("USN registration, workspace tabs, Toolkit persistence, Exam & RAG, Control Room, logout & login", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error" && !msg.text().includes("401")) {
        errors.push(`console.error: ${msg.text()}`);
      }
    });

    const usn = `1XX22AI${String(Math.floor(100 + Math.random() * 899)).slice(0, 3)}`;
    const password = "vtu-e2e-password-123";

    // 1. Open landing VTU Portal & register a new student account
    await page.goto("/");
    await expect(page.getByText("VidyaLoop", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: /New VTU Account/i }).click();
    await page.getByPlaceholder("e.g. Shree Sampthkumar").fill("E2E Student");
    await page.getByPlaceholder("e.g. 1XX22AI045").fill(usn);
    await page.getByPlaceholder(/Minimum 4 characters/i).fill(password);
    await page.getByRole("button", { name: /Create Account & Enter Workspace/i }).click();

    // Dashboard loads with student's USN and VTU 5th Sem courses
    await expect(page.getByText(usn).first()).toBeVisible();
    await expect(page.getByText("BCS502").first()).toBeVisible();

    // 2. Navigate to Daily & CIE Toolkit and add a study task that persists on reload
    await page.getByRole("tab", { name: /Daily & CIE Toolkit/i }).click();
    await expect(page.getByText(/Daily Planner/i).first()).toBeVisible();
    const taskTitle = "Revise BCS503 Pumping Lemma";
    await page.getByPlaceholder(/Add study task/i).fill(taskTitle);
    await page.getByRole("button", { name: /^Add$/i }).click();
    await expect(page.getByText(taskTitle)).toBeVisible();

    await page.reload();
    await page.getByRole("tab", { name: /Daily & CIE Toolkit/i }).click();
    await expect(page.getByText(taskTitle)).toBeVisible();

    // 3. Navigate to Engineering Labs (verify DFA + CRC interactive labs render cleanly)
    await page.getByRole("tab", { name: /Engineering Labs/i }).click();
    await expect(page.getByText(/Deterministic Finite Automaton/i)).toBeVisible();
    await page.getByRole("button", { name: /CRC & Subnetting/i }).click();
    await expect(page.getByText(/Modulo-2 XOR/i)).toBeVisible();

    // 4. Navigate to 10-Mark Exam & RAG, grade a question, index a note, and search RAG
    await page.getByRole("tab", { name: /10-Mark Exam & RAG/i }).click();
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

    // 5. Launch an AI Tutoring Session on BCS502 Computer Networks -> ControlRoom opens
    await page.getByRole("tab", { name: /Courses & Syllabus/i }).click();
    await page.getByText("BCS502").first().click();
    await page
      .getByRole("button", { name: /Practice/i })
      .first()
      .click();
    await expect(page.getByText(/Correct my work/i)).toBeVisible();
    await expect(page.getByText("Your path")).toBeVisible();
    await expect(page.getByText("Progress", { exact: true })).toBeVisible();

    // Return home & test Logout + Login with USN + password
    await page.getByRole("button", { name: /← Home/i }).click();
    await page.getByRole("button", { name: /Sign out/i }).click();
    await expect(page.getByPlaceholder("e.g. 1XX22AI045")).toBeVisible();
    await page.getByPlaceholder("e.g. 1XX22AI045").fill(usn);
    await page.getByPlaceholder("Enter your password").fill(password);
    await page.getByRole("button", { name: /Sign in to VTU Workspace/i }).click();
    await expect(page.getByText(usn).first()).toBeVisible();

    expect(errors).toEqual([]);
  });
});
