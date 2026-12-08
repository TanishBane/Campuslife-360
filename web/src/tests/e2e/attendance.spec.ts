import { expect, test } from "@playwright/test";

test("Smart Attendance end-to-end flow: OCR review, EOD confirm, Leave Simulator", async ({
  page,
}) => {
  await page.goto("/attendance");
  await expect(page.getByRole("heading", { name: "Smart Attendance" })).toBeVisible();

  // 1. Timetable OCR -> editable confirmation -> save
  await page.getByRole("link", { name: /Timetable & OCR/i }).click();
  await expect(page.getByRole("heading", { name: /Timetable Editor/i })).toBeVisible();
  await page.getByRole("button", { name: /Try Sample NM College Timetable/i }).click();
  await expect(page.getByRole("heading", { name: /Confirm Extracted Timetable/i })).toBeVisible();
  await page.getByRole("button", { name: /Confirm & Save Timetable/i }).click();
  await expect(page.getByText("Confirmed timetable saved.")).toBeVisible();

  // 2. Back to Attendance -> confirm an EOD review item -> test simulator
  await page.getByRole("link", { name: /Back to Attendance/i }).click();
  const presentButtons = page.getByRole("button", { name: "Present" });
  if ((await presentButtons.count()) > 0) {
    await presentButtons.first().click();
  }

  await expect(page.getByRole("heading", { name: "Leave-Impact Simulator" })).toBeVisible();
  await page.getByRole("button", { name: "Full Day" }).click();
  await expect(page.getByText(/Simulated Verdict/i)).toBeVisible();
});
