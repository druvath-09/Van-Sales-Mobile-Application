const express = require('express');
const cors = require('cors');
const db = require('./models');

const { sequelize } = db;

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Routes
app.use('/api', require('./routes/index'));

app.get('/', (req, res) => {
    res.send('Journey Plan API Running');
});



/*
========================================
SYNC & START SERVER
========================================
*/
sequelize.sync({ force: false }).then(async () => {
    console.log('Database synced');



    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });

}).catch(err => {
    console.error('Database connection error:', err);
});
