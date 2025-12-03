const express = require('express');
const router = express.Router();
const { getDB } = require('../config/firebase');

// Get user notifications
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { limit = 20 } = req.query;
    const db = getDB();

    const snapshot = await db.collection('notifications')
      .where('userId', '==', userId)
      .orderBy('createdAt', 'desc')
      .limit(parseInt(limit))
      .get();

    const notifications = snapshot.docs.map(doc => doc.data());

    res.json({
      success: true,
      notifications
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Mark notification as read
router.put('/:notificationId/read', async (req, res) => {
  try {
    const { notificationId } = req.params;
    const db = getDB();

    await db.collection('notifications').doc(notificationId).update({
      isRead: true,
      readAt: new Date().toISOString()
    });

    res.json({
      success: true,
      message: 'Notification marked as read'
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Create notification (internal use)
router.post('/', async (req, res) => {
  try {
    const { userId, title, message, type, data } = req.body;
    const db = getDB();

    const notification = {
      id: `notif_${Date.now()}`,
      userId,
      title,
      message,
      type: type || 'info',
      data: data || {},
      isRead: false,
      createdAt: new Date().toISOString()
    };

    await db.collection('notifications').doc(notification.id).set(notification);

    res.json({
      success: true,
      notification
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;