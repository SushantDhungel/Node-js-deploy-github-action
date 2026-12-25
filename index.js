import express from "express";

const app = express();
const PORT = process.env.PORT ?? 8080;

app.get("/", (req, res) => {
  return res.send("Hello From the server side");
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});