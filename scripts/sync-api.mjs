import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { categories, toolsData } from '../src/data/toolsData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const apiDir = path.resolve(__dirname, '..', 'public', 'api');

fs.mkdirSync(apiDir, { recursive: true });

const nowIso = new Date().toISOString();

// Compute accurate counts directly from toolsData
const categoryCounts = new Map();
for (const tool of toolsData) {
  categoryCounts.set(tool.category, (categoryCounts.get(tool.category) || 0) + 1);
}

const syncedCategories = categories.map((cat) => ({
  ...cat,
  count: cat.id === 'all' ? toolsData.length : categoryCounts.get(cat.id) || 0,
}));

const freeToolsCount = toolsData.filter(
  (t) => t.pricingType === 'Free' || t.pricingType === 'Open Source',
).length;
const freemiumCount = toolsData.filter((t) => t.pricingType === 'Freemium').length;
const paidCount = toolsData.filter((t) => t.pricingType === 'Paid').length;

fs.writeFileSync(
  path.join(apiDir, 'tools.json'),
  `${JSON.stringify(
    {
      success: true,
      total: toolsData.length,
      updated_at: nowIso,
      tools: toolsData,
    },
    null,
    2,
  )}\n`,
  'utf8',
);

fs.writeFileSync(
  path.join(apiDir, 'categories.json'),
  `${JSON.stringify(
    {
      success: true,
      total: syncedCategories.length,
      updated_at: nowIso,
      categories: syncedCategories,
    },
    null,
    2,
  )}\n`,
  'utf8',
);

fs.writeFileSync(
  path.join(apiDir, 'stats.json'),
  `${JSON.stringify(
    {
      success: true,
      total_tools: toolsData.length,
      free_tools_count: freeToolsCount,
      freemium_count: freemiumCount,
      paid_count: paidCount,
      categories_count: syncedCategories.filter((c) => c.id !== 'all').length,
      generated_at: nowIso,
    },
    null,
    2,
  )}\n`,
  'utf8',
);

console.log(
  `Synced public/api JSON files: ${toolsData.length} tools (${freeToolsCount} free/open, ${freemiumCount} freemium, ${paidCount} paid) across ${syncedCategories.length - 1} categories.`,
);
