const loginForm = document.querySelector("#login-form");
const loginMessage = document.querySelector("#login-message");
const loginButton = document.querySelector("#login-button");

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    loginMessage.textContent = "";
    loginMessage.className = "form-message";
    loginButton.disabled = true;
    loginButton.textContent = "Connexion...";

    const email = document.querySelector("#email").value.trim();
    const password = document.querySelector("#password").value;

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

        // Conserver la catégorie choisie avant la connexion
        const params = new URLSearchParams(window.location.search);
        const type = params.get("type");

        const typesAutorises = ["Livre", "Mémoire", "Document"];

        if (typesAutorises.includes(type)) {
            window.location.href =
                `/catalogue?type=${encodeURIComponent(type)}`;
        } else {
            window.location.href = "/catalogue";
        }

    } catch (error) {
        loginMessage.textContent = error.message;
        loginMessage.classList.add("error");
        loginButton.disabled = false;
        loginButton.textContent = "Se connecter";
    }
});
