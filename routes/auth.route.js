const express = require("express");
const router = express.Router();

const {
    register,
    login,
    getUsers,
    logout
} = require("../controllers/auth.controller");

const { requireRole } = require("../middlewares/auth.middleware");

// Inscription publique : étudiants et enseignants uniquement
router.post("/register", register);

// Connexion
router.post("/login", login);

// Liste des étudiants et enseignants : admin uniquement
router.get("/users", requireRole("admin"), getUsers);

// Déconnexion
router.post("/logout", logout);

module.exports = router;





/*const express = require("express");
const router = express.Router();

const { login, logout } = require("../controllers/auth.controller");

// Connexion
router.post("/login", login);

// Déconnexion
router.post("/logout", logout);

module.exports = router;*/
