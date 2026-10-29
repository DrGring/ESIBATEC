const readline = require("readline");
const fs = require("fs");

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

function demander(question) {
    return new Promise((resolve) => {
        rl.question(question, resolve);
    });
}

function demanderMotDePasse() {
    return new Promise((resolve) => {
        process.stdout.write("Mot de passe : ");

        let password = "";

        process.stdin.setRawMode(true);
        process.stdin.resume();

        process.stdin.on("data", function lire(touche) {
            const caractere = touche.toString();

            if (caractere === "\u0003") {
                process.stdout.write("\n");
                process.exit();
            }

            if (caractere === "\r" || caractere === "\n") {
                process.stdin.setRawMode(false);
                process.stdin.pause();
                process.stdin.removeListener("data", lire);
                process.stdout.write("\n");
                resolve(password);
            } else if (caractere === "\u007f") {
                password = password.slice(0, -1);
            } else {
                password += caractere;
            }
        });
    });
}

async function main() {
    try {
        const email = (await demander("Adresse e-mail : ")).trim();
        const password = await demanderMotDePasse();

        rl.close();

        const response = await fetch("http://localhost:3000/auth/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        console.log("Statut HTTP :", response.status);
        console.log("Réponse :", data);

        if (response.ok) {
            const cookies = response.headers.getSetCookie();
            const sessionCookie = cookies.find((cookie) =>
                cookie.startsWith("esibatec.sid=")
            );

            if (sessionCookie) {
                const cookieValue = sessionCookie.split(";")[0];

                fs.writeFileSync(
                    "/tmp/esibatec-cookies.txt",
                    `# Netscape HTTP Cookie File\nlocalhost\tFALSE\t/\tFALSE\t0\tesibatec.sid\t${cookieValue.split("=")[1]}\n`,
                    { mode: 0o600 }
                );

                console.log("Cookie de session enregistré.");
            }
        }
    } catch (error) {
        console.error("Erreur :", error.message);
        rl.close();
        process.exitCode = 1;
    }
}

main();
