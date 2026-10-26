/*
const express = require("express");
const path = require("path");

const app = express();
const PORT = 3000;

// Servir les fichiers de la page d'accueil
app.use(express.static(path.join(__dirname, "public")));

app.listen(PORT, () => {
    console.log(`ESIBATEC fonctionne sur http://localhost:${PORT}`);
});*/

require("dotenv").config();

const express = require("express");
const path = require("path");
const connectDB = require("./config/db");

const app = express();
const PORT = process.env.PORT || 3000;

// Lire les données envoyées par les formulaires
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Servir les fichiers publics (HTML, CSS, JavaScript, images)
app.use(express.static(path.join(__dirname, "public")));

// Démarrer le serveur après la connexion à MongoDB
async function startServer() {
    await connectDB();

    app.listen(PORT, () => {
        console.log(`ESIBATEC fonctionne sur http://localhost:${PORT}`);
    });
}

startServer();

