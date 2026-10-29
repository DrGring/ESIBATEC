function requireAuth(req, res, next) {
    if (!req.session || !req.session.user) {
        return res.status(401).json({
            success: false,
            message: "Veuillez vous connecter."
        });
    }

    next();
}

function requireRole(...roles) {
    return function (req, res, next) {
        if (!req.session || !req.session.user) {
            return res.status(401).json({
                success: false,
                message: "Veuillez vous connecter."
            });
        }

        if (!roles.includes(req.session.user.role)) {
            return res.status(403).json({
                success: false,
                message: "Vous n'avez pas l'autorisation d'accéder à cette ressource."
            });
        }

        next();
    };
}

module.exports = { requireAuth, requireRole };
