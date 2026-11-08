const app = require('./app');

const port = Number(process.env.PORT || 3000);

if (require.main === module) {
  app.listen(port, () => {
    console.log(`HelpDesk API rodando na porta ${port}`);
  });
}

module.exports = app;
