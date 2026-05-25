require('dotenv').config();
const express = require('express');
const cors = require('cors');
const taskRoutes = require('./routes/tasks');
const settingsRoutes = require('./routes/settings');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use('/api', taskRoutes);
app.use('/api', settingsRoutes);

app.listen(PORT, () => {
  console.log(`EnterpriseFlow backend running on port ${PORT}`);
});
