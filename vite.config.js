import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:8080",
      "/uploads": "http://localhost:8080"
    }
  },
  build: {
    // Builds straight into the PHP app's document root, which now lives
    // under XAMPP's htdocs rather than alongside this project. Must NOT empty
    // this dir first - index.php, router.php, .htaccess and uploads/ (the
    // PHP app's own files) live here too, not just build output.
    outDir: "C:/xampp/htdocs/server-php/public",
    emptyOutDir: false
  }
});
