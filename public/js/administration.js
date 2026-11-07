
const documentForm = document.querySelector("#document-form");
const documentContainer = document.querySelector("#admin-documents-container");
const documentMessage = document.querySelector("#document-message");

const saveButton = document.querySelector("#save-document-button");
const cancelButton = document.querySelector("#cancel-edit-button");
const logoutButton = document.querySelector("#logout-button");

const searchInput = document.querySelector("#admin-search");

const formTitle = document.querySelector("#form-title");
const adminWelcome = document.querySelector("#admin-welcome");

const documentIdInput = document.querySelector("#document-id");
const fichierInput = document.querySelector("#fichier");

let documents = [];
let modeModification = false;

// Vérifier que l'utilisateur est administrateur
async function verifierAdministrateur() {
    try {
        const response = await fetch("/auth/me");

        if (!response.ok) {
            window.location.href = "/login.html";
            return false;
        }

        const data = await response.json();

        if (!data.user || data.user.role !== "admin") {
            window.location.href = "/login.html";
            return false;
        }

        adminWelcome.textContent =
            `Bienvenue ${data.user.name}, gérez votre bibliothèque numérique.`;

        return true;

    } catch (error) {
        console.error("Erreur de vérification :", error);
        window.location.href = "/login.html";
        return false;
    }
}

// Afficher un message
function afficherMessage(message, type = "success") {
    documentMessage.textContent = message;
    documentMessage.className = `form-message ${type}`;
}

// Réinitialiser le formulaire
function reinitialiserFormulaire() {
    documentForm.reset();

    documentIdInput.value = "";
    fichierInput.required = true;

    modeModification = false;

    formTitle.textContent = "Ajouter une ressource";
    saveButton.textContent = "Ajouter le document";

    cancelButton.hidden = true;

    documentMessage.textContent = "";
    documentMessage.className = "form-message";
}

// Charger les documents depuis l'API
async function chargerDocuments() {
    documentContainer.textContent = "Chargement des documents...";

    try {
        const response = await fetch("/api/documents");

        if (!response.ok) {
            throw new Error("Impossible de récupérer les documents.");
        }

        const data = await response.json();

        documents = Array.isArray(data.documents)
            ? data.documents
            : [];

        afficherStatistiques();
        afficherDocuments();

    } catch (error) {
        console.error(error);

        documentContainer.textContent =
            "Une erreur est survenue lors du chargement des documents.";
    }
}

// Calculer les statistiques
function afficherStatistiques() {
    const total = documents.length;

    const memoires = documents.filter(
        document => document.type === "Mémoire"
    ).length;

    const livres = documents.filter(
        document => document.type === "Livre"
    ).length;

    const autres = documents.filter(
        document => document.type === "Document"
    ).length;

    document.querySelector("#total-documents").textContent = total;
    document.querySelector("#total-memoires").textContent = memoires;
    document.querySelector("#total-livres").textContent = livres;
    document.querySelector("#total-autres").textContent = autres;
}

// Créer un élément HTML avec du texte sécurisé
function creerElement(tag, className, contenu) {
    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    element.textContent = contenu ?? "";

    return element;
}


/* =====================================
   LECTEUR PDF INTÉGRÉ
===================================== */

const pdfViewerModal = document.querySelector("#pdf-viewer-modal");
const pdfViewerFrame = document.querySelector("#pdf-viewer-frame");
const pdfViewerTitle = document.querySelector("#pdf-viewer-title");
const closePdfViewer = document.querySelector("#close-pdf-viewer");

const pdfZoomIn = document.querySelector("#pdf-zoom-in");
const pdfZoomOut = document.querySelector("#pdf-zoom-out");
const pdfZoomLevel = document.querySelector("#pdf-zoom-level");

let zoomPDF = 100;

function ouvrirLecteurPDF(ressource) {
    const id = encodeURIComponent(ressource._id);

    pdfViewerTitle.textContent =
        ressource.titre || "Lecture du mémoire";

    pdfViewerFrame.src = `/api/documents/${id}/pdf`;

    zoomPDF = 100;
    pdfZoomLevel.textContent = `${zoomPDF} %`;

    pdfViewerModal.hidden = false;
    document.body.style.overflow = "hidden";
}

function fermerLecteurPDF() {
    pdfViewerModal.hidden = true;
    pdfViewerFrame.src = "about:blank";
    document.body.style.overflow = "";
}

closePdfViewer.addEventListener("click", fermerLecteurPDF);

pdfViewerModal.addEventListener("click", event => {
    if (event.target === pdfViewerModal) {
        fermerLecteurPDF();
    }
});

document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !pdfViewerModal.hidden) {
        fermerLecteurPDF();
    }
});

