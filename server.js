const express = require("express");
const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.static("public"));

const participants = [
  "Matteo","Giulia","Fabio","Alessia","Martina",
  "Stefano","Riccardo","Chiara","Gloria","Marco"
];

const categories = [
  "Originalità",
  "Affinità",
  "Bellezza",
  "Divertente"
];

// votes[nome][categoria] = punti totali
const votes = {};
participants.forEach(p => {
  votes[p] = {};
  categories.forEach(c => votes[p][c] = 0);
});

app.post("/vote", (req, res) => {
  const { voter, target, scores } = req.body;

  if (voter === target) {
    return res.status(400).send("Autovoto non consentito");
  }

  categories.forEach(cat => {
    votes[target][cat] += Number(scores[cat] || 0);
  });

  res.sendStatus(200);
});

app.get("/data", (req, res) => {
  const data = participants.map(p => {
    const perCategory = votes[p];
    const total = categories.reduce(
      (sum, c) => sum + perCategory[c], 0
    );
    return {
      name: p,
      total,
      categories: perCategory
    };
  });

  res.json(data);
});

app.get("/", (req, res) => {
  res.redirect("/vote.html");
});

app.listen(PORT, () =>
  console.log(`🎄 Server attivo su http://localhost:${PORT}`)
);
