import * as pdfjsLib from "/js/pdfjs/pdf.mjs";

pdfjsLib.GlobalWorkerOptions.workerSrc =
    "/js/pdfjs/pdf.worker.min.mjs";

const modal = document.querySelector("#pdf-viewer-modal");

if (modal) {
    const title = document.querySelector("#pdf-viewer-title");
    const pagesContainer = document.querySelector("#pdf-pages");
    const closeButton = document.querySelector("#close-pdf-viewer");
    const zoomIn = document.querySelector("#pdf-zoom-in");
    const zoomOut = document.querySelector("#pdf-zoom-out");
    const zoomLevel = document.querySelector("#pdf-zoom-level");

    let pdfDocument = null;
    let zoom = 1;
    let loadingTask = null;
    let renderVersion = 0;

    async function afficherPages() {
        if (!pdfDocument) return;

        const version = ++renderVersion;
        pagesContainer.replaceChildren();

        for (let numero = 1; numero <= pdfDocument.numPages; numero++) {
            if (version !== renderVersion) return;

            const page = await pdfDocument.getPage(numero);
            const viewport = page.getViewport({ scale: zoom });
            const canvas = document.createElement("canvas");
            const context = canvas.getContext("2d");

            canvas.width = Math.ceil(viewport.width);
            canvas.height = Math.ceil(viewport.height);
            canvas.className = "pdf-page";

            pagesContainer.appendChild(canvas);

            await page.render({
                canvasContext: context,
                viewport
            }).promise;
        }
    }

    async function ouvrirLecteurPDF(ressource) {
        const id = encodeURIComponent(ressource._id);

        title.textContent = ressource.titre || "Lecture du document";
        modal.hidden = false;
        document.body.classList.add("pdf-viewer-open");

        pagesContainer.replaceChildren();
        pagesContainer.textContent = "Chargement du document…";

        zoom = 1;
        zoomLevel.textContent = "100 %";

        try {
            if (loadingTask) {
                await loadingTask.destroy();
                loadingTask = null;
            }

            pdfDocument = null;

            loadingTask = pdfjsLib.getDocument({
                url: `/api/documents/${id}/pdf`,
                withCredentials: true
            });

            pdfDocument = await loadingTask.promise;

            await afficherPages();
        } catch (error) {
            console.error("Erreur PDF.js :", error);
            pagesContainer.textContent =
                "Impossible d'afficher ce document. Vérifiez votre connexion ou vos autorisations.";
        }
    }

    function fermerLecteurPDF() {
        renderVersion++;
        modal.hidden = true;
        document.body.classList.remove("pdf-viewer-open");

        if (loadingTask) {
            loadingTask.destroy();
            loadingTask = null;
        }

        pdfDocument = null;
        pagesContainer.replaceChildren();
    }

    closeButton.addEventListener("click", fermerLecteurPDF);

    modal.addEventListener("click", event => {
        if (event.target === modal) fermerLecteurPDF();
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape" && !modal.hidden) {
            fermerLecteurPDF();
        }
    });

    zoomIn.addEventListener("click", async () => {
        if (!pdfDocument) return;
        zoom = Math.min(zoom + 0.1, 2);
        zoomLevel.textContent = `${Math.round(zoom * 100)} %`;
        await afficherPages();
    });

    zoomOut.addEventListener("click", async () => {
        if (!pdfDocument) return;
        zoom = Math.max(zoom - 0.1, 0.5);
        zoomLevel.textContent = `${Math.round(zoom * 100)} %`;
        await afficherPages();
    });

    window.ouvrirLecteurPDF = ouvrirLecteurPDF;
}
