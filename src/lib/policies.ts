export interface PolicyDocument {
  slug: string;
  title: string;
  updatedAt: string;
  summary: string;
  sections: { heading: string; paragraphs: string[] }[];
}

export const POLICIES: Record<string, PolicyDocument> = {
  'privacy-policy': {
    slug: 'privacy-policy',
    title: 'Privacy Policy',
    updatedAt: 'December 15, 2026',
    summary:
      'How VOVELLE collects, uses, and protects your personal information when you browse, shop, or contact our team.',
    sections: [
      {
        heading: 'Overview',
        paragraphs: [
          'VOVELLE operates this online storefront and related shopping services to deliver a curated nocturnal pet-tech experience. This Privacy Policy explains how we collect, use, and safeguard personal information when you browse our catalog, configure bundles, place an order, or message customer care.',
          'By using our store, you acknowledge that you have read and understand how your information is handled as described below.',
        ],
      },
      {
        heading: 'Information We Collect',
        paragraphs: [
          'Contact & Fulfillment Details: your full name, shipping address, email address, and phone number used exclusively to deliver orders and send tracking updates.',
          'Account & Order History: encrypted login credentials, saved delivery addresses, selected wing designs, and purchase receipts so you can manage orders easily.',
          'Support & Newsletter: inquiries submitted through our Contact page and email addresses subscribed to early wing-drop alerts.',
        ],
      },
      {
        heading: 'Security & Data Retention',
        paragraphs: [
          'All account passwords are salted and hashed with scrypt cryptography. Session cookies are HttpOnly and never exposed to client-side scripts. We never sell customer data to third-party brokers.',
        ],
      },
    ],
  },
  'refund-policy': {
    slug: 'refund-policy',
    title: 'Refund Policy',
    updatedAt: 'December 15, 2026',
    summary:
      'Our 90-Day Satisfaction Guarantee — straightforward returns, exchanges, and free replacements for damaged items.',
    sections: [
      {
        heading: '90-Day Satisfaction Guarantee',
        paragraphs: [
          'If you and your dog are not completely thrilled with your VOVELLE GlowWing Projector Kit, you may request a return or exchange within 90 days of receiving your order.',
        ],
      },
      {
        heading: 'Eligibility Criteria',
        paragraphs: [
          'Items must be unused, unworn, and returned in their original packaging with matching leash and USB cable.',
          'Proof of purchase (your VVL order number or checkout email) is required.',
        ],
      },
      {
        heading: 'How to Start a Return',
        paragraphs: [
          'Contact VOVELLE Support at support@vovelle.shop or via our Contact page with your order number and reason for return. Our support team will reply within 24 hours with prepaid instructions or return warehouse details.',
          'Once your package arrives and passes quick inspection, refunds are issued back to your original payment method within 5–7 business days.',
        ],
      },
      {
        heading: 'Damaged, Defective, or Lost Packages',
        paragraphs: [
          'If a collar arrives damaged or a projector module malfunctions, email us a photo and we will ship a brand-new replacement at zero cost to you. Orders with Shipping Protection are replaced immediately if lost or stolen in transit.',
        ],
      },
    ],
  },
  'terms-of-service': {
    slug: 'terms-of-service',
    title: 'Terms of Service',
    updatedAt: 'December 15, 2026',
    summary:
      'Terms governing your use of the VOVELLE online store, bundle promotions, accounts, and product warranties.',
    sections: [
      {
        heading: 'Agreement to Terms',
        paragraphs: [
          'Welcome to VOVELLE. Throughout this site, the terms "we", "us", and "our" refer to VOVELLE. By visiting our storefront or placing an order, you agree to these Terms of Service and our published Privacy, Shipping, and Refund policies.',
        ],
      },
      {
        heading: 'Product Information & Bundle Pricing',
        paragraphs: [
          'Every VOVELLE GlowWing Projector Kit includes one adjustable black leather-look collar (fits necks 12–23 in / 30–58 cm), twin micro-LED wing projectors in your selected design, a matching black leash, and a USB charging cable.',
          'Multi-collar bundle discounts and the complimentary Free Goodie Bag (unlocked automatically at 2+ collars) are validated and calculated securely at checkout.',
        ],
      },
      {
        heading: 'Safety Notice',
        paragraphs: [
          'The VOVELLE GlowWing collar is designed as a fun visual accessory that makes evening walks unforgettable. While glowing wing projections increase visibility after dark, always continue using standard reflective gear and caution near moving traffic.',
        ],
      },
    ],
  },
  'shipping-policy': {
    slug: 'shipping-policy',
    title: 'Shipping Policy',
    updatedAt: 'December 15, 2026',
    summary:
      'Free tracked shipping on every order, priority processing options, international delivery windows, and live tracking.',
    sections: [
      {
        heading: 'Processing & Priority Queue',
        paragraphs: [
          'Orders ship in reservation order and include tracked delivery. Adding Priority Processing ($4.99) moves your package ahead of the fulfillment queue for expedited packing and dispatch.',
        ],
      },
      {
        heading: 'Estimated Delivery Times',
        paragraphs: [
          'US, Canada, UK & Europe: Standard Tracked Shipping arrives in 7–14 business days (please allow up to 3–4 weeks during peak holiday surges). Express Insured Air arrives in 4–7 business days.',
          'Australia, New Zealand & Rest of World: Standard Tracked Shipping arrives in 2–4 weeks.',
        ],
      },
      {
        heading: 'Live Order Tracking',
        paragraphs: [
          'Every order receives a VOVELLE order number (e.g., VVL-2026-XXXXX) and live carrier tracking code immediately upon confirmation. You can monitor real-time milestones anytime on our Track Order page.',
        ],
      },
    ],
  },
  'contact-information': {
    slug: 'contact-information',
    title: 'Contact Information',
    updatedAt: 'December 15, 2026',
    summary: 'Official VOVELLE customer care channels, support hours, and mailing details.',
    sections: [
      {
        heading: 'Official Store Details',
        paragraphs: [
          'Trade Name: VOVELLE Pet Tech & Nocturnal Accessories',
          'Customer Support Email: support@vovelle.shop',
          'Toll-Free Support Line: +1 (800) 706-1852 (Mon–Fri, 9:00 AM – 6:00 PM PST)',
          'Fulfillment & Returns Hub: 1175 Avocado Ave, Ste 101 #A11, El Cajon, CA 92020, United States',
        ],
      },
      {
        heading: 'Fastest Way to Reach Us',
        paragraphs: [
          'Use our online Contact form for order edits, sizing questions, or bundle inquiries. Every message is logged directly to our support desk and answered within one business day.',
        ],
      },
    ],
  },
  'legal-notice': {
    slug: 'legal-notice',
    title: 'Legal Notice',
    updatedAt: 'December 15, 2026',
    summary:
      'One-time purchase disclosure, order cancellation rights, and consumer protection compliance.',
    sections: [
      {
        heading: 'One-Time Purchases Only',
        paragraphs: [
          'Every order placed on VOVELLE is a single one-time purchase. Orders do not automatically renew and never create hidden recurring charges.',
        ],
      },
      {
        heading: 'Order Cancellations',
        paragraphs: [
          'You may cancel any unshipped reservation at any time for a full 100% refund by contacting support@vovelle.shop with your order number. Once an order has been handed to the carrier, our 90-Day Satisfaction Guarantee and Refund Policy apply.',
        ],
      },
      {
        heading: 'Consumer Protection Rights',
        paragraphs: [
          'Nothing in this notice limits or waives any statutory rights you hold under applicable local consumer protection legislation.',
        ],
      },
    ],
  },
};

export const POLICY_LIST = Object.values(POLICIES);
