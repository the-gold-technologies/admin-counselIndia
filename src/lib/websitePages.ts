/**
 * The fixed pages of the public website (counselIndia repo, src/app/**). Page SEO lists these
 * automatically so nobody has to type page addresses by hand — any other address (e.g. a new
 * landing page) can still be added as a custom page.
 *
 * `builtInTitle` is the title hard-coded in the website today. It is used when no SEO is saved
 * for the page here, so the admin can show what Google currently sees.
 * `hideFromGoogle` marks pages that normally should not appear in search (result / thank-you pages).
 *
 * When a page is added to the website, add it here too.
 */
export interface WebsitePage {
  path: string;
  name: string;
  group: WebsitePageGroup;
  builtInTitle?: string;
  hideFromGoogle?: boolean;
}

export type WebsitePageGroup =
  | "Main pages"
  | "Courses"
  | "Community"
  | "Tests & assessments"
  | "Forms"
  | "Policies"
  | "Result pages"
  | "Event pages";

export const PAGE_GROUPS: WebsitePageGroup[] = [
  "Main pages",
  "Courses",
  "Community",
  "Tests & assessments",
  "Forms",
  "Policies",
  "Result pages",
  "Event pages",
];

/** Reserved path of the site-wide defaults row. */
export const DEFAULTS_PATH = "*";

