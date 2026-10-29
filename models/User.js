const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Le nom est obligatoire"],
            trim: true
        },

        email: {
            type: String,
            required: [true, "L'adresse e-mail est obligatoire"],
            unique: true,
            lowercase: true,
            trim: true,
            match: [
                /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                "Adresse e-mail invalide"
            ]
        },

        password: {
            type: String,
            required: [true, "Le mot de passe est obligatoire"],
            select: false
        },

        role: {
            type: String,
            enum: ["admin", "etudiant", "enseignant"],
            default: "etudiant",
            required: true
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model("User", userSchema);
