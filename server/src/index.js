  const app = createApp();
  app.listen(config.port, (err) => {
    if (err) {
      console.error(`❌ Could not start on port ${config.port}: ${err.message}`);
      console.error('   Is the app already running in another terminal? Close it and try again.');
      process.exit(1);
    }
    console.log(`🚀 API running on http://localhost:${config.port}`);
  });