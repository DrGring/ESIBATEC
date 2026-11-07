const documentsContainer = document.querySelector("#documents-container");
const logoutButton = document.querySelector("#logout-button");

const userName = document.querySelector("#user-name");
const userRole = document.querySelector("#user-role");

const searchInput = document.querySelector("#document-search");
const clearSearchButton = document.querySelector("#clear-search");
const documentsCount = document.querySelector("#documents-count");

const categoryButtons = document.querySelectorAll(".category-filter");

let tousLesDocuments = [];
let categorieActive = "Tous";
let utilisateurConnecte = null;

const typesAutorises = ["Mémoire", "Livre", "Document"];

// Vérifier la session et récupérer le profil
async function chargerUtilisateur() {
    const response = await fetch("/auth/me");

    if (response.status === 401) {
        window.location.href = "/login.html";
        return null;
    }

    const data = await response.json();

    if (!response.ok || !data.success || !data.user) {
        throw new Error("Impossible de récupérer votre profil.");
    }

    utilisateurConnecte = data.user;
    userName.textContent = utilisateurConnecte.name;

    if (utilisateurConnecte.role === "etudiant") {
        userRole.textContent = "Espace personnel étudiant";
    } else if (utilisateurConnecte.role === "enseignant") {
        userRole.textContent = "Espace personnel enseignant";
    } else {
        window.location.href = "/administration";
        return null;
    }

    return utilisateurConnecte;
}

// Charger tous les documents
async function chargerDocuments() {
    try {
        const response = await fetch("/api/documents");
        const data = await response.json();

        if (response.status === 401) {
            window.location.href = "/login.html";
            return;
        }

        if (!response.ok || !data.success) {
            throw new Error(
                data.message || "Impossible de charger les documents."
            );
        }

        tousLesDocuments = Array.isArray(data.documents)
            ? data.documents
            : [];

        const params = new URLSearchParams(window.location.search);
        const typeDemande = params.get("type");
        const rechercheInitiale = params.get("q");

        if (rechercheInitiale) {
            searchInput.value = rechercheInitiale;
    }

        if (typesAutorises.includes(typeDemande)) {
            categorieActive = typeDemande;
        }

        mettreAJourBoutonsCategories();
        afficherDocuments();

    } catch (error) {
        console.error(error);

        documentsContainer.textContent = error.message;
        documentsCount.textContent = "Erreur de chargement.";
    }
}

// =========================================
// MENU HAMBURGER — CATALOGUE
// =========================================

const menuToggle = document.getElementById("menu-toggle");
const navMenu = document.getElementById("nav-menu");

if (menuToggle && navMenu) {

    function fermerMenu() {
        navMenu.classList.remove("open");
        menuToggle.classList.remove("active");

        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Ouvrir le menu");
    }

    menuToggle.addEventListener("click", () => {
        const menuOuvert = navMenu.classList.toggle("open");

        menuToggle.classList.toggle("active", menuOuvert);
        menuToggle.setAttribute("aria-expanded", String(menuOuvert));

        menuToggle.setAttribute(
            "aria-label",
            menuOuvert ? "Fermer le menu" : "Ouvrir le menu"
        );
    });

    navMenu.querySelectorAll("a").forEach(lien => {
        lien.addEventListener("click", fermerMenu);
    });

    document.addEventListener("click", event => {
        if (
            !navMenu.contains(event.target) &&
            !menuToggle.contains(event.target)
        ) {
            fermerMenu();
        }
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            fermerMenu();
        }
    });
}

// Mettre en évidence la catégorie active
function mettreAJourBoutonsCategories() {
    categoryButtons.forEach(button => {
        const active = button.dataset.type === categorieActive;

        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", String(active));
    });
}

