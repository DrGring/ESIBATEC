
const searchForm = document.querySelector("#search-form");
const searchInput = document.querySelector("#search-input");
const resourceCards = document.querySelectorAll(".resource-card");

searchForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const query = searchInput.value.trim().toLowerCase();
    let resultsCount = 0;

    resourceCards.forEach((card) => {
        const content = card.textContent.toLowerCase();
        const matches = content.includes(query);

        card.style.display = matches ? "" : "none";

        if (matches) {
            resultsCount++;
        }
    });

    const catalogue = document.querySelector("#catalogue");

    if (query !== "") {
        catalogue.scrollIntoView({ behavior: "smooth" });

        if (resultsCount === 0) {
            alert("Aucune catégorie trouvée pour : " + searchInput.value);
        }
    } else {
        resourceCards.forEach((card) => {
            card.style.display = "";
        });
    }
});
