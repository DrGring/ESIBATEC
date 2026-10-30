const express = require("express");
const router = express.Router();

const {
    getDocuments,
    getDocument,
    createDocument,
    updateDocument,
    deleteDocument,
    viewPDF,
    downloadPDF
} = require("../controllers/document.controller");

const { requireAuth, requireRole } = require("../middlewares/auth.middleware");
const upload = require("../middlewares/upload.middleware");
const protegerFichier = require("../middlewares/file-permission.middleware");

// Consultation des mémoires
router.get("/", requireAuth, getDocuments);
router.get("/:id", requireAuth, getDocument);

// Lecture et téléchargement des PDF
router.get("/:id/pdf", requireAuth, viewPDF);
router.get("/:id/download", requireAuth, downloadPDF);

// Administration des mémoires
router.post(
    "/",
    requireRole("admin"),
    upload.single("fichier"),
    protegerFichier,
    createDocument
);

router.put(
    "/:id",
    requireRole("admin"),
    upload.single("fichier"),
    protegerFichier,
    updateDocument
);

router.delete("/:id", requireRole("admin"), deleteDocument);

module.exports = router;