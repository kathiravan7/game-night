import "dotenv/config";

process.env.JWT_SECRET ??= "test-secret-do-not-use-in-production";
process.env.AI_API_KEY ??= ""; // forces the fallback word bank in tests
