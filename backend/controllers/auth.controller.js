exports.register = async (req, res) => {
  console.log("REGISTER BODY:", req.body);

  const { name, phone, email, password, role } = req.body;

  db.query(
    "SELECT id FROM users WHERE email=?",
    [email],
    async (err, result) => {

      console.log("CHECK USER RESULT:", result);

      if (result.length > 0) {
        return res.status(400).json({ message: "User exists" });
      }

      const hashed = await bcrypt.hash(password, 10);

      db.query(
        "INSERT INTO users (name, phone, email, password, role) VALUES (?,?,?,?,?)",
        [name, phone, email, hashed, role],
        (err) => {
          if (err) {
            console.log("INSERT ERROR:", err);
            return res.status(500).json({ message: "Insert failed" });
          }

          res.json({ message: "Registered" });
        }
      );
    }
  );
};
