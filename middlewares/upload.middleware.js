const multer = require("multer");
const path = require("path");
const crypto = require("crypto");

const dossierDestination = path.join(
    __dirname,
    "..",
    "uploads",
    "documents"
);

const stockage = multer.diskStorage({
    destination: (req, file, callback) => {
        callback(null, dossierDestination);
    },

    filename: (req, file, callback) => {
        const nomUnique = `${crypto.randomUUID()}.pdf`;
        callback(null, nomUnique);
    },

});

const filtrePDF = (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();

    if (extension !== ".pdf" || file.mimetype !== "application/pdf") {
        return callback(
            new Error("Seuls les fichiers PDF sont autorisés.")
        );
    }

    callback(null, true);
};

const upload = multer({
    storage: stockage,
    fileFilter: filtrePDF,
    limits: {
        fileSize: 20 * 1024 * 1024,
        files: 1
    }
});

module.exports = upload;