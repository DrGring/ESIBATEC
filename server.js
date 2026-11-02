require("dotenv").config();

const express = require("express");
const path = require("path");
const session = require("express-session");
const MongoStore = require("connect-mongo").default;

const connectDB = require("./config/db");
const authRoutes = require("./routes/auth.route");
const documentRoutes = require("./routes/document.route");

const app = express();
const PORT = process.env.PORT || 3000;

if (!process.env.SESSION_SECRET) {
    throw new Error("La variable SESSION_SECRET est absente du fichier .env");
}

// Lire les données envoyées par les formulaires
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Configurer les sessions stockées dans MongoDB
app.use(
    session({
        name: "esibatec.sid",
        secret: process.env.SESSION_SECRET,
        resave: false,
        saveUninitialized: false,
        store: MongoStore.create({
            mongoUrl: process.env.MONGODB_URI,
            collectionName: "sessions",
            ttl: 14 * 24 * 60 * 60
        }),
        cookie: {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            maxAge: 14 * 24 * 60 * 60 * 1000
        }
    })
);

// Routes d'authentification
app.use("/auth", authRoutes);
app.use("/api/documents", documentRoutes);



// Page catalogue : accessible uniquement aux utilisateurs connectés
app.get("/catalogue", (req, res) => {
    if (!req.session || !req.session.user) {
        return res.redirect("/login.html?next=%2Fcatalogue");
    }

    return res.sendFile(path.join(__dirname, "private", "catalogue.html"));
});



// Servir les fichiers publics
app.use(express.static(path.join(__dirname, "public")));

// Gestionnaire d'erreurs
app.use((err, req, res, next) => {
    console.error(err);

    if (res.headersSent) {
        return next(err);
    }

    res.status(500).json({
        success: false,
        message: "Une erreur interne est survenue."
    });
});

// Démarrer le serveur après la connexion à MongoDB
async function startServer() {
    await connectDB();

    app.listen(PORT, () => {
        console.log(`ESIBATEC fonctionne sur http://localhost:${PORT}`);
    });
}

startServer().catch((error) => {
    console.error("Impossible de démarrer ESIBATEC :", error.message);
    process.exit(1);
});


/*
const express = require("express");
const path = require("path");

const app = express();
const PORT = 3000;

// Servir les fichiers de la page d'accueil
app.use(express.static(path.join(__dirname, "public")));

app.listen(PORT, () => {
    console.log(`ESIBATEC fonctionne sur http://localhost:${PORT}`);
});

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
*/