export const WEBSITE_PAGES: WebsitePage[] = [
  // Main pages
  {
    path: "/",
    name: "Home",
    group: "Main pages",
    builtInTitle: "Counsel India - Online Psychology Courses & Therapy",
  },
  {
    path: "/about",
    name: "About Us",
    group: "Main pages",
    builtInTitle: "About Us | Counsel India - Practical Psychology Learning Platform",
  },
  {
    path: "/contact-us",
    name: "Contact Us",
    group: "Main pages",
    builtInTitle: "Contact Us | Counsel India",
  },
  { path: "/blog", name: "Blog", group: "Main pages" },
  {
    path: "/news",
    name: "News & Media",
    group: "Main pages",
    builtInTitle: "News & Media | Counsel India",
  },
  {
    path: "/event",
    name: "Events & Workshops",
    group: "Main pages",
    builtInTitle: "Events & Workshops | Counsel India",
  },
  {
    path: "/faq",
    name: "FAQs",
    group: "Main pages",
    builtInTitle: "Frequently Asked Questions | Counsel India",
  },
  {
    path: "/membership",
    name: "Membership",
    group: "Main pages",
    builtInTitle: "Counsel India Membership - Online Psychology & Emotional Wellbeing",
  },
  {
    path: "/ci-business",
    name: "CI for Business",
    group: "Main pages",
    builtInTitle: "CI for Business | Corporate Mental Wellness & Training | Counsel India",
  },
  {
    path: "/Har-Ghar-Counsellor",
    name: "Har Ghar Counsellor",
    group: "Main pages",
    builtInTitle: "Har Ghar Counsellor | Counsel India",
  },
  {
    path: "/refer-and-earn",
    name: "Refer and Earn",
    group: "Main pages",
    builtInTitle: "Refer and Earn Rewards up to ₹80,000 | Counsel India",
  },
  {
    path: "/careers",
    name: "Careers",
    group: "Main pages",
    builtInTitle: "Careers | Current Openings at Counsel India",
  },
  {
    path: "/career",
    name: "Career (old address)",
    group: "Main pages",
    builtInTitle: "Careers | Current Openings at Counsel India",
  },
  {
    path: "/support",
    name: "Support",
    group: "Main pages",
    builtInTitle: "Counsel India Support Services | Counsel India",
  },
  { path: "/ebook", name: "E-book", group: "Main pages" },
  { path: "/newsLetter", name: "Newsletter", group: "Main pages" },

  // Courses
  {
    path: "/all-courses-list",
    name: "All Courses",
    group: "Courses",
    builtInTitle: "Live Courses and Programs | Counsel India",
  },
  { path: "/growth-courses", name: "Growth Courses", group: "Courses" },
  // Growth course pages (courses written in the website code: growthCoursesData.ts)
  {
    path: "/course-detail/psychology-for-everyday-struggles",
    name: "Growth Course: Psychology for Everyday Struggles",
    group: "Courses",
    builtInTitle: "Psychology for Everyday Struggles | Growth Courses | Counsel India",
  },
  {
    path: "/course-detail/counselling-booster-program",
    name: "Growth Course: Counselling Booster Program",
    group: "Courses",
    builtInTitle: "Counselling Booster Program | Growth Courses | Counsel India",
  },
  {
    path: "/course-detail/the-art-of-understanding-yourself",
    name: "Growth Course: The Art of Understanding Yourself",
    group: "Courses",
    builtInTitle: "The Art of Understanding Yourself | Growth Courses | Counsel India",
  },
  {
    path: "/relationshipcounseling",
    name: "Relationship Psychology Course",
    group: "Courses",
    builtInTitle: "Relationship Psychology Course | Counsel India",
  },

  // Community
  {
    path: "/alumni",
    name: "Alumni",
    group: "Community",
    builtInTitle: "Counsel India Alumni | Join the Community of Learners",
  },
  {
    path: "/learners-network",
    name: "Learners Network",
    group: "Community",
    builtInTitle: "Alumni Network | Counsel India",
  },
  { path: "/counsellors-network", name: "Counsellors Network", group: "Community" },
  {
    path: "/success-stories",
    name: "Success Stories",
    group: "Community",
    builtInTitle: "Success Stories | Counsel India",
  },

  // Tests & assessments
  { path: "/mentalhealthtest", name: "Mental Health Tests", group: "Tests & assessments" },
  {
    path: "/eligibility-test",
    name: "Eligibility Test",
    group: "Tests & assessments",
    builtInTitle: "Eligibility Test | Personality Assessment | Counsel India",
  },
  {
    path: "/personality_test1",
    name: "Personality Test",
    group: "Tests & assessments",
    builtInTitle: "Personality Test | Eligibility Assessment | Counsel India",
  },
  {
    path: "/mental_test1",
    name: "Emotional Well-Being Test",
    group: "Tests & assessments",
    builtInTitle: "Emotional Well-Being Test | Counsel India",
  },
  {
    path: "/mental_test2",
    name: "Quality of Life Test",
    group: "Tests & assessments",
    builtInTitle: "Quality of Life Test | Counsel India",
  },
  {
    path: "/mental_test3",
    name: "General Health Questionnaire",
    group: "Tests & assessments",
    builtInTitle: "General Health Questionnaire | Counsel India",
  },

  // Forms
  {
    path: "/ask-question",
    name: "Ask a Question",
    group: "Forms",
    builtInTitle: "Ask a Question | Counsel India",
  },
  {
    path: "/counsellor-registration",
    name: "Counsellor Registration",
    group: "Forms",
    builtInTitle: "Counsellor Registration | Counsel India",
  },
  {
    path: "/mentor-registration",
    name: "Mentor Registration",
    group: "Forms",
    builtInTitle: "Counsellor Registration | Counsel India",
  },
  {
    path: "/grievance-from",
    name: "Grievance Form",
    group: "Forms",
    builtInTitle: "Grievance Form | Counsel India",
  },

  // Policies
  {
    path: "/privacy-policy",
    name: "Privacy Policy",
    group: "Policies",
    builtInTitle: "Privacy Policy | Counsel India",
  },
  {
    path: "/terms-condition",
    name: "Terms & Conditions",
    group: "Policies",
    builtInTitle: "Terms & Conditions | Counsel India",
  },
  {
    path: "/refund-policy",
    name: "Refund Policy",
    group: "Policies",
    builtInTitle: "Refund Policy | Counsel India",
  },
  {
    path: "/academic-policy",
    name: "Academic Policy",
    group: "Policies",
    builtInTitle: "Academic Policy | Counsel India",
  },

  // Result pages — personal results, normally hidden from Google
  {
    path: "/personality-test/success",
    name: "Personality Test Result",
    group: "Result pages",
    builtInTitle: "Personality Assessment Result | Counsel India",
    hideFromGoogle: true,
  },
  {
    path: "/mentaltest1/success",
    name: "Emotional Well-Being Result",
    group: "Result pages",
    builtInTitle: "Emotional Well-Being Test Result | Counsel India",
    hideFromGoogle: true,
  },
  {
    path: "/mentaltest2/success",
    name: "Quality of Life Result",
    group: "Result pages",
    builtInTitle: "Quality of Life Test Result | Counsel India",
    hideFromGoogle: true,
  },
  {
    path: "/mentaltest3/success",
    name: "General Health Result",
    group: "Result pages",
    builtInTitle: "General Health Test Result | Counsel India",
    hideFromGoogle: true,
  },
  {
    path: "/mental_test1/success",
    name: "Emotional Well-Being Result (alt)",
    group: "Result pages",
    builtInTitle: "Emotional Well-Being Test Result | Counsel India",
    hideFromGoogle: true,
  },
  {
    path: "/mental_test2/success",
    name: "Quality of Life Result (alt)",
    group: "Result pages",
    builtInTitle: "Quality of Life Test Result | Counsel India",
    hideFromGoogle: true,
  },
  {
    path: "/mental_test3/success",
    name: "General Health Result (alt)",
    group: "Result pages",
    builtInTitle: "General Health Test Result | Counsel India",
    hideFromGoogle: true,
  },
  // Thank-you pages shown after a form is sent, and the lead form landing page
  {
    path: "/successful",
    name: "Submitted Successfully",
    group: "Result pages",
    builtInTitle: "Submitted Successfully | Counsel India",
    hideFromGoogle: true,
  },
  {
    path: "/thanksu",
    name: "Thank You (Successfully)",
    group: "Result pages",
    builtInTitle: "Successfully | Counsel India",
    hideFromGoogle: true,
  },
  {
    path: "/thank-you-course",
    name: "Thank You (Course enquiry)",
    group: "Result pages",
    builtInTitle: "Thank You | Counsel India",
    hideFromGoogle: true,
  },
  {
    path: "/thank-you-for-refer",
    name: "Thank You (Referral)",
    group: "Result pages",
    builtInTitle: "Thank You for Your Referral | Counsel India",
    hideFromGoogle: true,
  },
  {
    path: "/leadform_ci",
    name: "Course Lead Form",
    group: "Forms",
    builtInTitle: "World of Practical Psychology Courses | Counsel India",
    hideFromGoogle: true,
  },
];

