import { describe, expect, it } from "vitest";
import { GRADE_BANDS, GRADES, gradeFor } from "./grades";

describe("GRADE_BANDS", () => {
  it("describes the same limits that gradeFor uses", () => {
    for (const [, grade, lowest] of GRADE_BANDS.matchAll(/([A-D]) (\d+)/g)) {
      expect(gradeFor(Number(lowest))).toBe(grade);
      expect(gradeFor(Number(lowest) - 1)).toBe(GRADES[GRADES.indexOf(grade) + 1]);
    }
    expect(GRADE_BANDS).toContain("F below 60");
  });
});
