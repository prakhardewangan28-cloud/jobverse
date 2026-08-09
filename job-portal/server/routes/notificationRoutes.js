const express = require("express");
const requireAuth = require("../middleware/authMiddleware");
const Notification = require("../models/notification");

const router = express.Router();

// 1. GET ALL NOTIFICATIONS FOR LOGGED IN USER
router.get("/", requireAuth, async (req, res) => {
  try {
    const notifications = await Notification.find({ user: req.user.userId }).sort({ createdAt: -1 });
    res.status(200).json(notifications);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 2. MARK INDIVIDUAL NOTIFICATION AS READ
router.put("/:id/read", requireAuth, async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.id || req.params.id, user: req.user.userId },
      { isRead: true },
      { new: true }
    );
    if (!notification) {
      return res.status(404).json({ message: "Notification not found" });
    }
    res.status(200).json(notification);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// 3. MARK ALL NOTIFICATIONS AS READ
router.put("/read-all", requireAuth, async (req, res) => {
  try {
    await Notification.updateMany({ user: req.user.userId, isRead: false }, { isRead: true });
    res.status(200).json({ message: "All notifications marked as read" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
