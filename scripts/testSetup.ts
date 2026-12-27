// The server exits if it can't transpile safely, unless it's used for development.
// Tests should neither depend on Docker nor on a local .env file.
process.env["ENV"] = "development"
