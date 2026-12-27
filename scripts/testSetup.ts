import { mkdtempSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

// The server exits if it can't transpile safely, unless it's used for development.
// Tests should neither depend on Docker or Postgres, nor on a local .env file or its data.
process.env["ENV"] = "development"
process.env["DB_EMBEDDED"] = "true"
process.env["DATA_DIR"] = mkdtempSync(join(tmpdir(), "kutelabs-test-"))
