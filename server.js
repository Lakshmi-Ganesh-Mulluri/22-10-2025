const express = require('express');
const fs = require('fs').promises;
const path = require('path');
const app = express();
app.use(express.json());
const BOOKS_FILE = path.join(__dirname, 'books.json');
async function readBooks() {
  try {
    const data = await fs.readFile(BOOKS_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    if (err.code === 'ENOENT') {
      return [];
    }
    throw err;
  }
}
async function writeBooks(books) {
  await fs.writeFile(BOOKS_FILE, JSON.stringify(books, null, 2));
}
app.get('/books', async (req, res) => {
  try {
    const books = await readBooks();
    res.json(books);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read books' });
  }
});
app.get('/books/available', async (req, res) => {
  try {
    const books = await readBooks();
    const availableBooks = books.filter(book => book.available === true);
    res.json(availableBooks);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read books' });
  }
});
app.post('/books', async (req, res) => {
  const { title, author, available } = req.body;
  if (typeof title !== 'string' || typeof author !== 'string' || typeof available !== 'boolean') {
    return res.status(400).json({ error: 'Invalid book data' });
  }
  try {
    const books = await readBooks();
    const newId = books.length > 0 ? Math.max(...books.map(b => b.id)) + 1 : 1;
    const newBook = { id: newId, title, author, available };
    books.push(newBook);
    await writeBooks(books);
    res.status(201).json(newBook);
  } catch (err) {
    res.status(500).json({ error: 'Failed to save book' });
  }
});
app.put('/books/:id', async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: 'Invalid book ID' });
  const { title, author, available } = req.body;
  try {
    const books = await readBooks();
    const bookIndex = books.findIndex(b => b.id === id);
    if (bookIndex === -1) {
      return res.status(404).json({ error: 'Book not found' });
    }
    if (title !== undefined) {
      if (typeof title !== 'string') return res.status(400).json({ error: 'Invalid title' });
      books[bookIndex].title = title;
    }
    if (author !== undefined) {
      if (typeof author !== 'string') return res.status(400).json({ error: 'Invalid author' });
      books[bookIndex].author = author;
    }
    if (available !== undefined) {
      if (typeof available !== 'boolean') return res.status(400).json({ error: 'Invalid available flag' });
      books[bookIndex].available = available;
    }
    await writeBooks(books);
    res.json(books[bookIndex]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update book' });
  }
});
app.delete('/books/:id', async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) return res.status(400).json({ error: 'Invalid book ID' });
  try {
    const books = await readBooks();
    const bookIndex = books.findIndex(b => b.id === id);
    if (bookIndex === -1) {
      return res.status(404).json({ error: 'Book not found' });
    }
    const deletedBook = books.splice(bookIndex, 1)[0];
    await writeBooks(books);
    res.json(deletedBook);
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete book' });
  }
});
const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});