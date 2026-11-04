const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: process.env.SMTP_SECURE === "true",

    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_APP_PASSWORD?.replace(/\s/g, "")
    }
});

async function envoyerEmail({ to, subject, html }) {
    return transporter.sendMail({
        from: {
            name: process.env.MAIL_FROM_NAME || "ESIBATEC",
            address: process.env.SMTP_USER
        },
        to,
        subject,
        html
    });
}

module.exports = {
    transporter,
    envoyerEmail
};