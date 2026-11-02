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
            throw error;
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
        type: body.type || "Mémoire",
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
        const typesAutorises = ["Mémoire", "Livre", "Document"];
        const filtre = {};

        if (req.query.type) {
            if (!typesAutorises.includes(req.query.type)) {
                return res.status(400).json({
                    success: false,
                    message: "Catégorie invalide."
                });
            }

            filtre.type = req.query.type;
        }

        const documents = await Document.find(filtre)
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
    let fichierTemp = req.file?.path;

    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Veuillez sélectionner un fichier PDF."
            });
        }

        if (!(await verifierPDF(fichierTemp))) {
            await supprimerFichier(fichierTemp);
            fichierTemp = null;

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

        await document.save();

        // Le document est enregistré : le fichier doit être conservé.
        fichierTemp = null;

        return res.status(201).json({
            success: true,
            message: "Mémoire ajouté avec succès.",
            document: documentPublic(document)
        });

    } catch (error) {
        if (fichierTemp) {
            try {
                await supprimerFichier(fichierTemp);
            } catch (erreurSuppression) {
                console.error("Erreur de nettoyage du PDF :", erreurSuppression);
            }
        }

        next(error);
    }
}

// Modifier un mémoire
async function updateDocument(req, res, next) {
    let nouveauFichier = req.file?.path;

    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            if (nouveauFichier) {
                await supprimerFichier(nouveauFichier);
                nouveauFichier = null;
            }

            return res.status(400).json({
                success: false,
                message: "Identifiant invalide."
            });
        }

        const document = await Document.findById(req.params.id);

        if (!document) {
            if (nouveauFichier) {
                await supprimerFichier(nouveauFichier);
                nouveauFichier = null;
            }

            return res.status(404).json({
                success: false,
                message: "Mémoire introuvable."
            });
        }

        if (req.file && !(await verifierPDF(nouveauFichier))) {
            await supprimerFichier(nouveauFichier);
            nouveauFichier = null;

            return res.status(400).json({
                success: false,
                message: "Le fichier envoyé n'est pas un PDF valide."
            });
        }

        const ancienFichier = document.nomFichier;

        Object.assign(document, extraireMetadonnees(req.body));

        if (req.file) {
            document.nomFichier = req.file.filename;
            document.nomFichierOriginal = req.file.originalname;
            document.cheminFichier = req.file.filename;
        }

        await document.save();

        nouveauFichier = null;

        let avertissement = null;

        if (req.file && ancienFichier) {
            try {
                await supprimerFichier(obtenirCheminPDF(ancienFichier));
            } catch (erreurSuppression) {
                console.error("Ancien PDF non supprimé :", erreurSuppression);
                avertissement = "L'ancien fichier PDF n'a pas pu être supprimé.";
            }
        }

        return res.status(200).json({
            success: true,
            message: "Mémoire modifié avec succès.",
            ...(avertissement && { avertissement }),
            document: documentPublic(document)
        });

    } catch (error) {
        if (nouveauFichier) {
            try {
                await supprimerFichier(nouveauFichier);
            } catch (erreurSuppression) {
                console.error("Erreur de nettoyage du nouveau PDF :", erreurSuppression);
            }
        }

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

        const document = await Document.findById(req.params.id);

        if (!document) {
            return res.status(404).json({
                success: false,
                message: "Mémoire introuvable."
            });
        }

        // Supprimer d'abord l'enregistrement MongoDB.
        await Document.findByIdAndDelete(req.params.id);

        // Nettoyer ensuite le fichier physique.
        try {
            await supprimerFichier(obtenirCheminPDF(document.nomFichier));
        } catch (erreurSuppression) {
            console.error("PDF orphelin à nettoyer :", erreurSuppression);

            return res.status(200).json({
                success: true,
                message: "Mémoire supprimé, mais le fichier PDF nécessite un nettoyage."
            });
        }

        return res.status(200).json({
            success: true,
            message: "Mémoire et fichier PDF supprimés avec succès."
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

        res.set("Cache-Control", "private, no-store");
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

        res.set("Cache-Control", "private, no-store");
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
