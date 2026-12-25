// EAVES_BASE serves the app from a sub-folder, for example /eaves on XAMPP.
const base = require('./app.json').expo
module.exports = { ...base, experiments: { ...base.experiments, baseUrl: process.env.EAVES_BASE || '' } }
