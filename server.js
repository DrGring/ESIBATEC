
const express = require("express");

const app = express();
const PORT = 3000;

app.get("/", (req, res) => {
  res.send("Bienvenue sur ESIBATEC !");
});

app.listen(PORT, () => {
  console.log(`ESIBATEC fonctionne sur http://localhost:${PORT}`);
});
