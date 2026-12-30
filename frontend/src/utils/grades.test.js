import { describe, it, expect } from "vitest";
import { GRADE_KEY, gradeFor, gradeDistribution, isValidScore } from "./grades";

describe("gradeFor", () => {
  it("uses the A-F boundaries", () => {
    const cases = [
      [100, "A"], [70, "A"], [69, "B"], [60, "B"], [59, "C"], [50, "C"], [49, "D"], [45, "D"],
      [44, "E"], [40, "E"], [39, "F"], [0, "F"],
    ];
    cases.forEach(([score, grade]) => expect(gradeFor(score)).toBe(grade));
  });
});

describe("isValidScore", () => {
  it("accepts finite numbers only", () => {
    expect(isValidScore(0)).toBe(true);
    expect(isValidScore(null)).toBe(false);
    expect(isValidScore(undefined)).toBe(false);
    expect(isValidScore("80")).toBe(false);
    expect(isValidScore(NaN)).toBe(false);
  });
});

describe("gradeDistribution", () => {
  it("counts each grade and skips invalid scores", () => {
    const result = gradeDistribution([{ score: 95 }, { score: 71 }, { score: 42 }, { score: 15 }, { score: null }, {}]);
    expect(result).toEqual([
      { grade: "A", students: 2 },
      { grade: "B", students: 0 },
      { grade: "C", students: 0 },
      { grade: "D", students: 0 },
      { grade: "E", students: 1 },
      { grade: "F", students: 1 },
    ]);
  });
});

describe("GRADE_KEY", () => {
  it("puts the scale into words", () => {
    expect(GRADE_KEY).toBe("A 70 to 100, B 60 to 69, C 50 to 59, D 45 to 49, E 40 to 44, F 0 to 39");
  });
});
