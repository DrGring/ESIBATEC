const fs = require("fs/promises");
const path = require("path");
const mongoose = require("mongoose");
const Document = require("../models/Document");

const dossierPDF = path.join(__dirname, "..", "uploads", "documents");

// Vérifier qu'un fichier est réellement un PDF
async function verifierPDF(chemin) {
    const fichier = await fs.open(chemin, "r");

    try {
        const signature = Buffer.alloc(5);
        await fichier.read(signature, 0, 5, 0);

        return signature.toString() === "%PDF-";
    } finally {
        await fichier.close();
    }
}

// Supprimer un fichier sans bloquer le serveur
async function supprimerFichier(chemin) {
    if (!chemin) return;

    try {
        await fs.unlink(chemin);
    } catch (error) {
        if (error.code !== "ENOENT") {
            console.error("Erreur de suppression du PDF :", error);
        }
    }
}

// Construire le chemin d'un PDF stocké
function obtenirCheminPDF(nomFichier) {
    const nom = path.basename(nomFichier);
    return path.join(dossierPDF, nom);
}

// Préparer les métadonnées envoyées
function extraireMetadonnees(body) {
    return {
        titre: body.titre,
        auteur: body.auteur,
        filiere: body.filiere,
        cycle: body.cycle,
        type: "Mémoire",
        anneeRealisation: body.anneeRealisation
            ? Number(body.anneeRealisation)
            : null,
        directeur: body.directeur,
        description: body.description
    };
}

// Préparer les données publiques d'un mémoire
function documentPublic(document) {
    const donnees = document.toObject();

    delete donnees.nomFichier;
    delete donnees.cheminFichier;

    return donnees;
}

// Consulter tous les mémoires
async function getDocuments(req, res, next) {
    try {
        const documents = await Document.find()
            .select("-cheminFichier -nomFichier")
            .sort({ dateMiseEnLigne: -1 });

        res.status(200).json({
            success: true,
            documents
        });
    } catch (error) {
        next(error);
    }
}

// Consulter un mémoire
async function getDocument(req, res, next) {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Identifiant invalide."
            });
        }

        const document = await Document.findById(req.params.id)
            .select("-cheminFichier -nomFichier");

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Mémoire introuvable."
            });
        }

        res.status(200).json({
            success: true,
            document
        });
    } catch (error) {
        next(error);
    }
}

// Ajouter un mémoire
async function createDocument(req, res, next) {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Veuillez sélectionner un fichier PDF."
            });
        }

        if (!(await verifierPDF(req.file.path))) {
            await supprimerFichier(req.file.path);

            return res.status(400).json({
                success: false,
                message: "Le fichier envoyé n'est pas un PDF valide."
            });
        }

        const document = new Document({
            ...extraireMetadonnees(req.body),
            nomFichier: req.file.filename,
            nomFichierOriginal: req.file.originalname,
            cheminFichier: req.file.filename,
            ajoutePar: req.session.user.id
        });

        try {
            await document.save();
        } catch (error) {
            await supprimerFichier(req.file.path);
            throw error;
        }

        res.status(201).json({
            success: true,
            message: "Mémoire ajouté avec succès.",
            document: documentPublic(document)
});
    } catch (error) {
        next(error);
    }
}

// Modifier un mémoire
async function updateDocument(req, res, next) {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            if (req.file) await supprimerFichier(req.file.path);

            return res.status(400).json({
                success: false,
                message: "Identifiant invalide."
            });
        }

        const document = await Document.findById(req.params.id);

        if (!document) {
            if (req.file) await supprimerFichier(req.file.path);

            return res.status(404).json({
                success: false,
                message: "Mémoire introuvable."
            });
        }

        if (req.file && !(await verifierPDF(req.file.path))) {
            await supprimerFichier(req.file.path);

            return res.status(400).json({
                success: false,
                message: "Le fichier envoyé n'est pas un PDF valide."
            });
        }

        const anciennesDonnees = {
            nomFichier: document.nomFichier
        };

        Object.assign(document, extraireMetadonnees(req.body));

        if (req.file) {
            document.nomFichier = req.file.filename;
            document.nomFichierOriginal = req.file.originalname;
            document.cheminFichier = req.file.filename;
        }

        try {
            await document.save();
        } catch (error) {
            if (req.file) await supprimerFichier(req.file.path);
            throw error;
        }

        if (req.file) {
            await supprimerFichier(
                obtenirCheminPDF(anciennesDonnees.nomFichier)
            );
        }

        res.status(200).json({
            success: true,
            message: "Mémoire modifié avec succès.",
            document: documentPublic(document)
});
    } catch (error) {
        next(error);
    }
}

// Supprimer un mémoire
async function deleteDocument(req, res, next) {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Identifiant invalide."
            });
        }

        const document = await Document.findByIdAndDelete(req.params.id);

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Mémoire introuvable."
            });
        }

        await supprimerFichier(
            obtenirCheminPDF(document.nomFichier)
        );

        res.status(200).json({
            success: true,
            message: "Mémoire supprimé avec succès."
        });
    } catch (error) {
        next(error);
    }
}

// Afficher le PDF dans le lecteur intégré
async function viewPDF(req, res, next) {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Identifiant invalide."
            });
        }

        const document = await Document.findById(req.params.id);

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Mémoire introuvable."
            });
        }

        const chemin = obtenirCheminPDF(document.nomFichier);

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("Content-Disposition", "inline");

        res.sendFile(chemin);
    } catch (error) {
        next(error);
    }
}

// Télécharger le PDF
async function downloadPDF(req, res, next) {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Identifiant invalide."
            });
        }

        const document = await Document.findById(req.params.id);

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Mémoire introuvable."
            });
        }

        const chemin = obtenirCheminPDF(document.nomFichier);

        res.download(chemin, document.nomFichierOriginal);
    } catch (error) {
        next(error);
    }
}

module.exports = {
    getDocuments,
    getDocument,
    createDocument,
    updateDocument,
    deleteDocument,
    viewPDF,
    downloadPDF
};
