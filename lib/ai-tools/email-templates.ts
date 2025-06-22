import type { EmailTemplate } from "./email-types"

// Enhanced email template knowledge base
export const EMAIL_TEMPLATES: EmailTemplate[] = [
  {
    id: "corporate-modern",
    name: "Corporate Modern",
    category: "Business",
    description: "Clean, professional design with minimal styling and clear hierarchy",
    useCase: "Business communications, announcements, reports, formal correspondence",
    style: "Minimalist, Corporate, Professional",
    colorScheme: "Blue, White, Gray, Navy",
    layout: "Single column, structured, header-body-footer",
    complexity: "simple",
    responsive: true,
    tags: ["business", "professional", "clean", "minimal", "corporate"],
  },
  {
    id: "newsletter-vibrant",
    name: "Newsletter Vibrant",
    category: "Marketing",
    description: "Eye-catching design with vibrant colors for newsletters and promotions",
    useCase: "Marketing campaigns, newsletters, promotions, brand communications",
    style: "Modern, Colorful, Engaging, Bold",
    colorScheme: "Gradient, Brand colors, Vibrant",
    layout: "Multi-section, card-based, hero-content-footer",
    complexity: "moderate",
    responsive: true,
    tags: ["marketing", "newsletter", "colorful", "engaging", "promotional"],
  },
  {
    id: "transactional-clean",
    name: "Transactional Clean",
    category: "Transactional",
    description: "Simple, clear design focused on information delivery and readability",
    useCase: "Order confirmations, receipts, notifications, status updates",
    style: "Clean, Functional, Minimal, Clear",
    colorScheme: "Neutral, Accent colors, Monochrome",
    layout: "Structured, informational, data-focused",
    complexity: "simple",
    responsive: true,
    tags: ["transactional", "clean", "functional", "receipt", "confirmation"],
  },
  {
    id: "welcome-elegant",
    name: "Welcome Elegant",
    category: "Onboarding",
    description: "Welcoming design with elegant styling for new user experiences",
    useCase: "Welcome emails, onboarding sequences, user activation",
    style: "Elegant, Friendly, Welcoming, Sophisticated",
    colorScheme: "Warm colors, Professional, Soft pastels",
    layout: "Hero section, progressive disclosure, CTA-focused",
    complexity: "moderate",
    responsive: true,
    tags: ["welcome", "onboarding", "elegant", "friendly", "activation"],
  },
  {
    id: "event-dynamic",
    name: "Event Dynamic",
    category: "Events",
    description: "Dynamic design with visual elements for event communications",
    useCase: "Event invitations, announcements, updates, RSVPs",
    style: "Dynamic, Engaging, Visual, Interactive",
    colorScheme: "Bold, Themed, Event-specific",
    layout: "Visual-first, action-oriented, date-prominent",
    complexity: "complex",
    responsive: true,
    tags: ["event", "invitation", "dynamic", "visual", "interactive"],
  },
  {
    id: "ecommerce-product",
    name: "E-commerce Product",
    category: "E-commerce",
    description: "Product-focused design with clear CTAs and shopping elements",
    useCase: "Product announcements, sales, recommendations, abandoned cart",
    style: "Commercial, Product-focused, Conversion-oriented",
    colorScheme: "Brand-aligned, High contrast CTAs",
    layout: "Product grid, pricing-focused, multi-CTA",
    complexity: "complex",
    responsive: true,
    tags: ["ecommerce", "product", "sales", "shopping", "conversion"],
  },
]

export function getTemplateById(id: string): EmailTemplate | undefined {
  return EMAIL_TEMPLATES.find((template) => template.id === id)
}

export function getTemplatesByCategory(category: string): EmailTemplate[] {
  return EMAIL_TEMPLATES.filter((template) => template.category === category)
}

export function getTemplatesByComplexity(complexity: "simple" | "moderate" | "complex"): EmailTemplate[] {
  return EMAIL_TEMPLATES.filter((template) => template.complexity === complexity)
}

export function searchTemplatesByTags(tags: string[]): EmailTemplate[] {
  return EMAIL_TEMPLATES.filter((template) => tags.some((tag) => template.tags.includes(tag.toLowerCase())))
}
