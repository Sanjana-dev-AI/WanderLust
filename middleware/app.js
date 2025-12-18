const express = require('express');
const app = express();

// Middleware and route handlers would go here
app.use((req, res) => {
  console.log(" hii, i am Middleware ");
  res.send("Middleware finished");
});

const PORT = 8080;

//route handlers
app.get('/', (req, res) => {
  res.send('Hello World!');
});

app.get('/about', (req, res) => {
  res.send('About Page');
});
 app.listen(PORT, () => {
   console.log(`Server is running on http://localhost:${PORT}`);
 });