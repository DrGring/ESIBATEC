const express = require("express");
const router = express.Router();

const { login, logout } = require("../controllers/auth.controller");

// Connexion
router.post("/login", login);

// Déconnexion
router.post("/logout", logout);

module.exports = router;
