const express = require('express');
const router = express.Router();

// Get merchants list
router.get('/', async (req, res) => {
  try {
    const merchants = [
      { id: 1, name: 'Amazon', category: 'E-commerce', logo: '🛒' },
      { id: 2, name: 'Flipkart', category: 'E-commerce', logo: '🛍️' },
      { id: 3, name: 'Swiggy', category: 'Food', logo: '🍔' },
      { id: 4, name: 'Zomato', category: 'Food', logo: '🍕' },
      { id: 5, name: 'Uber', category: 'Transport', logo: '🚗' },
      { id: 6, name: 'Ola', category: 'Transport', logo: '🚕' },
      { id: 7, name: 'Netflix', category: 'Entertainment', logo: '🎬' },
      { id: 8, name: 'Spotify', category: 'Music', logo: '🎵' }
    ];
    
    res.json({
      success: true,
      merchants
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;