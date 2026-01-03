const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../db");

/* REGISTER */
router.post("/register", async (req, res) => {
  const { name, phone, email, password, role } = req.body;

  db.query(
    "SELECT id FROM users WHERE email=?",
    [email],
    async (err, result) => {
      if (result.length > 0)
        return res.status(400).json({ message: "User exists" });

      const hashed = await bcrypt.hash(password, 10);

      db.query(
        "INSERT INTO users (name, phone, email, password, role) VALUES (?,?,?,?,?)",
        [name, phone, email, hashed, role],
        () => res.json({ message: "Registered" })
      );
    }
  );
});

/* LOGIN */
router.post("/login", (req, res) => {
  const { email, password } = req.body;

  db.query(
    "SELECT * FROM users WHERE email=?",
    [email],
    async (err, result) => {
      if (result.length === 0)
        return res.status(401).json({ message: "Invalid email" });

      const user = result[0];
      const match = await bcrypt.compare(password, user.password);
      if (!match)
        return res.status(401).json({ message: "Wrong password" });

      const token = jwt.sign(
        { id: user.id, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
      );

      res.json({ token, role: user.role, name: user.name });
    }
  );
});

module.exports = router;