// Créer une carte de document
// Important : on utilise ressource et non document
function creerCarteDocument(ressource) {
    const card = document.createElement("article");
    card.className = "resource-card personal-resource-card";

    const type = ressource.type || "Document";

    const icon = document.createElement("div");
    icon.className = "resource-icon icon-green";

    icon.textContent = type === "Mémoire"
        ? "🎓"
        : type === "Livre"
            ? "📚"
            : "📄";

    const tag = document.createElement("span");
    tag.className = "resource-tag";
    tag.textContent = type.toUpperCase();

    const title = document.createElement("h3");
    title.textContent = ressource.titre || "Titre non renseigné";

    const author = document.createElement("p");
    author.textContent =
        `Auteur : ${ressource.auteur || "Non renseigné"}`;

    const field = document.createElement("p");
    field.textContent =
        `Filière : ${ressource.filiere || "Non renseignée"}`;

    const year = document.createElement("p");
    year.textContent =
        `Année : ${ressource.anneeRealisation || "Non renseignée"}`;

    const actions = document.createElement("div");
    actions.className = "document-actions";

    const viewLink = document.createElement("a");
    viewLink.href =
        `/api/documents/${encodeURIComponent(ressource._id)}/pdf`;

    viewLink.textContent = "Lire le PDF";
    viewLink.className = "card-link";
    viewLink.target = "_blank";
    viewLink.rel = "noopener noreferrer";

    const downloadLink = document.createElement("a");
    downloadLink.href =
        `/api/documents/${encodeURIComponent(ressource._id)}/download`;

    downloadLink.textContent = "Télécharger";
    downloadLink.className = "card-link";

    actions.append(viewLink, downloadLink);

    card.append(
        icon,
        tag,
        title,
        author,
        field,
        year,
        actions
    );

    return card;
}

// Filtrer et afficher les documents
function afficherDocuments() {
    const recherche = searchInput.value.trim().toLowerCase();

    const documentsFiltres = tousLesDocuments.filter(ressource => {
        const correspondCategorie =
            categorieActive === "Tous" ||
            ressource.type === categorieActive;

        const contenuRecherche = [
            ressource.titre,
            ressource.auteur,
            ressource.filiere,
            ressource.cycle,
            ressource.directeur,
            ressource.description,
            ressource.type,
            ressource.anneeRealisation
        ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

        const correspondRecherche =
            contenuRecherche.includes(recherche);

        return correspondCategorie && correspondRecherche;
    });

    documentsContainer.replaceChildren();

    documentsCount.textContent =
        `${documentsFiltres.length} ressource(s) disponible(s)`;

    if (documentsFiltres.length === 0) {
        const message = document.createElement("p");
        message.className = "empty-catalogue";

        message.textContent =
            "Aucune ressource ne correspond à votre recherche.";

        documentsContainer.appendChild(message);
        return;
    }

    documentsFiltres.forEach(ressource => {
        documentsContainer.appendChild(
            creerCarteDocument(ressource)
        );
    });
}

// Choisir une catégorie
categoryButtons.forEach(button => {
    button.addEventListener("click", () => {
        categorieActive = button.dataset.type;

        mettreAJourBoutonsCategories();
        afficherDocuments();

        const url = new URL(window.location.href);

        if (categorieActive === "Tous") {
            url.searchParams.delete("type");
        } else {
            url.searchParams.set("type", categorieActive);
        }

        window.history.replaceState({}, "", url);
    });
});

// Recherche pendant la saisie
searchInput.addEventListener("input", afficherDocuments);

// Lancer également la recherche avec Entrée
searchInput.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        event.preventDefault();
        afficherDocuments();
    }
});

// Effacer la recherche
clearSearchButton.addEventListener("click", () => {
    searchInput.value = "";
    afficherDocuments();
    searchInput.focus();
});

// Déconnexion
logoutButton.addEventListener("click", async () => {
    logoutButton.disabled = true;
    logoutButton.textContent = "Déconnexion...";

    try {
        const response = await fetch("/auth/logout", {
            method: "POST"
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "La déconnexion a échoué.");
        }

        window.location.href = "/";

    } catch (error) {
        alert(error.message);

        logoutButton.disabled = false;
        logoutButton.textContent = "Déconnexion";
    }
});

// Initialisation de l'espace personnel
async function initialiserEspace() {
    try {
        const user = await chargerUtilisateur();

        if (!user) return;

        await chargerDocuments();

    } catch (error) {
        console.error(error);
        documentsContainer.textContent = error.message;
    }
}

initialiserEspace();
