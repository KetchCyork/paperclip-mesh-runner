/** serve — start this machine's mesh runner. */
import "dotenv/config";
import { loadConfig } from "../config.js";
import { startServer } from "../server.js";

startServer(loadConfig());
