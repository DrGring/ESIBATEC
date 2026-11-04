const loginForm = document.querySelector("#login-form");
const registerForm = document.querySelector("#register-form");

const loginMessage = document.querySelector("#login-message");
const registerMessage = document.querySelector("#register-message");

const loginButton = document.querySelector("#login-button");
const registerButton = document.querySelector("#register-button");

const loginTab = document.querySelector("#login-tab");
const registerTab = document.querySelector("#register-tab");

const loginPanel = document.querySelector("#login-panel");
const registerPanel = document.querySelector("#register-panel");

const loadingScreen = document.querySelector("#auth-loading");
const loadingTitle = document.querySelector("#loading-title");
const loadingQuote = document.querySelector("#loading-quote");

let quoteInterval = null;

const citations = [
    "Chaque grand parcours commence par une première connexion.",
    "Ton travail d'aujourd'hui construit tes réussites de demain.",
    "Les rêves sont beaux, mais ceux qu'on construit sont encore mieux.",
    "Continue d'apprendre, le monde a besoin de tes idées.",
    "Même les plus grands développeurs ont commencé par une ligne de code.",
    "Petit à petit, tu construis quelque chose de grand.",
    "La réussite aime ceux qui persévèrent.",
    "Ton avenir se prépare avec les efforts d'aujourd'hui.",
    "Une nouvelle journée, une nouvelle occasion de progresser.",
    "Tu es connecté. Maintenant, place aux idées !"
];

// Changer d'onglet
function afficherOnglet(onglet) {
    const connexionActive = onglet === "login";

    loginPanel.hidden = !connexionActive;
    registerPanel.hidden = connexionActive;

    loginTab.classList.toggle("active", connexionActive);
    registerTab.classList.toggle("active", !connexionActive);

    loginTab.setAttribute("aria-selected", String(connexionActive));
    registerTab.setAttribute("aria-selected", String(!connexionActive));

    loginMessage.textContent = "";
    registerMessage.textContent = "";
}

loginTab.addEventListener("click", () => afficherOnglet("login"));
registerTab.addEventListener("click", () => afficherOnglet("register"));

// Démarrer le chargement pendant la vérification
function demarrerChargement(titre) {
    loadingTitle.textContent = titre;
    loadingScreen.hidden = false;
    loadingScreen.setAttribute("aria-hidden", "false");

    let index = Math.floor(Math.random() * citations.length);
    loadingQuote.textContent = citations[index];

    quoteInterval = setInterval(() => {
        index = (index + 1) % citations.length;
        loadingQuote.textContent = citations[index];
    }, 2500);
}

// Arrêter le chargement
function arreterChargement() {
    if (quoteInterval) {
        clearInterval(quoteInterval);
        quoteInterval = null;
    }

    loadingScreen.hidden = true;
    loadingScreen.setAttribute("aria-hidden", "true");
}

// Afficher le message de réussite pendant 3 secondes
function afficherSucces(titre) {
    if (quoteInterval) {
        clearInterval(quoteInterval);
        quoteInterval = null;
    }

    loadingTitle.textContent = titre;

    const index = Math.floor(Math.random() * citations.length);
    loadingQuote.textContent = citations[index];

    return new Promise((resolve) => {
        setTimeout(() => {
            arreterChargement();
            resolve();
        }, 3000);
    });
}

// Afficher une erreur
function afficherErreur(element, message) {
    element.textContent = message;
    element.className = "form-message error";
}

// Redirection selon le rôle de l'utilisateur
function redirigerApresConnexion(user) {
    if (!user || !user.role) {
        window.location.href = "/login.html";
        return;
    }

    const params = new URLSearchParams(window.location.search);
    const type = params.get("type");
    const query = params.get("q");

    const typesAutorises = ["Livre", "Mémoire", "Document"];

    let destination;

    if (user.role === "admin") {
        destination = "/administration";
    } else if (user.role === "etudiant") {
        destination = "/espace-etudiant";
    } else if (user.role === "enseignant") {
        destination = "/espace-enseignant";
    } else {
        window.location.href = "/login.html";
        return;
    }

    const destinationParams = new URLSearchParams();

    if (typesAutorises.includes(type) && user.role !== "admin") {
        destinationParams.set("type", type);
    }

    if (query && user.role !== "admin") {
        destinationParams.set("q", query);
    }

    const queryString = destinationParams.toString();

    if (queryString) {
        destination += `?${queryString}`;
    }

    window.location.href = destination;
}

/*function redirigerApresConnexion(user) {
    if (!user || !user.role) {
        window.location.href = "/login.html";
        return;
    }

    // Administrateur
    if (user.role === "admin") {
        window.location.href = "/administration";
        return;
    }

    // Récupérer la catégorie demandée
    const params = new URLSearchParams(window.location.search);
    const type = params.get("type");

    const typesAutorises = ["Livre", "Mémoire", "Document"];

    let destination;

    // Étudiant
    if (user.role === "etudiant") {
        destination = "/espace-etudiant";
    }

    // Enseignant
    else if (user.role === "enseignant") {
        destination = "/espace-enseignant";
    }

    // Rôle non reconnu
    else {
        window.location.href = "/login.html";
        return;
    }

    // Conserver la catégorie sélectionnée
    if (typesAutorises.includes(type)) {
        destination += `?type=${encodeURIComponent(type)}`;
    }

    window.location.href = destination;
}*/

// Connexion
loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    loginMessage.textContent = "";
    loginMessage.className = "form-message";

    loginButton.disabled = true;
    loginButton.textContent = "Connexion...";

    const email = document.querySelector("#login-email").value.trim();
    const password = document.querySelector("#login-password").value;

    demarrerChargement("Vérification de vos identifiants...");

    try {
        const response = await fetch("/auth/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Connexion impossible.");
        }

        // Afficher le succès pendant 3 secondes
        await afficherSucces("Connexion réussie !");

        // Rediriger selon le rôle
        redirigerApresConnexion(data.user);

    } catch (error) {
        arreterChargement();
        afficherErreur(loginMessage, error.message);

        loginButton.disabled = false;
        loginButton.textContent = "Se connecter";
    }
});

// Inscription
registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    registerMessage.textContent = "";
    registerMessage.className = "form-message";

    const name = document.querySelector("#register-name").value.trim();
    const email = document.querySelector("#register-email").value.trim();
    const role = document.querySelector("#register-role").value;
    const password = document.querySelector("#register-password").value;
    const confirmPassword =
        document.querySelector("#confirm-password").value;

    // Vérifier la confirmation du mot de passe
    if (password !== confirmPassword) {
        afficherErreur(
            registerMessage,
            "Les deux mots de passe ne correspondent pas."
        );
        return;
    }

    registerButton.disabled = true;
    registerButton.textContent = "Création du compte...";

    demarrerChargement("Création de votre compte...");

    try {
        const response = await fetch("/auth/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name,
                email,
                password,
                role
            })
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Inscription impossible.");
        }

        // Afficher le succès pendant 3 secondes
        await afficherSucces("Inscription réussie !");

        // Rediriger selon le rôle
        redirigerApresConnexion(data.user);

    } catch (error) {
        arreterChargement();
        afficherErreur(registerMessage, error.message);

        registerButton.disabled = false;
        registerButton.textContent = "Créer mon compte";
    }
});
