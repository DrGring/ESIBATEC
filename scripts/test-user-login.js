require("dotenv").config();

const fs = require("node:fs/promises");
const readline = require("node:readline/promises");
const { stdin, stdout } = require("node:process");

async function main() {
    const rl = readline.createInterface({ input: stdin, output: stdout });

    try {
        const email = process.argv[2];

        if (!email) {
            throw new Error("Indique une adresse e-mail.");
        }

        const password = await rl.question("Mot de passe : ");

        const response = await fetch("http://localhost:3000/auth/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });

        const contenu = await response.text();
        let data;

        try {
            data = JSON.parse(contenu);
        } catch {
            throw new Error(
                `Réponse inattendue du serveur (HTTP ${response.status}).`
            );
        }

        console.log("Statut HTTP :", response.status);
        console.log(data.message || "Réponse reçue.");

        if (!response.ok) return;

        const cookie = response.headers.get("set-cookie");

        if (!cookie) {
            throw new Error("Aucun cookie de session reçu.");
        }

        const nomFichier = email.startsWith("etudiant")
            ? "/tmp/esibatec-etudiant.txt"
            : "/tmp/esibatec-enseignant.txt";

        await fs.writeFile(nomFichier, cookie.split(";")[0], {
            mode: 0o600
        });

        await fs.chmod(nomFichier, 0o600);

        console.log("Session enregistrée :", nomFichier);
    } finally {
        rl.close();
    }
}

main().catch(error => {
    console.error("Erreur :", error.message);
    process.exitCode = 1;
});

