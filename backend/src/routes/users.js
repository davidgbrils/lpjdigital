const router = require('express').Router();
const user = require('../controllers/userController');
const { verifyToken, requireRole } = require('../middlewares/auth');
const { createUserRules, updateUserRules, validate } = require('../validators');

router.use(verifyToken);
router.use(requireRole('ADMIN', 'SUPER_ADMIN'));

router.get('/', user.list);
router.post('/', createUserRules, validate, user.create);
router.get('/:id', user.detail);
router.put('/:id', updateUserRules, validate, user.update);
router.post('/:id/reset-password', user.resetPassword);
router.patch('/:id/toggle-active', user.toggleActive);

module.exports = router;
