import express from 'express';
import rabbitRoutes from './rabbit';

const app = express();
const PORT = 3001;

app.use(express.json());
app.use(rabbitRoutes);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});