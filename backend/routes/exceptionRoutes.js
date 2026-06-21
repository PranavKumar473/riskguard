const express = require('express');
const router = express.Router();
const { createException, getExceptions, revokeException } = require('../controllers/exceptionController');

router.post('/', createException);
router.get('/', getExceptions);
router.patch('/:id/revoke', revokeException);

module.exports = router;
