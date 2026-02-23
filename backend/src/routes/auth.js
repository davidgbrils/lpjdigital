const router = require('express').Router();
const auth = require('../controllers/authController');
const { verifyToken } = require('../middlewares/auth');
const { loginRules, changePasswordRules, profileRules, validate } = require('../validators');

router.post('/login', loginRules, validate, auth.login);
router.post('/logout', verifyToken, auth.logout);
router.get('/me', verifyToken, auth.me);
router.put('/profile', verifyToken, profileRules, validate, auth.updateProfile);
router.put('/change-password', verifyToken, changePasswordRules, validate, auth.changePassword);

module.exports = router;
