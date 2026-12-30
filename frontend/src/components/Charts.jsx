import {
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ReferenceLine,
  LineChart, Line, PieChart, Pie, Cell, Legend,
} from "recharts";
import ChartCard from "./ChartCard";
import { gradeDistribution, GRADE_KEY, MAX_GPA, PASS_MARK } from "../utils/grades";
import { courseAverages, gpaBySemester } from "../utils/students";

// Colours come from CSS variables so they follow the light/dark theme.
const GRADE_COLORS = {
  A: "var(--grade-a)",
  B: "var(--grade-b)",
  C: "var(--grade-c)",
  D: "var(--grade-d)",
  E: "var(--grade-e)",
  F: "var(--grade-f)",
};

function Charts({ students }) {
  const gpaData = gpaBySemester(students);
  const gradeData = gradeDistribution(students).filter((g) => g.students > 0);
  const courseData = courseAverages(students);

  return (
    <div className="charts">
      <ChartCard title="Average GPA by semester" empty={gpaData.length === 0}>
        <LineChart data={gpaData} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="semester" tickMargin={8} height={36} />
          <YAxis domain={[0, MAX_GPA]} tickCount={MAX_GPA + 1} />
          <Tooltip />
          <Line type="monotone" dataKey="gpa" name="Average GPA" stroke="var(--chart-line)" strokeWidth={2} dot />
        </LineChart>
      </ChartCard>

      <ChartCard title="Grade distribution" note={`Number of results per grade: ${GRADE_KEY}.`} empty={gradeData.length === 0}>
        <PieChart>
          <Pie data={gradeData} dataKey="students" nameKey="grade" outerRadius="75%" label={({ grade, students: n }) => `${grade}: ${n}`}>
            {gradeData.map((entry) => (
              <Cell key={entry.grade} fill={GRADE_COLORS[entry.grade]} />
            ))}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ChartCard>

      <ChartCard
        title="Average score by course"
        note={`The dashed line is the pass mark (${PASS_MARK}).`}
        empty={courseData.length === 0}
        wide
        height={Math.max(200, courseData.length * 40 + 50)}
      >
        <BarChart layout="vertical" data={courseData} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" horizontal={false} />
          <XAxis type="number" domain={[0, 100]} tickMargin={8} height={36} />
          <YAxis type="category" dataKey="course" interval={0} width={110} tick={{ fontSize: 13 }} />
          <Tooltip />
          <Bar dataKey="avgScore" name="Average score" fill="var(--chart-bar)" radius={[0, 4, 4, 0]} maxBarSize={26} />
          <ReferenceLine x={PASS_MARK} stroke="var(--alert)" strokeWidth={2} strokeDasharray="4 4" />
        </BarChart>
      </ChartCard>
    </div>
  );
}

export default Charts;
