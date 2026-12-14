const express = require('express');
const DashboardController = require('../controllers/dashboardController');
const {verifyToken} = require('../middleware/authMiddleware');
const validate = require('../middleware/validate');
const {ringkasan} = require('../validators/dashboardValidator');

const router = express.Router();

router.get('/', verifyToken, validate({ query: ringkasan }), DashboardController.ringkasan);

module.exports = router;