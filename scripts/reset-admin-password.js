require("dotenv").config();

const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const readline = require("node:readline/promises");
const { stdin, stdout } = require("node:process");

const User = require("../models/User");
const connectDB = require("../config/db");

// Saisie du mot de passe sans afficher les caractères
function askHidden(prompt) {
    return new Promise((resolve, reject) => {
        if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
            reject(new Error("Exécute ce script directement dans le terminal."));
            return;
        }

        let answer = "";

        stdout.write(prompt);
        stdin.setRawMode(true);
        stdin.resume();

        function cleanup() {
            stdin.removeListener("data", onData);
            stdin.setRawMode(false);
            stdin.pause();
        }

        function onData(chunk) {
            for (const byte of chunk) {
                if (byte === 3) {
                    cleanup();
                    stdout.write("\n");
                    reject(new Error("Saisie interrompue."));
                    return;
                }

                if (byte === 13 || byte === 10) {
                    cleanup();
                    stdout.write("\n");
                    resolve(answer);
                    return;
                }

                if (byte === 8 || byte === 127) {
                    answer = answer.slice(0, -1);
                } else if (byte >= 32 && byte <= 126) {
                    answer += String.fromCharCode(byte);
                }
            }
        }

        stdin.on("data", onData);
    });
}

async function main() {
    let rl;

    try {
        await connectDB();

        rl = readline.createInterface({
            input: stdin,
            output: stdout
        });

        const email = (
            await rl.question("Adresse e-mail de l'administrateur : ")
        ).trim().toLowerCase();

        rl.close();
        rl = null;

        const admin = await User.findOne({
            email,
            role: "admin"
        });

        if (!admin) {
            throw new Error("Aucun administrateur trouvé avec cette adresse.");
        }

        const password = await askHidden(
            "Nouveau mot de passe (12 caractères minimum) : "
        );

        const confirmation = await askHidden(
            "Confirme le nouveau mot de passe : "
        );

        if (password.length < 12) {
            throw new Error(
                "Le mot de passe doit contenir au moins 12 caractères."
            );
        }

        if (password !== confirmation) {
            throw new Error("Les deux mots de passe ne correspondent pas.");
        }

        admin.password = await bcrypt.hash(password, 12);
        await admin.save();

        console.log("Mot de passe administrateur remplacé avec succès.");
    } finally {
        if (rl) rl.close();

        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
        }
    }
}

main().catch((error) => {
    console.error("Erreur :", error.message);
    process.exitCode = 1;
});
