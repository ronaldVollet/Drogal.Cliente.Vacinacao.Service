module.exports = {
  apps: [
    {
      name: "app",
      script: "dist/program.js",
      exec_mode: "fork",
      instances: 1,
      env: {
        NODE_ENV: "production",
        PORT: 80
      },
    },
  ],
};
