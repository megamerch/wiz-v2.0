/*
  # Seed Initial Content

  Populates the database with starter content for Wizard Printers:
  - 3 hero slider entries
  - 4 core services
  - 3 CMS pages (About, Terms, Privacy)
  - Key site settings
*/

-- Seed sliders
INSERT INTO sliders (title, subtitle, image_url, button_text, button_link, sort_order) VALUES
(
  'Professional T-Shirt Printing',
  'High-quality custom printed garments for your business. Fast turnaround, competitive prices.',
  'https://images.pexels.com/photos/5698851/pexels-photo-5698851.jpeg?auto=compress&cs=tinysrgb&w=1920&h=800&fit=crop',
  'Get a Quote',
  '/contact',
  1
),
(
  'Expert Embroidery Services',
  'Premium embroidered workwear, uniforms and corporate clothing. Built to last.',
  'https://images.pexels.com/photos/6153354/pexels-photo-6153354.jpeg?auto=compress&cs=tinysrgb&w=1920&h=800&fit=crop',
  'Our Services',
  '/services',
  2
),
(
  'Promotional Products',
  'Branded merchandise and promotional items to elevate your marketing. Pens, mugs, bags and more.',
  'https://images.pexels.com/photos/6347888/pexels-photo-6347888.jpeg?auto=compress&cs=tinysrgb&w=1920&h=800&fit=crop',
  'Browse Products',
  '/services/promotional-products',
  3
);

-- Seed services
INSERT INTO services (title, description, short_description, icon_name, image_url, slug, sort_order) VALUES
(
  'T-Shirt Printing',
  'We offer a comprehensive range of t-shirt printing services using the latest technology. From single colour prints to full photographic quality, we handle orders of all sizes. Our printing methods include screen printing for bulk orders, DTG (Direct to Garment) for smaller runs and detailed designs, and vinyl transfer for names and numbers. All our prints are wash-tested and built to last.',
  'Custom printed t-shirts and garments using screen print, DTG and vinyl transfer methods.',
  'shirt',
  'https://images.pexels.com/photos/5698851/pexels-photo-5698851.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop',
  'tshirt-printing',
  1
),
(
  'Embroidery',
  'Our state-of-the-art embroidery machines deliver crisp, professional results on polo shirts, jackets, caps and more. We digitise your logo to ensure the best possible stitch quality. Whether you need 10 or 10,000 pieces, we maintain consistent quality throughout. Embroidery adds a premium, professional finish to corporate clothing, workwear and uniforms.',
  'Professional embroidered workwear, uniforms and corporate clothing with premium finish.',
  'scissors',
  'https://images.pexels.com/photos/6153354/pexels-photo-6153354.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop',
  'embroidery',
  2
),
(
  'Promotional Products',
  'Boost your brand visibility with our extensive range of promotional merchandise. From pens and mugs to USB drives and tote bags, we source and brand thousands of products. Our team will help you choose the right items for your campaign, event or giveaway. All products are competitively priced with fast UK delivery.',
  'Branded promotional merchandise including pens, mugs, bags and thousands more items.',
  'gift',
  'https://images.pexels.com/photos/6347888/pexels-photo-6347888.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop',
  'promotional-products',
  3
),
(
  'Workwear & Uniforms',
  'Complete workwear and uniform solutions for businesses of all sizes. We supply and brand hi-vis clothing, chef whites, healthcare tunics, corporate suits and much more. Our team can help you create a cohesive brand identity across your entire workforce. Bulk pricing available with regular repeat order discounts.',
  'Complete branded workwear and uniform solutions for businesses across all sectors.',
  'hard-hat',
  'https://images.pexels.com/photos/8961065/pexels-photo-8961065.jpeg?auto=compress&cs=tinysrgb&w=800&h=600&fit=crop',
  'workwear-uniforms',
  4
);

-- Seed pages
INSERT INTO pages (title, slug, content, meta_description) VALUES
(
  'About Us',
  'about',
  '<h2>About Wizard Printers</h2><p>Wizard Printers is a leading UK-based professional t-shirt printing and embroidery business, servicing the business market with high-quality branded garments and promotional products.</p><p>With years of experience in the industry, we pride ourselves on delivering exceptional quality, fast turnaround times and competitive pricing. Our state-of-the-art equipment and skilled team ensure every order meets the highest standards.</p><h3>Why Choose Us?</h3><ul><li>Fast turnaround times</li><li>Competitive trade pricing</li><li>No minimum order quantities</li><li>Free artwork setup</li><li>UK-wide delivery</li><li>Dedicated account management</li></ul><p>Whether you need 10 printed t-shirts or 10,000 embroidered polo shirts, Wizard Printers has you covered.</p>',
  'Wizard Printers - Professional t-shirt printing, embroidery and promotional products for UK businesses.'
),
(
  'Terms & Conditions',
  'terms',
  '<h2>Terms and Conditions</h2><p>These terms and conditions govern your use of the Wizard Printers website and services.</p><h3>Orders</h3><p>All orders are subject to acceptance and availability. Prices are subject to change without notice.</p><h3>Artwork</h3><p>Customers must supply artwork in a suitable format. We offer free artwork setup and will advise on any adjustments needed.</p><h3>Delivery</h3><p>Standard delivery is 7-10 working days from artwork approval. Express services are available on request.</p>',
  'Wizard Printers terms and conditions for printing and embroidery services.'
),
(
  'Privacy Policy',
  'privacy',
  '<h2>Privacy Policy</h2><p>Wizard Printers is committed to protecting your privacy. This policy explains how we collect, use and protect your personal information.</p><h3>Information We Collect</h3><p>We collect information you provide when placing orders, requesting quotes or contacting us. This includes your name, email address, phone number and delivery address.</p><h3>How We Use Your Information</h3><p>We use your information solely to process orders, provide quotes and communicate about our services. We never share your data with third parties for marketing purposes.</p>',
  'Wizard Printers privacy policy - how we protect your personal information.'
);

-- Seed site settings
INSERT INTO site_settings (key, value) VALUES
('company_name', 'Wizard Printers'),
('company_phone', '01onal 234 5678'),
('company_email', 'info@wizardprinters.co.uk'),
('company_address', 'Unit 1, Industrial Estate, Manchester, UK'),
('footer_text', 'Wizard Printers - Professional T-Shirt Printing, Embroidery & Promotional Products'),
('social_facebook', 'https://facebook.com/wizardprinters'),
('social_instagram', 'https://instagram.com/wizardprinters'),
('social_linkedin', 'https://linkedin.com/company/wizardprinters');
