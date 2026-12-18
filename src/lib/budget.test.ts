import { describe, expect, it } from "vitest";
import { formatBudget } from "./format";
import { createGroupSchema, updateBudgetSchema } from "./validation";

const inr = (budgetMin: number, budgetMax: number) => formatBudget({ budgetMin, budgetMax }, "INR");

describe("formatBudget", () => {
  it("shows one amount when both ends match", () => expect(inr(500, 500)).toBe("₹500"));
  it("shows a range", () => expect(inr(300, 500)).toBe("₹300–₹500"));
  it("reads 'up to' from zero", () => expect(inr(0, 1000)).toBe("Up to ₹1,000"));
});

describe("budget validation", () => {
  const create = (budgetMin: unknown, budgetMax: unknown) => createGroupSchema.safeParse({ name: "Crew", budgetMin, budgetMax });

  it("accepts a range typed as text", () => {
    expect(create("300", "500").data).toMatchObject({ budgetMin: 300, budgetMax: 500 });
  });
  it("accepts a fixed amount", () => expect(create(500, 500).success).toBe(true));
  it("rejects a range that runs backwards", () => {
    expect(create(800, 500).error?.issues[0]?.message).toBe("The lowest amount can't be more than the highest");
  });
  it("needs a highest amount above zero", () => expect(create(0, 0).success).toBe(false));
  it("checks edits the same way", () => {
    expect(updateBudgetSchema.safeParse({ groupId: "g1", budgetMin: 900, budgetMax: 100 }).success).toBe(false);
    expect(updateBudgetSchema.safeParse({ groupId: "g1", budgetMin: 100, budgetMax: 900 }).success).toBe(true);
  });
});
