const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/user");
const dbStore = require("../dbStore");

const router = express.Router();

// Helper to check if Mongoose is connected
const isDbConnected = () => mongoose.connection.readyState === 1;

// ==========================================
// 1. Register User
// ==========================================
router.post("/register", async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "Please fill in all required fields." });
    }

    if (isDbConnected()) {
      try {
        const existingUser = await User.findOne({ email });
        if (existingUser) {
          return res.status(400).json({ message: "User already exists" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({
          name,
          email,
          password: hashedPassword,
          role: role || "user"
        });

        return res.status(201).json({
          message: "User registered successfully",
          user
        });
      } catch (err) {
        console.warn("Mongoose DB error on register, using dbStore fallback:", err.message);
      }
    }

    // Fallback DB Store
    const existingUser = dbStore.findUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = dbStore.createUser({ name, email, password: hashedPassword, role });

    return res.status(201).json({
      message: "User registered successfully",
      user
    });

  } catch (error) {
    console.error("Register Error:", error);
    res.status(500).json({ message: error.message || "Registration failed" });
  }
});

// ==========================================
// 2. Login User
// ==========================================
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    let user = null;

    if (isDbConnected()) {
      try {
        user = await User.findOne({ email });
      } catch (err) {
        console.warn("Mongoose DB error on login, using dbStore fallback:", err.message);
      }
    }

    if (!user) {
      user = dbStore.findUserByEmail(email);
    }

    if (!user) {
      return res.status(400).json({ message: "Invalid Credentials" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid Credentials" });
    }

    const token = jwt.sign(
      { userId: user._id, role: user.role || "user", name: user.name, email: user.email },
      process.env.JWT_SECRET || "super_secret_fallback_key",
      { expiresIn: "1d" }
    );

    return res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role || "user"
      }
    });

  } catch (error) {
    console.error("Login Error:", error);
    res.status(500).json({ message: error.message || "Login failed" });
  }
});

module.exports = router;