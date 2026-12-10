// Vite gives every build's JS/CSS files a fresh content hash, and the PHP
// app's public/ folder can't use emptyOutDir (it also holds index.php,
// .htaccess, uploads/), so old hashed bundles never get removed on their own
// and pile up forever. Wipe just the assets/ subfolder - the one place that's
// exclusively Vite's own build output - before every build.
import { rmSync } from "node:fs";

const ASSETS_DIR = "C:/xampp/htdocs/server-php/public/assets";

rmSync(ASSETS_DIR, { recursive: true, force: true });
