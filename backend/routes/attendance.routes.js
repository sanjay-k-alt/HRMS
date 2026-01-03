const router = require("express").Router();
const db = require("../db");
const auth = require("../middleware/auth.middleware");

/* MARK */
router.post("/mark", auth, (req, res) => {
  const today = new Date().toISOString().split("T")[0];

  db.query(
    "SELECT id FROM attendance WHERE user_id=? AND date=?",
    [req.user.id, today],
    (err, r) => {
      if (r.length > 0)
        return res.status(400).json({ message: "Already marked" });

      db.query(
        "INSERT INTO attendance (user_id, date, status) VALUES (?,?,?)",
        [req.user.id, today, "Present"],
        () => res.json({ message: "Attendance marked" })
      );
    }
  );
});

/* MY */
router.get("/my", auth, (req, res) => {
  db.query(
    "SELECT * FROM attendance WHERE user_id=? ORDER BY date DESC",
    [req.user.id],
    (e, r) => res.json(r)
  );
});

/* ADMIN */
router.get("/admin", auth, (req, res) => {
  if (req.user.role !== "admin")
    return res.status(403).json({ message: "Denied" });

  db.query(
    `SELECT u.name, a.date, a.status
     FROM attendance a JOIN users u ON a.user_id=u.id`,
    (e, r) => res.json(r)
  );
});

module.exports = router;