// Commandes de zoom
pdfZoomIn.addEventListener("click", () => {
    zoomPDF = Math.min(zoomPDF + 10, 200);
    pdfZoomLevel.textContent = `${zoomPDF} %`;
});

pdfZoomOut.addEventListener("click", () => {
    zoomPDF = Math.max(zoomPDF - 10, 50);
    pdfZoomLevel.textContent = `${zoomPDF} %`;
});


// Afficher la liste des documents

function afficherDocuments() {
    const recherche = searchInput.value.trim().toLowerCase();

    const resultats = documents.filter(ressource => {
        const contenu = [
            ressource.titre,
            ressource.auteur,
            ressource.filiere,
            ressource.cycle,
            ressource.type,
            ressource.directeur,
            ressource.description
        ].join(" ").toLowerCase();

        return contenu.includes(recherche);
    });

    documentContainer.replaceChildren();

    if (resultats.length === 0) {
        const message = creerElement(
            "p",
            "admin-empty",
            documents.length === 0
                ? "Aucun document enregistré pour le moment."
                : "Aucun document ne correspond à votre recherche."
        );

        documentContainer.appendChild(message);
        return;
    }

    const liste = document.createElement("div");
    liste.className = "admin-document-list";

    resultats.forEach(ressource => {
        const carte = document.createElement("article");
        carte.className = "admin-document-card";

        const informations = document.createElement("div");
        informations.className = "admin-document-info";

        const titre = creerElement("h3", "", ressource.titre);

        const type = creerElement(
            "span",
            "admin-document-type",
            ressource.type
        );

        const auteur = creerElement(
            "p",
            "",
            `Auteur : ${ressource.auteur || "Non renseigné"}`
        );

        const filiere = creerElement(
            "p",
            "",
            `Filière : ${ressource.filiere || "Non renseignée"}`
        );

        const cycle = creerElement(
            "p",
            "",
            `Cycle : ${ressource.cycle || "Non renseigné"}`
        );

        const actions = document.createElement("div");
        actions.className = "admin-document-actions";

        const consulter = document.createElement("button");
        consulter.type = "button";
        consulter.className = "admin-action-button";
        consulter.textContent = "Consulter PDF";

        consulter.addEventListener("click", () => {
            ouvrirLecteurPDF(ressource);
        });

        const telecharger = document.createElement("a");
        telecharger.href = `/api/documents/${encodeURIComponent(ressource._id)}/download`;
        telecharger.className = "admin-action-link";
        telecharger.textContent = "Télécharger";

        const modifier = creerElement(
            "button",
            "admin-action-button edit",
            "Modifier"
        );

        modifier.type = "button";
        modifier.addEventListener("click", () => {
            preparerModification(ressource._id);
        });

        const supprimer = creerElement(
            "button",
            "admin-action-button delete",
            "Supprimer"
        );

        supprimer.type = "button";
        supprimer.addEventListener("click", () => {
            supprimerDocument(ressource._id);
        });

        informations.append(
            titre,
            type,
            auteur,
            filiere,
            cycle
        );

        actions.append(
            consulter,
            telecharger,
            modifier,
            supprimer
        );

        carte.append(informations, actions);
        liste.appendChild(carte);
    });

    documentContainer.appendChild(liste);
}


// Ajouter ou modifier un document
documentForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const id = documentIdInput.value;
    const fichier = fichierInput.files[0];

    if (!modeModification && !fichier) {
        afficherMessage(
            "Veuillez sélectionner un fichier PDF.",
            "error"
        );
        return;
    }

    if (fichier) {
        if (
            fichier.type !== "application/pdf" ||
            !fichier.name.toLowerCase().endsWith(".pdf")
        ) {
            afficherMessage(
                "Veuillez sélectionner un fichier PDF valide.",
                "error"
            );
            return;
        }

        if (fichier.size > 20 * 1024 * 1024) {
            afficherMessage(
                "Le fichier ne doit pas dépasser 20 Mo.",
                "error"
            );
            return;
        }
    }

    const formData = new FormData(documentForm);

    saveButton.disabled = true;
    saveButton.textContent = "Enregistrement...";

    try {
        const url = modeModification
            ? `/api/documents/${encodeURIComponent(id)}`
            : "/api/documents";

        const methode = modeModification ? "PUT" : "POST";

        const response = await fetch(url, {
            method: methode,
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "Une erreur est survenue."
            );
        }

        afficherMessage(data.message, "success");

        reinitialiserFormulaire();

        await chargerDocuments();

    } catch (error) {
        afficherMessage(error.message, "error");
    } finally {
        saveButton.disabled = false;

        if (modeModification) {
            saveButton.textContent = "Enregistrer les modifications";
        } else {
            saveButton.textContent = "Ajouter le document";
        }
    }
});

