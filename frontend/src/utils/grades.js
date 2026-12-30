// The Nigerian university grading scale (5-point), highest first. Keep backend/grading.py the same:
// the backend tests fail if the two differ.
export const GRADE_BANDS = [
  { grade: "A", lowest: 70, points: 5 },
  { grade: "B", lowest: 60, points: 4 },
  { grade: "C", lowest: 50, points: 3 },
  { grade: "D", lowest: 45, points: 2 },
  { grade: "E", lowest: 40, points: 1 },
  { grade: "F", lowest: 0, points: 0 },
];
export const GRADES = GRADE_BANDS.map((band) => band.grade);
export const MAX_GPA = GRADE_BANDS[0].points;
export const PASS_MARK = 40; // keep in sync with the backend pass-rate rule

/** The scale in words: "A 70 to 100, B 60 to 69, ..." */
export const GRADE_KEY = GRADE_BANDS.map(
  ({ grade, lowest }, i) => `${grade} ${lowest} to ${i === 0 ? 100 : GRADE_BANDS[i - 1].lowest - 1}`
).join(", ");

export function isValidScore(score) {
  return typeof score === "number" && Number.isFinite(score);
}

export function gradeFor(score) {
  return (GRADE_BANDS.find((band) => score >= band.lowest) ?? GRADE_BANDS.at(-1)).grade;
}

export function gradeDistribution(students) {
  const counts = Object.fromEntries(GRADES.map((g) => [g, 0]));
  students.forEach((s) => {
    if (isValidScore(s.score)) counts[gradeFor(s.score)] += 1;
  });
  return GRADES.map((grade) => ({ grade, students: counts[grade] }));
}
