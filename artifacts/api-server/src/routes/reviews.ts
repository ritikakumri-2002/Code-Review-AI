import { Router, type IRouter } from "express";
import { CreateReviewBody, GetReviewParams, DeleteReviewParams } from "@workspace/api-zod";
import { sqlite, rowToReview, type ReviewRow, type Issue } from "../lib/db";
import { reviewCode } from "../lib/aiReview";

const router: IRouter = Router();

const insertStmt = sqlite.prepare(
  `INSERT INTO reviews (title, language, code_snippet, status)
   VALUES (?, ?, ?, 'reviewing')`,
);

const updateCompletedStmt = sqlite.prepare(
  `UPDATE reviews
   SET status = 'completed', overall_score = ?, summary = ?, issues = ?, metrics = ?
   WHERE id = ?`,
);

const updateFailedStmt = sqlite.prepare(
  `UPDATE reviews SET status = 'failed', error_message = ? WHERE id = ?`,
);

const selectByIdStmt = sqlite.prepare(`SELECT * FROM reviews WHERE id = ?`);
const selectAllStmt = sqlite.prepare(
  `SELECT * FROM reviews ORDER BY datetime(created_date) DESC, id DESC`,
);
const deleteStmt = sqlite.prepare(`DELETE FROM reviews WHERE id = ?`);

router.get("/reviews", (_req, res) => {
  const rows = selectAllStmt.all() as unknown as ReviewRow[];
  res.json(rows.map(rowToReview));
});

router.get("/reviews/stats", (_req, res) => {
  const rows = selectAllStmt.all() as unknown as ReviewRow[];
  const completed = rows.filter((r) => r.status === "completed");
  const totalReviews = rows.length;
  const averageScore =
    completed.length > 0
      ? Math.round(
          completed.reduce((sum, r) => sum + (r.overall_score ?? 0), 0) /
            completed.length,
        )
      : 0;

  let totalIssues = 0;
  const breakdown = { critical: 0, warning: 0, info: 0, suggestion: 0 };
  for (const r of completed) {
    if (!r.issues) continue;
    try {
      const issues = JSON.parse(r.issues) as Issue[];
      totalIssues += issues.length;
      for (const i of issues) {
        if (i.severity in breakdown) {
          breakdown[i.severity] += 1;
        }
      }
    } catch {
      // ignore malformed
    }
  }

  res.json({
    total_reviews: totalReviews,
    average_score: averageScore,
    total_issues: totalIssues,
    critical_issues: breakdown.critical,
    severity_breakdown: breakdown,
  });
});

router.get("/reviews/:id", (req, res) => {
  const parsed = GetReviewParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid id" });
    return;
  }
  const row = selectByIdStmt.get(parsed.data.id) as unknown as
    | ReviewRow
    | undefined;
  if (!row) {
    res.status(404).json({ message: "Review not found" });
    return;
  }
  res.json(rowToReview(row));
});

router.post("/reviews", async (req, res) => {
  const parsed = CreateReviewBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid request body" });
    return;
  }
  const { title, language, code_snippet } = parsed.data;

  const insert = insertStmt.run(title, language, code_snippet);
  const id = Number(insert.lastInsertRowid);

  try {
    const result = await reviewCode(language, code_snippet);
    updateCompletedStmt.run(
      result.overall_score,
      result.summary,
      JSON.stringify(result.issues),
      JSON.stringify(result.metrics),
      id,
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    req.log.error({ err }, "AI review failed");
    updateFailedStmt.run(message, id);
  }

  const row = selectByIdStmt.get(id) as unknown as ReviewRow;
  res.json(rowToReview(row));
});

router.delete("/reviews/:id", (req, res) => {
  const parsed = DeleteReviewParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid id" });
    return;
  }
  deleteStmt.run(parsed.data.id);
  res.status(204).end();
});

export default router;
