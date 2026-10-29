const bcrypt = require("bcrypt");
const User = require("../models/User");

// Connexion d'un utilisateur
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

        // Renouveler la session après l'authentification
        req.session.regenerate((error) => {
            if (error) return next(error);

            req.session.user = {
                id: user._id.toString(),
                name: user.name,
                role: user.role
            };

            req.session.save((saveError) => {
                if (saveError) return next(saveError);

                return res.status(200).json({
                    success: true,
                    message: "Connexion réussie.",
                    user: req.session.user
                });
            });
        });
    } catch (error) {
        next(error);
    }
}

// Déconnexion d'un utilisateur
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

module.exports = { login, logout };
