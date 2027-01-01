import { BlogCategory, BlogPost, Page } from "@/server/models";

/**
 * Sample blog and page content. Everything here is placeholder text for the store owner to
 * replace. The policy pages are templates: they state no delivery times, refund windows or
 * legal terms until the owner has checked them. Blog posts give general skincare guidance and
 * make no claims about results.
 */

export const SAMPLE_BLOG_CATEGORIES = [
  { name: "Skin basics", slug: "skin-basics" },
  { name: "Ingredients", slug: "ingredients" },
];

export const SAMPLE_POSTS: {
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  body: string;
  status: "draft" | "published";
  daysAgo: number;
}[] = [
  {
    title: "Build a simple routine in five steps",
    slug: "build-a-simple-routine",
    category: "skin-basics",
    excerpt: "Cleanse, tone, treat, moisturise and protect. A routine that is easy to keep.",
    status: "published",
    daysAgo: 21,
    body: [
      "A routine works best when you can keep it up. Five steps cover most needs, and each one has a clear job.",
      "## The five steps",
      "- **Cleanse** in the morning and evening to remove oil, sweat and dirt.",
      "- **Tone** to prepare the skin for what comes next.",
      "- **Treat** with a serum that targets the concern you care about most.",
      "- **Moisturise** to keep the skin comfortable and supported.",
      "- **Protect** with sunscreen during the day.",
      "## Start small",
      "Add one product at a time and give each one a few weeks before you judge it. If your skin feels tight, stings or looks red, stop using the new product and speak to a pharmacist or a dermatologist.",
      "Browse the [shop](/shop) to see how the steps are grouped.",
    ].join("\n\n"),
  },
  {
    title: "How to read an ingredient list",
    slug: "reading-ingredient-lists",
    category: "ingredients",
    excerpt: "Where to look on a label, and what the order of ingredients tells you.",
    status: "published",
    daysAgo: 12,
    body: [
      "Ingredient lists are printed in a set order. In most products, the ingredients are listed from the highest amount to the lowest. Ingredients present at 1 percent or less can appear in any order at the end.",
      "## Useful habits",
      "- Look at the first five to seven ingredients to see what the product is mostly made of.",
      "- Compare two products by their base ingredients, not by the name on the front.",
      "- Check the list for ingredients you have reacted to before.",
      "## What a list cannot tell you",
      "A list does not show how well a product will work on your skin. For that, give a product time, and ask a pharmacist or dermatologist if you have a lasting concern.",
    ].join("\n\n"),
  },
  {
    title: "Sunscreen, even on cloudy days and indoors",
    slug: "daily-sun-protection",
    category: "skin-basics",
    excerpt: "Why daylight exposure adds up, and how to make sun protection a habit.",
    status: "published",
    daysAgo: 4,
    body: [
      "Daylight reaches the skin even when the sky is grey, and windows let through some of the same light. Sun protection is most useful when it is part of the morning routine.",
      "## Making it a habit",
      "- Apply sunscreen as the last step of your morning routine.",
      "- Reapply when you are outdoors for long periods, following the instructions on the bottle.",
      "- Keep one product by the door or next to your toothbrush so it is hard to forget.",
      "If you have questions about the right protection for your skin type, a pharmacist or dermatologist is the best person to ask.",
    ].join("\n\n"),
  },
  {
    title: "Patch testing new products",
    slug: "patch-testing",
    category: "skin-basics",
    excerpt: "A simple way to check a new product before you use it all over.",
    status: "draft",
    daysAgo: 0,
    body: "Draft for the store owner to review. Describe a simple patch test: a small area, a day or two of watching, and stopping if irritation appears.",
  },
];

