const mongoose = require("mongoose");

const documentSchema = new mongoose.Schema(
    {
        titre: {
            type: String,
            required: [true, "Le titre est obligatoire"],
            trim: true
        },

        auteur: {
            type: String,
            default: "Non renseigné",
            trim: true
        },

        filiere: {
            type: String,
            default: "Autre filière",
            trim: true
        },

        cycle: {
            type: String,
            enum: ["Licence", "Master", "Doctorat", "Autre"],
            default: "Licence",
            required: true
        },

        type: {
            type: String,
            enum: ["Mémoire", "Livre", "Document", "Autre"],
            default: "Mémoire",
            required: true
        },

        anneeRealisation: {
            type: Number,
            min: 1900,
            max: 2100,
            default: null
        },

        dateMiseEnLigne: {
            type: Date,
            default: Date.now
        },

        directeur: {
            type: String,
            default: "Non renseigné",
            trim: true
        },

        description: {
            type: String,
            default: "Non renseignée",
            trim: true
        },

        nomFichier: {
            type: String,
            required: [true, "Le fichier PDF est obligatoire"],
            trim: true
        },

        nomFichierOriginal: {
            type: String,
            required: [true, "Le nom original du fichier est obligatoire"],
            trim: true
        },

        cheminFichier: {
            type: String,
            required: [true, "Le chemin du PDF est obligatoire"],
            trim: true
        },

        ajoutePar: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    {
        timestamps: true
    }
);

documentSchema.index({ titre: "text", auteur: "text", description: "text" });

module.exports = mongoose.model("Document", documentSchema);
