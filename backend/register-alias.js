const moduleAlias = require('module-alias');
const path = require('path');

// Add alias for '@' -> 'dist' (compiled output)
moduleAlias.addAlias('@', path.join(__dirname, 'dist'));
