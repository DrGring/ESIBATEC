require("dotenv").config();

const { transporter, envoyerEmail } = require("../config/mailer");

async function testerEmail() {
    try {
        console.log("Vérification de la connexion Gmail...");

        await transporter.verify();

        console.log("Connexion SMTP réussie !");

        const resultat = await envoyerEmail({
            to: process.env.SMTP_USER,
            subject: "Test d'envoi ESIBATEC",
            html: `
                <div style="font-family: Arial, sans-serif; padding: 20px;">
                    <h2>ESIBATEC</h2>
                    <p>Félicitations ! L'envoi des e-mails fonctionne.</p>
                    <p>Nous pourrons utiliser ce système pour envoyer les codes de vérification des comptes.</p>
                </div>
            `
        });

        console.log("E-mail envoyé :", resultat.messageId);
    } catch (error) {
        console.error("Échec du test SMTP :", error.message);
    }
}

testerEmail();