require("dotenv").config();
const express = require("express");
const cors = require("cors");

const db = require("./db");
const verifyToken = require("./middleware/auth.middleware");

const authRoutes = require("./routes/auth.routes");
const attendanceRoutes = require("./routes/attendance.routes");

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/attendance", attendanceRoutes);

/* ================= ADMIN DASHBOARD SUMMARY ================= */
app.get("/api/dashboard/admin", verifyToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied" });
  }

  const summary = {};

  // TOTAL EMPLOYEES
  db.query(
    "SELECT COUNT(*) AS totalEmployees FROM users WHERE role='employee'",
    (e1, r1) => {
      if (e1) return res.status(500).json(e1);
      summary.totalEmployees = r1[0].totalEmployees;

      // TODAY PRESENT
      db.query(
        "SELECT COUNT(*) AS todayPresent FROM attendance WHERE date = CURDATE()",
        (e2, r2) => {
          if (e2) return res.status(500).json(e2);
          summary.todayPresent = r2[0].todayPresent;

          // PENDING LEAVES
          db.query(
            "SELECT COUNT(*) AS pendingLeaves FROM leaves WHERE status='Pending'",
            (e3, r3) => {
              if (e3) return res.status(500).json(e3);
              summary.pendingLeaves = r3[0].pendingLeaves;

              res.json(summary);
            }
          );
        }
      );
    }
  );
});

/* ================= ADMIN - ALL EMPLOYEES ================= */
app.get("/api/admin/employees", verifyToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied" });
  }

  db.query(
    "SELECT id, name, email, phone, role FROM users WHERE role='employee'",
    (err, result) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ message: "DB error" });
      }
      res.json(result);
    }
  );
});

app.post("/api/leave/apply", verifyToken, (req, res) => {
  const { start_date, end_date, reason } = req.body;

  db.query(
    "INSERT INTO leaves (user_id, start_date, end_date, reason, status) VALUES (?,?,?,?,?)",
    [req.user.id, start_date, end_date, reason, "Pending"],
    (err) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ message: "DB error" });
      }
      res.json({ message: "Leave applied successfully" });
    }
  );
});

// ADMIN - ALL LEAVES
app.get("/api/admin/leaves", verifyToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied" });
  }

  db.query(
    `SELECT l.id, l.start_date, l.end_date, l.reason, l.status, u.name
     FROM leaves l
     JOIN users u ON l.user_id = u.id
     ORDER BY l.id DESC`,
    (err, result) => {
      if (err) return res.status(500).json({ message: "DB error" });
      res.json(result);
    }
  );
});

// ADMIN - UPDATE LEAVE STATUS
app.put("/api/admin/leave/:id", verifyToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied" });
  }

  const { status } = req.body; // Approved / Rejected

  db.query(
    "UPDATE leaves SET status=? WHERE id=?",
    [status, req.params.id],
    (err) => {
      if (err) return res.status(500).json({ message: "DB error" });
      res.json({ message: "Leave status updated" });
    }
  );
});

// MARK ATTENDANCE (Employee)
app.post("/api/attendance/mark", verifyToken, (req, res) => {
  const userId = req.user.id;
  const today = new Date().toISOString().split("T")[0];

  db.query(
    "SELECT id FROM attendance WHERE user_id=? AND date=?",
    [userId, today],
    (err, result) => {
      if (result.length > 0) {
        return res.json({ message: "Already marked" });
      }

      db.query(
        "INSERT INTO attendance (user_id, date, status) VALUES (?,?,?)",
        [userId, today, "Present"],
        (err) => {
          if (err) {
            console.error(err);
            return res.status(500).json({ message: "DB error" });
          }
          res.json({ message: "Attendance marked successfully" });
        }
      );
    }
  );
});

// EMPLOYEE - MY ATTENDANCE
app.get("/api/attendance/my", verifyToken, (req, res) => {
  db.query(
    "SELECT date, status FROM attendance WHERE user_id=? ORDER BY date DESC",
    [req.user.id],
    (err, result) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ message: "DB error" });
      }
      res.json(result);
    }
  );
});

app.get("/api/admin/attendance", verifyToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied" });
  }

  db.query(
    `SELECT a.date, a.status, u.name
     FROM attendance a
     JOIN users u ON a.user_id = u.id
     ORDER BY a.date DESC`,
    (err, result) => {
      if (err) return res.status(500).json({ message: "DB error" });
      res.json(result);
    }
  );
});

// ADMIN - ADD SALARY
app.post("/api/admin/payroll", verifyToken, (req, res) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({ message: "Access denied" });
  }

  let { user_id, month, basic_salary, allowances, deductions } = req.body;

  basic_salary = Number(basic_salary);
  allowances = Number(allowances);
  deductions = Number(deductions);

  if (
    isNaN(basic_salary) ||
    isNaN(allowances) ||
    isNaN(deductions)
  ) {
    return res.status(400).json({ message: "Salary values must be numbers" });
  }

  const net_salary = basic_salary + allowances - deductions;

  db.query(
    `INSERT INTO payroll 
     (user_id, month, basic_salary, allowances, deductions, net_salary)
     VALUES (?,?,?,?,?,?)`,
    [user_id, month, basic_salary, allowances, deductions, net_salary],
    (err) => {
      if (err) {
        console.error(err);
        return res.status(500).json({ message: "DB error" });
      }
      res.json({ message: "Salary added successfully" });
    }
  );
});


// EMPLOYEE - MY SALARY
app.get("/api/payroll/my", verifyToken, (req, res) => {
  db.query(
    "SELECT * FROM payroll WHERE user_id=? ORDER BY created_at DESC",
    [req.user.id],
    (err, result) => {
      if (err) return res.status(500).json({ message: "DB error" });
      res.json(result);
    }
  );
});


/* ================= SERVER START ================= */
const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(`Server running on http://localhost:${PORT}`)
);