/**
 * Event pages of the website (/events/<slug>). Events are managed in Admin → Events, so this
 * list is built from them (see useEventPages) and every event gets its own SEO in Page SEO.
 */
export const eventPagesFrom = (events: { slug: string; name: string }[]): WebsitePage[] =>
  events.map((e) => ({
    path: `/events/${e.slug}`,
    name: e.name,
    group: "Event pages",
    builtInTitle: `${e.name} | Counsel India Events`,
  }));

/**
 * Pages built per item. Their SEO is saved in Page SEO under these addresses (one row per item,
 * e.g. /course/therapy-master-course or /counsellors-details/94 — counsellors by their ID).
 * Items with nothing saved use their name & description. Blog posts keep their own SEO in Blogs.
 */
export const ITEM_PAGE_GROUPS: { prefix: string; group: ItemPageGroup; example: string }[] = [
  { prefix: "/course/", group: "Course pages", example: "/course/therapy-master-course" },
  {
    prefix: "/counsellors-details/",
    group: "Counsellor pages",
    example: "/counsellors-details/94",
  },
];
export type ItemPageGroup = "Course pages" | "Counsellor pages";

export const itemGroupFor = (path: string): ItemPageGroup | null =>
  ITEM_PAGE_GROUPS.find((g) => path.startsWith(g.prefix))?.group || null;

/**
 * Shown under the Page SEO list: one page per item, each with its OWN SEO entry.
 * `key` is where that SEO is stored, so no two items ever share SEO.
 */
export const DYNAMIC_PAGES: {
  path: string;
  name: string;
  managedIn: string;
  key: string;
  href: string;
}[] = [
  {
    path: "/blog-detail/…",
    name: "Blog posts",
    managedIn: "SEO section of each post (Blogs → edit post).",
    key: "Saved on the post itself",
    href: "/blogs",
  },
  {
    path: "/course/…",
    name: "Course pages",
    managedIn: "SEO tab of each course (Courses → edit → SEO).",
    key: "/course/<course web address>",
    href: "/courses",
  },
  {
    path: "/counsellors-details/…",
    name: "Counsellor pages",
    managedIn: "SEO section of each counsellor's form (Manage Counsellors → edit).",
    key: "/counsellors-details/<counsellor ID>",
    href: "/counsellors",
  },
];

export const ALL_WEBSITE_PAGES: WebsitePage[] = WEBSITE_PAGES;

export const findWebsitePage = (path: string, extra: WebsitePage[] = []) =>
  [...ALL_WEBSITE_PAGES, ...extra].find((p) => p.path === path);
