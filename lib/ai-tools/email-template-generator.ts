// Enhanced email template generator with better responsive design
export function generateResponsiveEmailTemplate(content: string, templateType: string, style: string): string {
    const baseTemplate = `<!DOCTYPE html>
  <html lang="en">
  <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <meta http-equiv="X-UA-Compatible" content="IE=edge">
      <title>Email Template</title>
      <style>
          /* Reset and base styles */
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { 
              margin: 0; 
              padding: 0; 
              width: 100% !important; 
              min-width: 100%; 
              background-color: #f4f4f4; 
              font-family: Arial, Helvetica, sans-serif;
              line-height: 1.6;
              color: #333333;
          }
          table { 
              border-collapse: collapse; 
              mso-table-lspace: 0pt; 
              mso-table-rspace: 0pt; 
              width: 100%;
          }
          img { 
              border: 0; 
              height: auto; 
              line-height: 100%; 
              outline: none; 
              text-decoration: none; 
              max-width: 100%; 
              display: block;
          }
          
          /* Container styles */
          .email-container { 
              max-width: 600px; 
              margin: 0 auto; 
              background-color: #ffffff;
              box-shadow: 0 2px 10px rgba(0,0,0,0.1);
          }
          .content-wrapper { 
              padding: 30px 20px; 
          }
          .header { 
              background-color: #2563eb; 
              color: white; 
              padding: 20px; 
              text-align: center; 
          }
          .footer { 
              background-color: #f8f9fa; 
              padding: 20px; 
              text-align: center; 
              font-size: 14px; 
              color: #666666; 
          }
          
          /* Typography */
          h1 { 
              font-size: 28px; 
              line-height: 1.2; 
              margin-bottom: 20px; 
              font-weight: bold;
          }
          h2 { 
              font-size: 24px; 
              line-height: 1.3; 
              margin-bottom: 16px; 
              font-weight: bold;
          }
          h3 { 
              font-size: 20px; 
              line-height: 1.4; 
              margin-bottom: 12px; 
              font-weight: bold;
          }
          p { 
              font-size: 16px; 
              line-height: 1.6; 
              margin-bottom: 16px; 
          }
          
          /* Button styles */
          .btn {
              display: inline-block;
              padding: 12px 24px;
              background-color: #2563eb;
              color: white !important;
              text-decoration: none;
              border-radius: 6px;
              font-weight: bold;
              text-align: center;
              min-height: 44px;
              line-height: 20px;
          }
          .btn:hover {
              background-color: #1d4ed8;
          }
          
          /* Responsive styles */
          @media only screen and (max-width: 600px) {
              .email-container { 
                  width: 100% !important; 
                  max-width: 100% !important; 
                  margin: 0 !important;
              }
              .content-wrapper { 
                  padding: 20px 15px !important; 
              }
              .header, .footer { 
                  padding: 15px !important; 
              }
              .mobile-center { 
                  text-align: center !important; 
              }
              .mobile-full-width { 
                  width: 100% !important; 
                  display: block !important; 
              }
              .mobile-padding { 
                  padding: 15px !important; 
              }
              .mobile-font-size { 
                  font-size: 16px !important; 
                  line-height: 24px !important; 
              }
              .mobile-hide { 
                  display: none !important; 
              }
              .mobile-show { 
                  display: block !important; 
              }
              h1 { 
                  font-size: 24px !important; 
                  line-height: 1.2 !important; 
              }
              h2 { 
                  font-size: 20px !important; 
                  line-height: 1.3 !important; 
              }
              h3 { 
                  font-size: 18px !important; 
                  line-height: 1.4 !important; 
              }
              .btn {
                  width: 100% !important;
                  display: block !important;
                  margin: 10px 0 !important;
                  padding: 15px 20px !important;
              }
          }
          
          @media only screen and (max-width: 480px) {
              .content-wrapper { 
                  padding: 15px 10px !important; 
              }
              .header, .footer { 
                  padding: 10px !important; 
              }
              .mobile-small-padding { 
                  padding: 10px !important; 
              }
              .mobile-small-font { 
                  font-size: 14px !important; 
                  line-height: 20px !important; 
              }
          }
          
          /* Dark mode support */
          @media (prefers-color-scheme: dark) {
              .email-container {
                  background-color: #1f2937 !important;
                  color: #f9fafb !important;
              }
              .footer {
                  background-color: #374151 !important;
                  color: #d1d5db !important;
              }
          }
      </style>
  </head>
  <body>
      <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #f4f4f4; min-height: 100vh;">
          <tr>
              <td align="center" style="padding: 20px 10px;">
                  <table class="email-container" role="presentation" cellspacing="0" cellpadding="0" border="0">
                      ${content}
                  </table>
              </td>
          </tr>
      </table>
  </body>
  </html>`
  
    return baseTemplate
  }
  
  export function generateTemplateContent(templateType: string, style: string): string {
    // This would contain template-specific content generation logic
    // For now, returning a placeholder that can be expanded
    return `
      <tr>
          <td class="header">
              <h1>Email Template</h1>
              <p>Type: ${templateType} | Style: ${style}</p>
          </td>
      </tr>
      <tr>
          <td class="content-wrapper">
              <h2>Welcome to our service</h2>
              <p>This is a sample email template generated based on your requirements.</p>
              <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
                  <tr>
                      <td align="center" style="padding: 20px 0;">
                          <a href="#" class="btn">Get Started</a>
                      </td>
                  </tr>
              </table>
          </td>
      </tr>
      <tr>
          <td class="footer">
              <p>&copy; 2024 Your Company. All rights reserved.</p>
              <p>123 Main St, City, State 12345</p>
          </td>
      </tr>
    `
  }
  