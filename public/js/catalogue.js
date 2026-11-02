const documentsContainer = document.querySelector("#documents-container");
const logoutButton = document.querySelector("#logout-button");

// Récupérer la catégorie choisie
const params = new URLSearchParams(window.location.search);
const type = params.get("type");

const typesAutorises = ["Livre", "Mémoire", "Document"];

async function chargerDocuments() {
    try {
        // Construire l'adresse de l'API selon la catégorie
        const url = typesAutorises.includes(type)
            ? `/api/documents?type=${encodeURIComponent(type)}`
            : "/api/documents";

        const response = await fetch(url);
        const data = await response.json();

        if (response.status === 401) {
            window.location.href = "/login.html?next=%2Fcatalogue";
            return;
        }

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Impossible de charger les documents.");
        }

        documentsContainer.replaceChildren();

        if (data.documents.length === 0) {
            documentsContainer.textContent =
                "Aucun document n'est disponible dans cette catégorie pour le moment.";
            return;
        }

        data.documents.forEach((document) => {
            const card = document.createElement("article");
            card.className = "resource-card";

            const title = document.createElement("h2");
            title.textContent = document.titre;

            const author = document.createElement("p");
            author.textContent = `Auteur : ${document.auteur}`;

            const field = document.createElement("p");
            field.textContent = `Filière : ${document.filiere}`;

            const cycle = document.createElement("p");
            cycle.textContent = `Cycle : ${document.cycle}`;

            const year = document.createElement("p");
            year.textContent = `Année : ${document.anneeRealisation || "Non renseignée"}`;

            const viewLink = document.createElement("a");
            viewLink.href = `/api/documents/${encodeURIComponent(document._id)}/pdf`;
            viewLink.textContent = "Lire le PDF";
            viewLink.className = "card-link";

            const downloadLink = document.createElement("a");
            downloadLink.href = `/api/documents/${encodeURIComponent(document._id)}/download`;
            downloadLink.textContent = "Télécharger";
            downloadLink.className = "card-link";

            card.append(
                title,
                author,
                field,
                cycle,
                year,
                viewLink,
                downloadLink
            );

            documentsContainer.appendChild(card);
        });

    } catch (error) {
        documentsContainer.textContent = error.message;
    }
}

// Déconnexion
logoutButton.addEventListener("click", async () => {
    try {
        const response = await fetch("/auth/logout", {
            method: "POST"
        });

        if (response.ok) {
            window.location.href = "/";
        } else {
            alert("La déconnexion a échoué. Réessayez.");
        }
    } catch {
        alert("Impossible de contacter le serveur.");
    }
});

chargerDocuments();
