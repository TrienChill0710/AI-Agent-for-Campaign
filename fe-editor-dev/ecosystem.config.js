module.exports = {
  apps: [
    {
      name: 'fe-editor-dev',
      script: 'npm',
      args: 'run start',
      watch: false,
      autorestart: true,
      env: {
        NODE_ENV: 'development',
        PORT: 3000,
      },
      env_production: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
    },
  ],
};