export const SAMPLE_PAGES = [
  {
    slug: "about",
    title: "About Samiora by Sam",
    body: [
      "Samiora by Sam is an online skincare shop in Pakistan. This page is sample text: replace it with your own story before launch.",
      "## What we do",
      "We sell skincare for everyday routines, with clear labels and honest product information. Add what makes your store different here.",
      "## Get in touch",
      "Questions about a product or an order? Visit the [contact page](/contact).",
    ].join("\n\n"),
    isTemplate: true,
  },
  {
    slug: "faq",
    title: "Frequently asked questions",
    body: [
      "Sample answers for the store owner to confirm or replace.",
      "## How do I pay?",
      "You pay in cash when the courier delivers your order. We do not take card payments at the moment.",
      "## How long does delivery take?",
      "[Confirm delivery times with your courier before launch, for example: X to Y working days in major cities.]",
      "## Can I change or cancel my order?",
      "Contact us as soon as possible with your order number. Orders can be cancelled until they have been dispatched.",
      "## How do I track my order?",
      "Use the [track order](/track-order) page with your order number and the phone number you gave at checkout.",
    ].join("\n\n"),
    isTemplate: true,
  },
  {
    slug: "shipping-policy",
    title: "Shipping policy",
    body: [
      "TEMPLATE: the store owner must confirm every detail on this page before launch.",
      "## Where we deliver",
      "[Confirm the cities and areas you serve.]",
      "## Delivery charges",
      "[Confirm the standard charge, city rates and the order value that qualifies for free delivery.]",
      "## Delivery times",
      "[Confirm typical delivery times by city.]",
    ].join("\n\n"),
    isTemplate: true,
  },
  {
    slug: "returns-policy",
    title: "Returns and refunds",
    body: [
      "TEMPLATE: the store owner must confirm every detail on this page before launch.",
      "## When you can return an order",
      "[Confirm the return window, the condition items must be in, and which reasons are accepted.]",
      "## How refunds work",
      "[Confirm how and when refunds are paid for cash on delivery orders.]",
    ].join("\n\n"),
    isTemplate: true,
  },
  {
    slug: "privacy-policy",
    title: "Privacy policy",
    body: [
      "TEMPLATE: this page must be reviewed by a qualified professional before launch.",
      "## What we collect",
      "[List the personal details collected at checkout, on the contact form and in accounts.]",
      "## How we use it",
      "[Describe how orders, delivery and customer support use the details.]",
    ].join("\n\n"),
    isTemplate: true,
  },
  {
    slug: "terms",
    title: "Terms of sale",
    body: [
      "TEMPLATE: this page must be reviewed by a qualified professional before launch.",
      "## Orders",
      "[Describe how orders are confirmed, priced and cancelled.]",
      "## Your account",
      "[Describe responsibilities for account details and passwords.]",
    ].join("\n\n"),
    isTemplate: true,
  },
];

export async function seedContent(): Promise<{ categories: number; posts: number; pages: number }> {
  const report = { categories: 0, posts: 0, pages: 0 };
  const categoryIds = new Map<string, unknown>();

  for (const category of SAMPLE_BLOG_CATEGORIES) {
    const existing = await BlogCategory.findOne({ slug: category.slug }).lean();
    if (existing) {
      categoryIds.set(category.slug, existing._id);
      continue;
    }
    const created = await BlogCategory.create(category);
    categoryIds.set(category.slug, created._id);
    report.categories += 1;
  }

  const now = Date.now();
  for (const post of SAMPLE_POSTS) {
    const existing = await BlogPost.findOne({ slug: post.slug }).lean();
    if (existing) continue;
    const publishedAt = new Date(now - post.daysAgo * 24 * 60 * 60 * 1000);
    await BlogPost.create({
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      body: post.body,
      category: categoryIds.get(post.category),
      status: post.status,
      publishedAt: post.status === "published" ? publishedAt : null,
    });
    report.posts += 1;
  }

  for (const page of SAMPLE_PAGES) {
    const existing = await Page.findOne({ slug: page.slug }).lean();
    if (existing) continue;
    await Page.create({ ...page, published: true });
    report.pages += 1;
  }

  return report;
}
