import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

// Dynamically import locales
async function loadLocales() {
  const enModule = await import('../src/locales/en.js');
  const bnModule = await import('../src/locales/bn.js');
  return {
    en: enModule.en,
    bn: bnModule.bn,
  };
}

// Flatten nested object keys into dot notation
function getFlattenedKeys(obj, prefix = '') {
  let keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      keys = keys.concat(getFlattenedKeys(v, fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys;
}

// Recursively find all JSX/JS files in src/
function findSourceFiles(dir, fileList = []) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      findSourceFiles(fullPath, fileList);
    } else if (file.endsWith('.jsx') || (file.endsWith('.js') && !file.includes('locales') && !file.includes('scripts'))) {
      fileList.push(fullPath);
    }
  }
  return fileList;
}

// Extract t("...") calls from source code
function extractTranslationCalls(filePath) {
  const content = fs.readFileSync(filePath, 'utf-8');
  // Match t("..."), t('...'), t(`...`)
  const regex = /\bt\(\s*["'`]([^"'`]+)["'`]/g;
  const calls = [];
  let match;
  while ((match = regex.exec(content)) !== null) {
    calls.push({
      key: match[1],
      file: path.relative(rootDir, filePath),
    });
  }
  return calls;
}

function resolveKey(obj, keyPath) {
  const parts = keyPath.split('.');
  let curr = obj;
  for (const part of parts) {
    if (curr && typeof curr === 'object' && part in curr) {
      curr = curr[part];
    } else {
      return undefined;
    }
  }
  return curr;
}

async function runAudit() {
  const { en, bn } = await loadLocales();

  const enKeys = new Set(getFlattenedKeys(en));
  const bnKeys = new Set(getFlattenedKeys(bn));

  console.log('====================================================');
  console.log('         AMARFOSHOL TRANSLATION AUDIT               ');
  console.log('====================================================');
  console.log(`Total English keys in en.js: ${enKeys.size}`);
  console.log(`Total Bangla keys in bn.js:  ${bnKeys.size}\n`);

  // 1. Parity between en.js and bn.js
  const missingInBn = [...enKeys].filter((k) => !bnKeys.has(k));
  const missingInEn = [...bnKeys].filter((k) => !enKeys.has(k));

  console.log('--- 1. Dictionary Parity Check ---');
  if (missingInBn.length > 0) {
    console.log(`⚠️  Keys in en.js but missing in bn.js (${missingInBn.length}):`);
    missingInBn.forEach((k) => console.log(`   - ${k}`));
  } else {
    console.log('✓ All English keys exist in Bangla dictionary.');
  }

  if (missingInEn.length > 0) {
    console.log(`\n⚠️  Keys in bn.js but missing in en.js (${missingInEn.length}):`);
    missingInEn.forEach((k) => console.log(`   - ${k}`));
  } else {
    console.log('✓ All Bangla keys exist in English dictionary.');
  }

  // 2. Scan component source code for t() usage
  const srcFiles = findSourceFiles(path.join(rootDir, 'src'));
  const allCalls = [];
  for (const file of srcFiles) {
    const calls = extractTranslationCalls(file);
    allCalls.push(...calls);
  }

  console.log(`\n--- 2. Source Code Usage Audit (${srcFiles.length} files scanned) ---`);
  console.log(`Total t() invocations found: ${allCalls.length}`);

  const missingFromEnUsage = [];
  const missingFromBnUsage = [];
  const usedKeys = new Set();

  for (const call of allCalls) {
    const { key, file } = call;
    usedKeys.add(key);

    // Skip dynamic expressions like t(`categories.${cat.name}`) or t(`farmerDashboard.statuses.${status}`)
    if (key.includes('${') || key.includes('+')) continue;

    const enVal = resolveKey(en, key);
    const bnVal = resolveKey(bn, key);

    if (enVal === undefined) {
      missingFromEnUsage.push({ key, file });
    }
    if (bnVal === undefined) {
      missingFromBnUsage.push({ key, file });
    }
  }

  if (missingFromEnUsage.length > 0) {
    console.log(`\n❌ Keys used in UI components but MISSING from en.js (${missingFromEnUsage.length}):`);
    missingFromEnUsage.forEach((item) => console.log(`   - "${item.key}" in ${item.file}`));
  } else {
    console.log('✓ All static t() calls exist in en.js.');
  }

  if (missingFromBnUsage.length > 0) {
    console.log(`\n❌ Keys used in UI components but MISSING from bn.js (${missingFromBnUsage.length}):`);
    missingFromBnUsage.forEach((item) => console.log(`   - "${item.key}" in ${item.file}`));
  } else {
    console.log('✓ All static t() calls exist in bn.js.');
  }

  // 3. Dynamic key namespaces check
  console.log('\n--- 3. Dynamic Key Namespaces Check ---');
  // Check categories
  const categoriesInEn = Object.keys(en.categories || {});
  const categoriesInBn = Object.keys(bn.categories || {});
  console.log(`Categories in en: ${categoriesInEn.join(', ')}`);
  console.log(`Categories in bn: ${categoriesInBn.join(', ')}`);

  // Check farmerDashboard.statuses
  const farmerStatusesEn = Object.keys(en.farmerDashboard?.statuses || {});
  const farmerStatusesBn = Object.keys(bn.farmerDashboard?.statuses || {});
  console.log(`Statuses in en: ${farmerStatusesEn.join(', ')}`);
  console.log(`Statuses in bn: ${farmerStatusesBn.join(', ')}`);

  console.log('\n====================================================\n');
}

runAudit().catch(console.error);
