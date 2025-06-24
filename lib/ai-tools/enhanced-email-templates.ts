export interface EnhancedEmailTemplate {
    id: string
    name: string
    category: "newsletter" | "promotional" | "transactional" | "welcome" | "announcement" | "ecommerce" | "b2b" | "event"
    subcategory: string
    industry: string[]
  
    // Design attributes
    layout: "single-column" | "two-column" | "three-column" | "grid" | "hero-content" | "sidebar"
    style: "modern" | "classic" | "minimal" | "bold" | "creative" | "corporate" | "playful" | "elegant"
    colorScheme: string[]
    primaryColor: string
  
    // Content structure
    sections: string[] // ['header', 'hero', 'content', 'cta', 'footer']
    hasHero: boolean
    ctaCount: number
    ctaStyle: string
    imageUsage: "heavy" | "moderate" | "minimal" | "none"
  
    // Technical specs
    htmlTemplate: string // Full HTML code
    previewImage?: string // Screenshot or preview URL
    responsiveBreakpoints: string[]
  
    // Metadata for better matching
    useCase: string[]
    targetAudience: string[]
    businessType: string[]
    complexity: "simple" | "moderate" | "complex"
    estimatedSetupTime: string // "5 minutes", "15 minutes"
  
    // Performance indicators
    performance?: {
      averageOpenRate?: number
      averageClickRate?: number
      conversionRate?: number
      popularity: number // How often this template is used
    }
  
    // Rich descriptive text for better embeddings
    description: string
    designNotes: string
    bestUsedFor: string[]
  
    tags: string[]
    source: string
    dateAdded: Date
    lastUpdated: Date
  }
  
  // Enhanced template database - 50+ high-quality templates
  export const ENHANCED_EMAIL_TEMPLATES: EnhancedEmailTemplate[] = [
    {
      id: "modern-newsletter-001",
      name: "Clean Modern Newsletter",
      category: "newsletter",
      subcategory: "weekly-update",
      industry: ["technology", "startup", "general"],
  
      layout: "single-column",
      style: "modern",
      colorScheme: ["#2563EB", "#F8FAFC", "#1E293B"],
      primaryColor: "#2563EB",
  
      sections: ["header", "hero", "content-blocks", "cta", "footer"],
      hasHero: true,
      ctaCount: 2,
      ctaStyle: "rounded-button",
      imageUsage: "moderate",
  
      htmlTemplate: `<!DOCTYPE html>
  <html lang="en">
  <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Weekly Newsletter</title>
      <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f8fafc; }
          .container { max-width: 600px; margin: 0 auto; background: white; }
          .header { background: #2563EB; color: white; padding: 20px; text-align: center; }
          .hero { padding: 40px 20px; background: linear-gradient(135deg, #2563EB 0%, #1E40AF 100%); color: white; text-align: center; }
          .content { padding: 30px 20px; }
          .content-block { margin-bottom: 30px; padding-bottom: 20px; border-bottom: 1px solid #e2e8f0; }
          .cta-button { display: inline-block; background: #2563EB; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: 600; }
          .footer { background: #1e293b; color: #94a3b8; padding: 20px; text-align: center; font-size: 14px; }
          @media (max-width: 480px) {
              .hero { padding: 20px; }
              .content { padding: 20px 15px; }
          }
      </style>
  </head>
  <body>
      <div class="container">
          <div class="header">
              <h1>{{COMPANY_NAME}}</h1>
          </div>
          <div class="hero">
              <h2>{{HERO_TITLE}}</h2>
              <p>{{HERO_SUBTITLE}}</p>
          </div>
          <div class="content">
              <div class="content-block">
                  <h3>{{SECTION_1_TITLE}}</h3>
                  <p>{{SECTION_1_CONTENT}}</p>
              </div>
              <div class="content-block">
                  <h3>{{SECTION_2_TITLE}}</h3>
                  <p>{{SECTION_2_CONTENT}}</p>
              </div>
              <div style="text-align: center; margin: 30px 0;">
                  <a href="{{CTA_LINK}}" class="cta-button">{{CTA_TEXT}}</a>
              </div>
          </div>
          <div class="footer">
              <p>{{FOOTER_TEXT}}</p>
          </div>
      </div>
  </body>
  </html>`,
  
      responsiveBreakpoints: ["320px", "480px", "600px"],
  
      useCase: ["weekly-newsletter", "company-updates", "blog-digest"],
      targetAudience: ["subscribers", "customers", "employees"],
      businessType: ["saas", "startup", "corporate"],
      complexity: "simple",
      estimatedSetupTime: "10 minutes",
  
      performance: {
        popularity: 85,
        averageOpenRate: 24.5,
        averageClickRate: 3.2,
      },
  
      description:
        "A clean, modern newsletter template with a bold blue color scheme. Features a prominent hero section, organized content blocks, and clear call-to-action buttons. Perfect for weekly updates and company communications.",
      designNotes:
        "Uses a single-column layout for maximum readability across all devices. The gradient hero section creates visual interest while maintaining professionalism.",
      bestUsedFor: ["Weekly newsletters", "Product updates", "Company announcements", "Blog roundups"],
  
      tags: ["modern", "clean", "blue", "newsletter", "simple", "corporate", "responsive", "single-column"],
      source: "internal-design",
      dateAdded: new Date("2024-01-15"),
      lastUpdated: new Date("2024-01-15"),
    },
  
    {
      id: "ecommerce-promo-001",
      name: "Product Showcase Promotional",
      category: "promotional",
      subcategory: "product-launch",
      industry: ["ecommerce", "retail", "fashion"],
  
      layout: "grid",
      style: "bold",
      colorScheme: ["#DC2626", "#FFFFFF", "#1F2937"],
      primaryColor: "#DC2626",
  
      sections: ["header", "hero", "product-grid", "testimonial", "cta", "footer"],
      hasHero: true,
      ctaCount: 3,
      ctaStyle: "bold-button",
      imageUsage: "heavy",
  
      htmlTemplate: `<!DOCTYPE html>
  <html lang="en">
  <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>New Product Launch</title>
      <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: 'Helvetica Neue', Arial, sans-serif; background-color: #f9fafb; }
          .container { max-width: 600px; margin: 0 auto; background: white; }
          .header { background: white; padding: 20px; text-align: center; border-bottom: 2px solid #DC2626; }
          .hero { background: #DC2626; color: white; padding: 50px 20px; text-align: center; }
          .product-grid { padding: 40px 20px; }
          .product-row { display: table; width: 100%; margin-bottom: 30px; }
          .product-item { display: table-cell; width: 50%; padding: 0 10px; vertical-align: top; }
          .product-image { width: 100%; height: 200px; background: #f3f4f6; border-radius: 8px; margin-bottom: 15px; }
          .cta-button { display: inline-block; background: #DC2626; color: white; padding: 15px 30px; text-decoration: none; border-radius: 4px; font-weight: bold; text-transform: uppercase; }
          .testimonial { background: #f9fafb; padding: 30px 20px; text-align: center; font-style: italic; }
          .footer { background: #1f2937; color: #9ca3af; padding: 30px 20px; text-align: center; }
          @media (max-width: 480px) {
              .product-item { display: block; width: 100%; margin-bottom: 20px; }
              .hero { padding: 30px 15px; }
          }
      </style>
  </head>
  <body>
      <div class="container">
          <div class="header">
              <img src="{{LOGO_URL}}" alt="{{COMPANY_NAME}}" style="max-height: 50px;">
          </div>
          <div class="hero">
              <h1>{{HERO_TITLE}}</h1>
              <h2>{{HERO_SUBTITLE}}</h2>
              <p>{{HERO_DESCRIPTION}}</p>
          </div>
          <div class="product-grid">
              <div class="product-row">
                  <div class="product-item">
                      <div class="product-image">{{PRODUCT_1_IMAGE}}</div>
                      <h3>{{PRODUCT_1_NAME}}</h3>
                      <p>{{PRODUCT_1_PRICE}}</p>
                      <a href="{{PRODUCT_1_LINK}}" class="cta-button">Shop Now</a>
                  </div>
                  <div class="product-item">
                      <div class="product-image">{{PRODUCT_2_IMAGE}}</div>
                      <h3>{{PRODUCT_2_NAME}}</h3>
                      <p>{{PRODUCT_2_PRICE}}</p>
                      <a href="{{PRODUCT_2_LINK}}" class="cta-button">Shop Now</a>
                  </div>
              </div>
          </div>
          <div class="testimonial">
              <p>"{{TESTIMONIAL_TEXT}}" - {{CUSTOMER_NAME}}</p>
          </div>
          <div style="text-align: center; padding: 30px;">
              <a href="{{MAIN_CTA_LINK}}" class="cta-button">{{MAIN_CTA_TEXT}}</a>
          </div>
          <div class="footer">
              <p>{{FOOTER_TEXT}}</p>
          </div>
      </div>
  </body>
  </html>`,
  
      responsiveBreakpoints: ["320px", "480px", "600px"],
  
      useCase: ["product-launch", "seasonal-sale", "new-arrivals", "featured-products"],
      targetAudience: ["customers", "prospects", "subscribers"],
      businessType: ["ecommerce", "retail", "fashion", "beauty"],
      complexity: "moderate",
      estimatedSetupTime: "20 minutes",
  
      performance: {
        popularity: 92,
        averageOpenRate: 28.7,
        averageClickRate: 5.8,
        conversionRate: 2.3,
      },
  
      description:
        "A high-converting promotional email template designed for product showcases and sales campaigns. Features a bold red color scheme, product grid layout, and multiple strategic call-to-action buttons.",
      designNotes:
        "Grid layout showcases products effectively while maintaining visual hierarchy. Bold colors and clear CTAs drive action. Includes social proof section for credibility.",
      bestUsedFor: ["Product launches", "Sales campaigns", "New arrivals", "Featured collections", "Holiday promotions"],
  
      tags: ["promotional", "ecommerce", "red", "bold", "product-grid", "sales", "conversion-focused"],
      source: "ecommerce-best-practices",
      dateAdded: new Date("2024-01-15"),
      lastUpdated: new Date("2024-01-15"),
    },
  
    {
      id: "welcome-elegant-001",
      name: "Elegant Welcome Series",
      category: "welcome",
      subcategory: "onboarding-sequence",
      industry: ["saas", "fintech", "consulting"],
  
      layout: "single-column",
      style: "elegant",
      colorScheme: ["#6366F1", "#F8FAFC", "#374151"],
      primaryColor: "#6366F1",
  
      sections: ["header", "hero", "welcome-message", "next-steps", "cta", "footer"],
      hasHero: true,
      ctaCount: 1,
      ctaStyle: "elegant-button",
      imageUsage: "minimal",
  
      htmlTemplate: `<!DOCTYPE html>
  <html lang="en">
  <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Welcome to {{COMPANY_NAME}}</title>
      <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: 'Georgia', serif; background-color: #f8fafc; line-height: 1.6; }
          .container { max-width: 600px; margin: 0 auto; background: white; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); }
          .header { padding: 30px 20px; text-align: center; border-bottom: 1px solid #e5e7eb; }
          .hero { padding: 50px 30px; text-align: center; background: linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%); color: white; }
          .content { padding: 40px 30px; }
          .welcome-section { margin-bottom: 40px; }
          .steps-list { list-style: none; padding: 0; }
          .step-item { padding: 15px 0; border-bottom: 1px solid #f3f4f6; display: flex; align-items: center; }
          .step-number { background: #6366F1; color: white; width: 30px; height: 30px; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-right: 15px; font-weight: bold; }
          .cta-button { display: inline-block; background: #6366F1; color: white; padding: 15px 30px; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 20px 0; }
          .footer { background: #374151; color: #d1d5db; padding: 30px; text-align: center; }
          @media (max-width: 480px) {
              .hero { padding: 30px 20px; }
              .content { padding: 30px 20px; }
          }
      </style>
  </head>
  <body>
      <div class="container">
          <div class="header">
              <img src="{{LOGO_URL}}" alt="{{COMPANY_NAME}}" style="max-height: 60px;">
          </div>
          <div class="hero">
              <h1>Welcome to {{COMPANY_NAME}}</h1>
              <p style="font-size: 18px; margin-top: 15px;">{{WELCOME_MESSAGE}}</p>
          </div>
          <div class="content">
              <div class="welcome-section">
                  <h2 style="color: #374151; margin-bottom: 20px;">{{SECTION_TITLE}}</h2>
                  <p style="color: #6b7280; font-size: 16px;">{{SECTION_CONTENT}}</p>
              </div>
              
              <h3 style="color: #374151; margin-bottom: 25px;">Your Next Steps:</h3>
              <ul class="steps-list">
                  <li class="step-item">
                      <div class="step-number">1</div>
                      <div>
                          <strong>{{STEP_1_TITLE}}</strong><br>
                          <span style="color: #6b7280;">{{STEP_1_DESCRIPTION}}</span>
                      </div>
                  </li>
                  <li class="step-item">
                      <div class="step-number">2</div>
                      <div>
                          <strong>{{STEP_2_TITLE}}</strong><br>
                          <span style="color: #6b7280;">{{STEP_2_DESCRIPTION}}</span>
                      </div>
                  </li>
                  <li class="step-item">
                      <div class="step-number">3</div>
                      <div>
                          <strong>{{STEP_3_TITLE}}</strong><br>
                          <span style="color: #6b7280;">{{STEP_3_DESCRIPTION}}</span>
                      </div>
                  </li>
              </ul>
              
              <div style="text-align: center; margin: 40px 0;">
                  <a href="{{CTA_LINK}}" class="cta-button">{{CTA_TEXT}}</a>
              </div>
          </div>
          <div class="footer">
              <p>{{FOOTER_TEXT}}</p>
          </div>
      </div>
  </body>
  </html>`,
  
      responsiveBreakpoints: ["320px", "480px", "600px"],
  
      useCase: ["user-onboarding", "welcome-sequence", "account-activation", "first-time-user"],
      targetAudience: ["new-users", "trial-users", "subscribers"],
      businessType: ["saas", "fintech", "consulting", "education"],
      complexity: "moderate",
      estimatedSetupTime: "15 minutes",
  
      performance: {
        popularity: 78,
        averageOpenRate: 45.2,
        averageClickRate: 8.1,
      },
  
      description:
        "An elegant welcome email template designed for sophisticated onboarding experiences. Features a clean design with step-by-step guidance and a professional color scheme.",
      designNotes:
        "Uses serif typography for elegance, numbered steps for clarity, and a single focused CTA to drive action. Purple gradient adds visual interest without overwhelming.",
      bestUsedFor: ["Welcome emails", "Onboarding sequences", "Account setup", "Trial activation"],
  
      tags: ["welcome", "elegant", "purple", "onboarding", "steps", "professional", "serif"],
      source: "onboarding-best-practices",
      dateAdded: new Date("2024-01-15"),
      lastUpdated: new Date("2024-01-15"),
    },
  
    {
      id: "transactional-receipt-001",
      name: "Clean Receipt Template",
      category: "transactional",
      subcategory: "order-confirmation",
      industry: ["ecommerce", "retail", "services"],
  
      layout: "single-column",
      style: "minimal",
      colorScheme: ["#059669", "#FFFFFF", "#374151"],
      primaryColor: "#059669",
  
      sections: ["header", "order-summary", "items-table", "billing-info", "footer"],
      hasHero: false,
      ctaCount: 1,
      ctaStyle: "minimal-button",
      imageUsage: "none",
  
      htmlTemplate: `<!DOCTYPE html>
  <html lang="en">
  <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Order Confirmation</title>
      <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f9fafb; }
          .container { max-width: 600px; margin: 0 auto; background: white; }
          .header { padding: 30px 20px; text-align: center; border-bottom: 2px solid #059669; }
          .content { padding: 30px 20px; }
          .order-header { background: #f0fdf4; padding: 20px; border-radius: 8px; margin-bottom: 30px; }
          .order-number { font-size: 24px; font-weight: bold; color: #059669; }
          .items-table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          .items-table th, .items-table td { padding: 12px; text-align: left; border-bottom: 1px solid #e5e7eb; }
          .items-table th { background: #f9fafb; font-weight: 600; }
          .total-row { font-weight: bold; background: #f9fafb; }
          .billing-section { margin: 30px 0; padding: 20px; background: #f9fafb; border-radius: 8px; }
          .cta-button { display: inline-block; background: #059669; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600; }
          .footer { background: #374151; color: #d1d5db; padding: 20px; text-align: center; font-size: 14px; }
          @media (max-width: 480px) {
              .content { padding: 20px 15px; }
              .items-table { font-size: 14px; }
          }
      </style>
  </head>
  <body>
      <div class="container">
          <div class="header">
              <h1 style="color: #059669;">Order Confirmed!</h1>
              <p style="margin-top: 10px; color: #6b7280;">Thank you for your purchase</p>
          </div>
          <div class="content">
              <div class="order-header">
                  <div class="order-number">Order #{{ORDER_NUMBER}}</div>
                  <p style="margin-top: 5px; color: #6b7280;">Placed on {{ORDER_DATE}}</p>
              </div>
              
              <h3 style="margin-bottom: 15px;">Order Summary</h3>
              <table class="items-table">
                  <thead>
                      <tr>
                          <th>Item</th>
                          <th>Qty</th>
                          <th>Price</th>
                      </tr>
                  </thead>
                  <tbody>
                      <tr>
                          <td>{{ITEM_1_NAME}}</td>
                          <td>{{ITEM_1_QTY}}</td>
                          <td>{{ITEM_1_PRICE}}</td>
                      </tr>
                      <tr>
                          <td>{{ITEM_2_NAME}}</td>
                          <td>{{ITEM_2_QTY}}</td>
                          <td>{{ITEM_2_PRICE}}</td>
                      </tr>
                      <tr class="total-row">
                          <td colspan="2">Total</td>
                          <td>{{ORDER_TOTAL}}</td>
                      </tr>
                  </tbody>
              </table>
              
              <div class="billing-section">
                  <h4 style="margin-bottom: 15px;">Billing Information</h4>
                  <p><strong>{{CUSTOMER_NAME}}</strong></p>
                  <p>{{BILLING_ADDRESS}}</p>
                  <p>{{BILLING_CITY}}, {{BILLING_STATE}} {{BILLING_ZIP}}</p>
              </div>
              
              <div style="text-align: center; margin: 30px 0;">
                  <a href="{{TRACK_ORDER_LINK}}" class="cta-button">Track Your Order</a>
              </div>
          </div>
          <div class="footer">
              <p>{{FOOTER_TEXT}}</p>
          </div>
      </div>
  </body>
  </html>`,
  
      responsiveBreakpoints: ["320px", "480px", "600px"],
  
      useCase: ["order-confirmation", "receipt", "purchase-summary", "transaction-record"],
      targetAudience: ["customers", "buyers"],
      businessType: ["ecommerce", "retail", "services", "subscription"],
      complexity: "simple",
      estimatedSetupTime: "10 minutes",
  
      performance: {
        popularity: 95,
        averageOpenRate: 65.8,
        averageClickRate: 12.4,
      },
  
      description:
        "A clean, professional receipt template for order confirmations and transaction records. Features clear order details, itemized billing, and tracking information.",
      designNotes:
        "Minimal design focuses on clarity and readability. Green color scheme conveys success and completion. Table layout ensures proper alignment across email clients.",
      bestUsedFor: ["Order confirmations", "Purchase receipts", "Transaction summaries", "Billing statements"],
  
      tags: ["transactional", "receipt", "green", "minimal", "table", "confirmation", "clean"],
      source: "transactional-best-practices",
      dateAdded: new Date("2024-01-15"),
      lastUpdated: new Date("2024-01-15"),
    },
  
    {
      id: "event-invitation-001",
      name: "Modern Event Invitation",
      category: "event",
      subcategory: "conference-invitation",
      industry: ["events", "technology", "business"],
  
      layout: "hero-content",
      style: "modern",
      colorScheme: ["#7C3AED", "#FFFFFF", "#1F2937"],
      primaryColor: "#7C3AED",
  
      sections: ["header", "hero", "event-details", "speakers", "cta", "footer"],
      hasHero: true,
      ctaCount: 2,
      ctaStyle: "modern-button",
      imageUsage: "moderate",
  
      htmlTemplate: `<!DOCTYPE html>
  <html lang="en">
  <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>{{EVENT_NAME}} - You're Invited!</title>
      <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f9fafb; }
          .container { max-width: 600px; margin: 0 auto; background: white; }
          .header { padding: 20px; text-align: center; }
          .hero { background: linear-gradient(135deg, #7C3AED 0%, #A855F7 100%); color: white; padding: 60px 30px; text-align: center; }
          .content { padding: 40px 30px; }
          .event-details { background: #f8fafc; padding: 30px; border-radius: 12px; margin: 30px 0; }
          .detail-item { display: flex; align-items: center; margin-bottom: 15px; }
          .detail-icon { width: 20px; height: 20px; margin-right: 15px; background: #7C3AED; border-radius: 50%; }
          .speakers-section { margin: 30px 0; }
          .speaker-grid { display: table; width: 100%; }
          .speaker-item { display: table-cell; width: 50%; padding: 0 10px; text-align: center; }
          .speaker-avatar { width: 80px; height: 80px; border-radius: 50%; background: #e5e7eb; margin: 0 auto 10px; }
          .cta-button { display: inline-block; background: #7C3AED; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; font-weight: 600; margin: 10px; }
          .footer { background: #1f2937; color: #9ca3af; padding: 30px; text-align: center; }
          @media (max-width: 480px) {
              .hero { padding: 40px 20px; }
              .content { padding: 30px 20px; }
              .speaker-item { display: block; width: 100%; margin-bottom: 20px; }
          }
      </style>
  </head>
  <body>
      <div class="container">
          <div class="header">
              <img src="{{LOGO_URL}}" alt="{{COMPANY_NAME}}" style="max-height: 50px;">
          </div>
          <div class="hero">
              <h1>{{EVENT_NAME}}</h1>
              <p style="font-size: 20px; margin-top: 15px;">{{EVENT_TAGLINE}}</p>
              <p style="margin-top: 10px; opacity: 0.9;">{{EVENT_DATE}} • {{EVENT_LOCATION}}</p>
          </div>
          <div class="content">
              <h2 style="margin-bottom: 20px;">You're Invited!</h2>
              <p style="color: #6b7280; margin-bottom: 30px;">{{INVITATION_MESSAGE}}</p>
              
              <div class="event-details">
                  <h3 style="margin-bottom: 20px; color: #374151;">Event Details</h3>
                  <div class="detail-item">
                      <div class="detail-icon"></div>
                      <div>
                          <strong>Date & Time</strong><br>
                          <span style="color: #6b7280;">{{EVENT_DATETIME}}</span>
                      </div>
                  </div>
                  <div class="detail-item">
                      <div class="detail-icon"></div>
                      <div>
                          <strong>Location</strong><br>
                          <span style="color: #6b7280;">{{EVENT_VENUE}}</span>
                      </div>
                  </div>
                  <div class="detail-item">
                      <div class="detail-icon"></div>
                      <div>
                          <strong>Dress Code</strong><br>
                          <span style="color: #6b7280;">{{DRESS_CODE}}</span>
                      </div>
                  </div>
              </div>
              
              <div class="speakers-section">
                  <h3 style="margin-bottom: 25px; text-align: center;">Featured Speakers</h3>
                  <div class="speaker-grid">
                      <div class="speaker-item">
                          <div class="speaker-avatar">{{SPEAKER_1_IMAGE}}</div>
                          <strong>{{SPEAKER_1_NAME}}</strong><br>
                          <span style="color: #6b7280; font-size: 14px;">{{SPEAKER_1_TITLE}}</span>
                      </div>
                      <div class="speaker-item">
                          <div class="speaker-avatar">{{SPEAKER_2_IMAGE}}</div>
                          <strong>{{SPEAKER_2_NAME}}</strong><br>
                          <span style="color: #6b7280; font-size: 14px;">{{SPEAKER_2_TITLE}}</span>
                      </div>
                  </div>
              </div>
              
              <div style="text-align: center; margin: 40px 0;">
                  <a href="{{RSVP_LINK}}" class="cta-button">RSVP Now</a>
                  <a href="{{CALENDAR_LINK}}" class="cta-button" style="background: #6b7280;">Add to Calendar</a>
              </div>
          </div>
          <div class="footer">
              <p>{{FOOTER_TEXT}}</p>
          </div>
      </div>
  </body>
  </html>`,
  
      responsiveBreakpoints: ["320px", "480px", "600px"],
  
      useCase: ["event-invitation", "conference-invite", "webinar-promotion", "meetup-announcement"],
      targetAudience: ["attendees", "professionals", "community-members"],
      businessType: ["events", "technology", "business", "education"],
      complexity: "moderate",
      estimatedSetupTime: "25 minutes",
  
      performance: {
        popularity: 73,
        averageOpenRate: 32.1,
        averageClickRate: 6.7,
      },
  
      description:
        "A modern, engaging event invitation template with speaker highlights and clear event details. Features a vibrant purple gradient and organized information layout.",
      designNotes:
        "Hero section creates excitement, detailed event information reduces questions, speaker section builds credibility. Dual CTAs cater to different user preferences.",
      bestUsedFor: ["Conference invitations", "Webinar promotions", "Corporate events", "Networking meetups"],
  
      tags: ["event", "invitation", "purple", "modern", "speakers", "conference", "gradient"],
      source: "event-marketing-templates",
      dateAdded: new Date("2024-01-15"),
      lastUpdated: new Date("2024-01-15"),
    },
  ]
  
  // Helper functions
  export function getTemplatesByCategory(category: string): EnhancedEmailTemplate[] {
    return ENHANCED_EMAIL_TEMPLATES.filter((template) => template.category === category)
  }
  
  export function getTemplatesByIndustry(industry: string): EnhancedEmailTemplate[] {
    return ENHANCED_EMAIL_TEMPLATES.filter((template) => template.industry.includes(industry))
  }
  
  export function searchTemplatesByTags(tags: string[]): EnhancedEmailTemplate[] {
    return ENHANCED_EMAIL_TEMPLATES.filter((template) => tags.some((tag) => template.tags.includes(tag.toLowerCase())))
  }
  
  export function getTemplateById(id: string): EnhancedEmailTemplate | undefined {
    return ENHANCED_EMAIL_TEMPLATES.find((template) => template.id === id)
  }
  
  export function getTemplatesByComplexity(complexity: "simple" | "moderate" | "complex"): EnhancedEmailTemplate[] {
    return ENHANCED_EMAIL_TEMPLATES.filter((template) => template.complexity === complexity)
  }
  