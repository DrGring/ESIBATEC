const bcrypt = require("bcrypt");
const User = require("../models/User");

// Créer une session après authentification
function creerSession(req, res, user, next, statusCode = 200, message = "Connexion réussie.") {
    req.session.regenerate((error) => {
        if (error) return next(error);

        req.session.user = {
            id: user._id.toString(),
            name: user.name,
            role: user.role
        };

        req.session.save((saveError) => {
            if (saveError) return next(saveError);

            return res.status(statusCode).json({
                success: true,
                message,
                user: req.session.user
            });
        });
    });
}

// Inscription étudiant ou enseignant
async function register(req, res, next) {
    try {
        const { name, email, password, role } = req.body;

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            typeof role !== "string"
        ) {
            return res.status(400).json({
                success: false,
                message: "Veuillez remplir correctement tous les champs."
            });
        }

        const nom = name.trim();
        const adresseEmail = email.trim().toLowerCase();

        if (nom.length < 2 || nom.length > 80) {
            return res.status(400).json({
                success: false,
                message: "Le nom doit contenir entre 2 et 80 caractères."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Le mot de passe doit contenir au moins 8 caractères."
            });
        }

        const rolesAutorises = ["etudiant", "enseignant"];

        if (!rolesAutorises.includes(role)) {
            return res.status(403).json({
                success: false,
                message: "Ce type de compte ne peut pas être créé depuis l'inscription."
            });
        }

        const utilisateurExistant = await User.findOne({
            email: adresseEmail
        });

        if (utilisateurExistant) {
            return res.status(409).json({
                success: false,
                message: "Cette adresse e-mail est déjà utilisée."
            });
        }

        const motDePasseHash = await bcrypt.hash(password, 12);

        const nouvelUtilisateur = await User.create({
            name: nom,
            email: adresseEmail,
            password: motDePasseHash,
            role
        });

        return creerSession(
            req,
            res,
            nouvelUtilisateur,
            next,
            201,
            "Compte créé avec succès."
        );
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Cette adresse e-mail est déjà utilisée."
            });
        }

        next(error);
    }
}

// Connexion
async function login(req, res, next) {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "L'adresse e-mail et le mot de passe sont obligatoires."
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        }).select("+password");

        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({
                success: false,
                message: "Adresse e-mail ou mot de passe incorrect."
            });
        }

        return creerSession(req, res, user, next);
    } catch (error) {
        next(error);
    }
}

// Liste des étudiants et enseignants (administrateur uniquement)
async function getUsers(req, res, next) {
    try {
        const utilisateurs = await User.find({
            role: { $in: ["etudiant", "enseignant"] }
        })
            .select("name email role createdAt")
            .sort({ createdAt: -1 })
            .lean();

        const etudiants = utilisateurs.filter(
            utilisateur => utilisateur.role === "etudiant"
        );

        const enseignants = utilisateurs.filter(
            utilisateur => utilisateur.role === "enseignant"
        );

        return res.status(200).json({
            success: true,
            statistiques: {
                totalEtudiants: etudiants.length,
                totalEnseignants: enseignants.length,
                totalUtilisateurs: utilisateurs.length
            },
            etudiants,
            enseignants
        });
    } catch (error) {
        next(error);
    }
}

// Déconnexion
function logout(req, res, next) {
    req.session.destroy((error) => {
        if (error) return next(error);

        res.clearCookie("esibatec.sid");

        return res.status(200).json({
            success: true,
            message: "Déconnexion réussie."
        });
    });
}

module.exports = {
    register,
    login,
    getUsers,
    logout
};
