require("dotenv").config();

const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const readline = require("node:readline/promises");
const { stdin, stdout } = require("node:process");

const User = require("../models/User");
const connectDB = require("../config/db");

async function main() {
    const rl = readline.createInterface({ input: stdin, output: stdout });

    try {
        await connectDB();

        const profils = [
            {
                name: "Etudiant Test",
                email: "etudiant@test.com",
                role: "etudiant"
            },
            {
                name: "Enseignant Test",
                email: "enseignant@test.com",
                role: "enseignant"
            }
        ];

        for (const profil of profils) {
            const existingUser = await User.findOne({
                email: profil.email
            });

            if (existingUser) {
                console.log(`Le compte ${profil.email} existe déjà.`);
                continue;
            }

            const password = await rl.question(
                `Mot de passe pour ${profil.email} (12 caractères minimum) : `
            );

            if (password.length < 12) {
                throw new Error(
                    "Le mot de passe doit contenir au moins 12 caractères."
                );
            }

            const passwordHash = await bcrypt.hash(password, 12);

            await User.create({
                ...profil,
                password: passwordHash
            });

            console.log(`Compte ${profil.role} créé avec succès.`);
        }
    } finally {
        rl.close();
        await mongoose.disconnect();
    }
}

main().catch((error) => {
    console.error("Erreur :", error.message);
    process.exitCode = 1;
});
