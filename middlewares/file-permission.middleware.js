const fs = require("fs/promises");

// Protéger le fichier PDF après son enregistrement
async function protegerFichier(req, res, next) {
    try {
        if (req.file) {
            await fs.chmod(req.file.path, 0o600);
        }

        next();
    } catch (error) {
        // Supprimer le fichier si sa protection échoue
        if (req.file?.path) {
            try {
                await fs.unlink(req.file.path);
            } catch (erreurSuppression) {
                console.error(
                    "Impossible de supprimer le fichier temporaire :",
                    erreurSuppression
                );
            }
        }

        next(error);
    }
}

module.exports = protegerFichier;