require("dotenv").config();

const express = require("express");
const path = require("path");
const session = require("express-session");
const MongoStore = require("connect-mongo").default;

const connectDB = require("./config/db");
const authRoutes = require("./routes/auth.route");
const documentRoutes = require("./routes/document.route");

const {
    requireAuth,
    requireRole
} = require("./middlewares/auth.middleware");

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

// Routes d'authentification et de gestion des documents
app.use("/auth", authRoutes);
app.use("/api/documents", documentRoutes);

// Informations de l'utilisateur connecté
app.get("/auth/me", requireAuth, (req, res) => {
    res.status(200).json({
        success: true,
        user: req.session.user
    });
});

// Espace étudiant
app.get(
    "/espace-etudiant",
    requireRole("etudiant"),
    (req, res) => {
        res.sendFile(
            path.join(__dirname, "private", "catalogue.html")
        );
    }
);

// Espace enseignant
app.get(
    "/espace-enseignant",
    requireRole("enseignant"),
    (req, res) => {
        res.sendFile(
            path.join(__dirname, "private", "catalogue.html")
        );
    }
);

// Espace administrateur
app.get(
    "/administration",
    requireRole("admin"),
    (req, res) => {
        res.sendFile(
            path.join(__dirname, "private", "administration.html")
        );
    }
);

// Catalogue : réservé aux utilisateurs connectés
app.get("/catalogue", (req, res) => {
    const query = typeof req.query.q === "string"
        ? req.query.q.trim().slice(0, 200)
        : "";

    const type = typeof req.query.type === "string"
        ? req.query.type
        : "";

    // Visiteur non connecté : conserver sa recherche
    if (!req.session || !req.session.user) {
        const params = new URLSearchParams();

        if (query) params.set("q", query);
        if (["Livre", "Mémoire", "Document"].includes(type)) {
            params.set("type", type);
        }

        const queryString = params.toString();

        return res.redirect(
            queryString
                ? `/login.html?${queryString}`
                : "/login.html"
        );
    }

    const user = req.session.user;

    // Orienter chaque utilisateur vers son espace
    let destination;

    if (user.role === "admin") {
        destination = "/administration";
    } else if (user.role === "etudiant") {
        destination = "/espace-etudiant";
    } else if (user.role === "enseignant") {
        destination = "/espace-enseignant";
    } else {
        return res.status(403).send("Accès non autorisé.");
    }

    const params = new URLSearchParams();

    if (query && user.role !== "admin") {
        params.set("q", query);
    }

    if (
        ["Livre", "Mémoire", "Document"].includes(type) &&
        user.role !== "admin"
    ) {
        params.set("type", type);
    }

    const queryString = params.toString();

    if (queryString) {
        destination += `?${queryString}`;
    }

    return res.redirect(destination);
});

/*app.get("/catalogue", requireAuth, (req, res) => {
    res.sendFile(
        path.join(__dirname, "private", "catalogue.html")
    );
});*/

// Servir les fichiers publics (CSS, JavaScript, images...)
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
    console.error(
        "Impossible de démarrer ESIBATEC :",
        error.message
    );
    process.exit(1);
});
