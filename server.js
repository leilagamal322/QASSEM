const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// ---------------------------------------------------------------------------
// MongoDB connection
// ---------------------------------------------------------------------------
const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/grad";

mongoose
  .connect(MONGO_URI)
  .then(() => console.log("Connected to MongoDB"))
  .catch((err) => {
    console.error("MongoDB connection error:", err.message);
    process.exit(1);
  });

// ---------------------------------------------------------------------------
// User schema
// ---------------------------------------------------------------------------
const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true },
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);

// ---------------------------------------------------------------------------
// POST /api/register
// ---------------------------------------------------------------------------
app.post("/api/register", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res
        .status(400)
        .json({ success: false, message: "Username and password are required." });
    }

    if (username.length < 3) {
      return res
        .status(400)
        .json({ success: false, message: "Username must be at least 3 characters." });
    }

    if (password.length < 4) {
      return res
        .status(400)
        .json({ success: false, message: "Password must be at least 4 characters." });
    }

    const existing = await User.findOne({ username });
    if (existing) {
      return res
        .status(409)
        .json({ success: false, message: "Username already exists." });
    }

    const hashed = await bcrypt.hash(password, 10);
    await User.create({ username, password: hashed });

    return res.status(201).json({ success: true, message: "Registration successful." });
  } catch (err) {
    console.error("Register error:", err);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error." });
  }
});

// ---------------------------------------------------------------------------
// POST /api/login
// ---------------------------------------------------------------------------
app.post("/api/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res
        .status(400)
        .json({ success: false, message: "Username and password are required." });
    }

    const user = await User.findOne({ username });
    if (!user) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid username or password." });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid username or password." });
    }

    return res.status(200).json({ success: true, message: "Login successful." });
  } catch (err) {
    console.error("Login error:", err);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error." });
  }
});

// ---------------------------------------------------------------------------
// GET /api/users — list all registered users (passwords excluded)
// ---------------------------------------------------------------------------
app.get("/api/users", async (req, res) => {
  try {
    const users = await User.find({}, { password: 0 });
    return res.json({ count: users.length, users });
  } catch (err) {
    console.error("Fetch users error:", err);
    return res.status(500).json({ success: false, message: "Internal server error." });
  }
});

// ---------------------------------------------------------------------------
// Start server
// ---------------------------------------------------------------------------
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Auth server running on http://localhost:${PORT}`);
});