// Préparer la modification d'un document

function preparerModification(id) {
    const ressource = documents.find(
        element => element._id === id
    );

    if (!ressource) return;

    modeModification = true;

    documentIdInput.value = ressource._id;

    document.querySelector("#titre").value = ressource.titre || "";
    document.querySelector("#auteur").value = ressource.auteur || "";
    document.querySelector("#type").value = ressource.type || "Mémoire";
    document.querySelector("#cycle").value = ressource.cycle || "Licence";
    document.querySelector("#filiere").value = ressource.filiere || "";

    document.querySelector("#anneeRealisation").value =
        ressource.anneeRealisation || "";

    document.querySelector("#directeur").value =
        ressource.directeur || "";

    document.querySelector("#description").value =
        ressource.description || "";

    fichierInput.value = "";
    fichierInput.required = false;

    formTitle.textContent = "Modifier une ressource";
    saveButton.textContent = "Enregistrer les modifications";
    cancelButton.hidden = false;

    documentMessage.textContent =
        "Laissez le champ PDF vide pour conserver le fichier actuel.";

    documentMessage.className = "form-message";

    document.querySelector("#document-form-section").scrollIntoView({
        behavior: "smooth"
    });
}


// Annuler une modification
cancelButton.addEventListener("click", reinitialiserFormulaire);

// Supprimer un document
async function supprimerDocument(id) {
    const document = documents.find(
        element => element._id === id
    );

    if (!document) return;

    const confirmation = window.confirm(
        `Voulez-vous vraiment supprimer "${document.titre}" ?`
    );

    if (!confirmation) return;

    try {
        const response = await fetch(
            `/api/documents/${encodeURIComponent(id)}`,
            {
                method: "DELETE"
            }
        );

        const data = await response.json();

        if (!response.ok) {
            throw new Error(
                data.message || "La suppression a échoué."
            );
        }

        alert(data.message);

        if (documentIdInput.value === id) {
            reinitialiserFormulaire();
        }

        await chargerDocuments();

    } catch (error) {
        alert(error.message);
    }
}

// Recherche instantanée
searchInput.addEventListener("input", afficherDocuments);

// Déconnexion
logoutButton.addEventListener("click", async () => {
    try {
        await fetch("/auth/logout", {
            method: "POST"
        });
    } catch (error) {
        console.error("Erreur de déconnexion :", error);
    }

    window.location.href = "/login.html";
});

// Initialisation
async function initialiserAdministration() {
    const autorise = await verifierAdministrateur();

    if (!autorise) return;

    await chargerDocuments();
}

initialiserAdministration();

/* =========================================
   MENU HAMBURGER — ADMINISTRATION
========================================= */

const adminMenuToggle = document.querySelector("#admin-menu-toggle");
const adminSidebar = document.querySelector("#admin-sidebar");
const adminSidebarOverlay = document.querySelector("#admin-sidebar-overlay");

function ouvrirMenuAdmin() {
    adminSidebar.classList.add("admin-sidebar-open");
    adminSidebarOverlay.classList.add("active");
    document.body.classList.add("admin-menu-open");

    adminMenuToggle.setAttribute("aria-expanded", "true");
    adminMenuToggle.setAttribute("aria-label", "Fermer le menu");
}

function fermerMenuAdmin() {
    adminSidebar.classList.remove("admin-sidebar-open");
    adminSidebarOverlay.classList.remove("active");
    document.body.classList.remove("admin-menu-open");

    adminMenuToggle.setAttribute("aria-expanded", "false");
    adminMenuToggle.setAttribute("aria-label", "Ouvrir le menu");
}

if (adminMenuToggle && adminSidebar && adminSidebarOverlay) {

    adminMenuToggle.addEventListener("click", () => {
        const menuOuvert = adminSidebar.classList.contains("admin-sidebar-open");

        if (menuOuvert) {
            fermerMenuAdmin();
        } else {
            ouvrirMenuAdmin();
        }
    });

    adminSidebarOverlay.addEventListener("click", fermerMenuAdmin);

    // Fermer avec la touche Échap
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            fermerMenuAdmin();
        }
    });

    // Fermer après avoir sélectionné une rubrique
    adminSidebar.querySelectorAll("a").forEach((lien) => {
        lien.addEventListener("click", fermerMenuAdmin);
    });

    // Réinitialiser le menu lorsqu'on repasse sur grand écran
    window.addEventListener("resize", () => {
        if (window.innerWidth > 1024) {
            fermerMenuAdmin();
        }
    });
}
