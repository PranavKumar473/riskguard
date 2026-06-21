const express = require('express');
const router = express.Router();
const {
  createVendor,
  getVendors,
  getVendorById,
  revokeAccess
} = require('../controllers/vendorController');

router.post('/', createVendor);
router.get('/', getVendors);
router.get('/:id', getVendorById);
router.post('/:id/revoke-access', revokeAccess);

module.exports = router;
