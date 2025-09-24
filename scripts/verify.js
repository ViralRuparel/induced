#!/usr/bin/env node

// Verification script for Induced RAG Chat
const fs = require("fs");
const path = require("path");

console.log("🔍 Verifying Induced RAG Chat setup...\n");

const checks = [
  {
    name: "Environment file",
    check: () => fs.existsSync(".env"),
    fix: "Copy env.example to .env and configure your credentials",
  },
  {
    name: "Storage directory",
    check: () => fs.existsSync("storage/uploads"),
    fix: "Run: mkdir -p storage/uploads",
  },
  {
    name: "Prisma client",
    check: () => fs.existsSync("src/generated/prisma"),
    fix: "Run: npx prisma generate",
  },
  {
    name: "Node modules",
    check: () => fs.existsSync("node_modules"),
    fix: "Run: npm install",
  },
  {
    name: "Package.json scripts",
    check: () => {
      const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
      return pkg.scripts && pkg.scripts.dev;
    },
    fix: "Ensure package.json has valid scripts",
  },
];

let allPassed = true;

checks.forEach(({ name, check, fix }) => {
  const passed = check();
  const status = passed ? "✅" : "❌";
  console.log(`${status} ${name}`);

  if (!passed) {
    console.log(`   → ${fix}\n`);
    allPassed = false;
  }
});

console.log("\n" + "=".repeat(50));

if (allPassed) {
  console.log("🎉 All checks passed! Your setup looks good.");
  console.log("\nNext steps:");
  console.log("1. Configure .env with DATABASE_URL and OPENAI_API_KEY");
  console.log("2. Run: npx prisma migrate dev --name init");
  console.log("3. Run: npm run dev");
  console.log("4. Visit: http://localhost:3000");
} else {
  console.log("⚠️  Some checks failed. Please fix the issues above.");
  console.log("\nFor help, see README.md or run: ./scripts/setup.sh");
}

console.log("\n📚 Documentation: README.md");
console.log("🔗 Repository: https://github.com/your-repo/induced-rag-chat");
