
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

        const existingAdmin = await User.exists({ role: "admin" });

        if (existingAdmin) {
            console.log("Un compte administrateur existe déjà.");
            return;
        }

        const name = (await rl.question("Nom de l'administrateur : ")).trim();
        const email = (
            await rl.question("Adresse e-mail de l'administrateur : ")
        ).trim().toLowerCase();
        const password = await rl.question("Mot de passe (12 caractères minimum) : ");

        if (!name || !email || password.length < 12) {
            throw new Error(
                "Nom et e-mail obligatoires ; le mot de passe doit contenir au moins 12 caractères."
            );
        }

        const passwordHash = await bcrypt.hash(password, 12);

        await User.create({
            name,
            email,
            password: passwordHash,
            role: "admin"
        });

        console.log("Compte administrateur créé avec succès.");
    } finally {
        rl.close();
        await mongoose.disconnect();
    }
}

main().catch((error) => {
    console.error("Erreur :", error.message);
    process.exitCode = 1;
});
