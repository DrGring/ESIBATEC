
const express = require("express");
const path = require("path");

const app = express();
const PORT = 3000;

// Servir les fichiers de la page d'accueil
app.use(express.static(path.join(__dirname, "public")));

app.listen(PORT, () => {
    console.log(`ESIBATEC fonctionne sur http://localhost:${PORT}`);
});
