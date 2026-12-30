"""The Nigerian university grading scale (5-point). Keep frontend/src/utils/grades.js the same:
tests/test_grading.py fails if the two differ."""

GRADE_BANDS = [
    # grade, lowest score, grade points
    ("A", 70, 5),
    ("B", 60, 4),
    ("C", 50, 3),
    ("D", 45, 2),
    ("E", 40, 1),
    ("F", 0, 0),
]
MAX_GPA = max(points for _, _, points in GRADE_BANDS)


def _points_sql():
    cases = " ".join(f"WHEN r.score >= {lowest} THEN {points}.0" for _, lowest, points in GRADE_BANDS[:-1])
    return f"CASE {cases} ELSE {GRADE_BANDS[-1][2]}.0 END"


RECORD_POINTS_VIEW = (
    "CREATE VIEW record_points AS SELECT r.id, r.student_id, r.course, r.semester, r.score, "
    f"{_points_sql()} AS points FROM records r"
)


def install_view(conn):
    """Create the grade-points view, replacing one left by a version with different grade bands."""
    row = conn.execute("SELECT sql FROM sqlite_master WHERE type = 'view' AND name = 'record_points'").fetchone()
    if row and row[0] == RECORD_POINTS_VIEW:
        return
    conn.execute("DROP VIEW IF EXISTS record_points")
    conn.execute(RECORD_POINTS_VIEW)
