/**
 * Convert a Supabase ai_tool_submissions row or form payload into the
 * normalized directory tool object consumed by ToolCard and modals.
 */
export function mapSubmissionToTool(item, categories = [], options = {}) {
  if (!item || !item.name) return null;

  const {
    badge = 'Community Approved',
    source = 'community',
  } = options;

  const category = item.category || 'productivity';
  const categoryName =
    categories.find((c) => c.id === category)?.name || 'AI App';
  const pricingType = item.pricing_type || item.pricingType || 'Freemium';
  const startingPrice = item.starting_price || item.startingPrice || 'Free';
  const freeTierDetails =
    item.free_tier_details || item.freeTierDetails || 'Available';
  const websiteUrl = item.website_url || item.websiteUrl || 'https://';
  const tagline =
    item.tagline || 'AI tool curated via ToolMatrix community directory.';

  const slug = item.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const id = slug || String(item.id || `tool-${Date.now()}`);

  return {
    id,
    submissionId: item.id || null,
    source,
    name: item.name,
    tagline,
    category,
    categoryName,
    pricingType,
    startingPrice,
    freeTierDetails,
    rating: 5.0,
    reviewsCount: 1,
    badges: [badge],
    websiteUrl,
    createdAt: item.created_at || null,
    specs: {
      resolution: 'Configurable',
      generationSpeed: 'Fast',
      commercialUse:
        pricingType === 'Open Source' || pricingType === 'Free'
          ? 'Yes (Check license)'
          : 'Subject to terms',
      apiAvailable: 'Check website',
      keyFeature: tagline,
      pros: [
        badge === 'Pending Review'
          ? 'Submitted for review'
          : 'Verified via ToolMatrix review',
        'Active AI platform',
      ],
      cons: ['Community listed entry'],
    },
  };
}

/**
 * Merge dynamic community-approved tools with base catalog tools,
 * putting newer/approved tools first without duplicate IDs.
 */
export function mergeCatalogTools(baseTools = [], dynamicTools = []) {
  const seen = new Set();
  const merged = [];

  for (const tool of dynamicTools) {
    if (tool && tool.id && !seen.has(tool.id)) {
      seen.add(tool.id);
      merged.push(tool);
    }
  }

  for (const tool of baseTools) {
    if (tool && tool.id && !seen.has(tool.id)) {
      seen.add(tool.id);
      merged.push(tool);
    }
  }

  return merged;
}
