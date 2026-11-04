const searchForm = document.querySelector("#search-form");
const searchInput = document.querySelector("#search-input");
const notification = document.querySelector("#login-notification");
const countdown = document.querySelector("#notification-countdown");
// =========================================
// RECHERCHE DEPUIS LA PAGE D'ACCUEIL
// =========================================

if (searchForm && searchInput) {
    searchForm.addEventListener("submit", (event) => {
        event.preventDefault();

        const query = searchInput.value.trim();

        if (!query) {
            searchInput.focus();
            return;
        }

        const destination =
            `/catalogue?q=${encodeURIComponent(query)}`;

        // Afficher la notification pendant 4 secondes
        if (notification && countdown) {
            notification.hidden = false;

            let secondes = 4;
            countdown.textContent = secondes;

            const interval = setInterval(() => {
                secondes--;
                countdown.textContent = secondes;

                if (secondes <= 0) {
                    clearInterval(interval);
                    window.location.href = destination;
                }
            }, 1000);
        } else {
            window.location.href = destination;
        }
    });
}
/*if (searchForm && searchInput) {
    searchForm.addEventListener("submit", (event) => {
        event.preventDefault();

        const query = searchInput.value.trim();

        if (!query) {
            searchInput.focus();
            return;
        }

        // Le serveur vérifiera la session et orientera
        // l'utilisateur vers la connexion ou son espace.
        window.location.href = `/catalogue?q=${encodeURIComponent(query)}`;
    });
}*/

// =========================================
// MENU HAMBURGER ESIBATEC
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

    navMenu.querySelectorAll("a").forEach((lien) => {
        lien.addEventListener("click", fermerMenu);
    });

    document.addEventListener("click", (event) => {
        if (
            !navMenu.contains(event.target) &&
            !menuToggle.contains(event.target)
        ) {
            fermerMenu();
        }
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            fermerMenu();
        }
    });
}
// Masquer la notification lorsque l'utilisateur revient sur la page
window.addEventListener("pageshow", () => {
    const notification = document.querySelector("#login-notification");

    if (notification) {
        notification.hidden = true;
    }
});