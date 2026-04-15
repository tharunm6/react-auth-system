const { Router } = require('express');
const { protect } = require('../middleware/auth');
const { getMe } = require('../controllers/userController');

const router = Router();

router.get('/me', protect, getMe);

module.exports = router;
