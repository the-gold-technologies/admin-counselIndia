/**
 * Lead lists that can show "unseen" counts (bell dropdown + sidebar badges).
 * `key` is the InquiryLead.category (or "course-leads" for the CourseLead table),
 * `href` is the admin page that lists them, `section` is the access section needed to see them.
 * Used on both the server (counts) and the client (badges, marking a list as seen).
 */
export interface LeadFeed {
  key: string;
  label: string;
  href: string;
  section: string;
}

export const COURSE_LEADS_FEED = "course-leads";

export const LEAD_FEEDS: LeadFeed[] = [
  { key: COURSE_LEADS_FEED, label: "Course Leads", href: "/course-leads", section: "course-leads" },
  { key: "subscription", label: "Subscribe", href: "/leads/subscribe", section: "leads" },
  { key: "landing-page", label: "Landing Pages", href: "/leads/landing-page", section: "leads" },
  { key: "exit-intent", label: "Exit Intent", href: "/leads/exit-intent", section: "leads" },
  { key: "contact-us", label: "Contact Us", href: "/leads/contact-us", section: "leads" },
  { key: "book-session", label: "Book a Session", href: "/leads/book-session", section: "leads" },
  { key: "ci-business", label: "Ci For Business", href: "/leads/ci-business", section: "leads" },
  {
    key: "personality-test",
    label: "Personality Test",
    href: "/personality-test/personality-entry",
    section: "personality-test",
  },
  { key: "ebook", label: "Ebook", href: "/leads/ebook", section: "leads" },
  { key: "newsletter", label: "Newsletter", href: "/leads/newsletter", section: "leads" },
  {
    key: "courses-enquiry",
    label: "Courses Enquiry",
    href: "/leads/courses-enquiry",
    section: "leads",
  },
  { key: "utm-data", label: "UTM Data", href: "/leads/utm-data", section: "leads" },
  {
    key: "landing-page-utm",
    label: "Landing Page UTM",
    href: "/leads/landing-page-utm",
    section: "leads",
  },
  {
    key: "course-registration",
    label: "Course Registration",
    href: "/leads/course-registration",
    section: "leads",
  },
  { key: "ask-question", label: "Ask Question", href: "/leads/ask-question", section: "leads" },
  { key: "app-data", label: "App Data", href: "/leads/app-data", section: "leads" },
  {
    key: "certificate-data",
    label: "Certificate Data",
    href: "/leads/certificate-data",
    section: "leads",
  },
  { key: "leadform-data", label: "Leadform Data", href: "/leads/leadform-data", section: "leads" },
  { key: "refer-enquiry", label: "Refer Enquiry", href: "/leads/refer-enquiry", section: "leads" },
];

export const LEAD_FEED_BY_KEY = new Map(LEAD_FEEDS.map((f) => [f.key, f]));

/** The feed whose list page is at `pathname` (exact page, not sub-pages), if any. */
export function feedForPath(pathname: string): LeadFeed | undefined {
  const path = pathname.replace(/\/+$/, "") || "/";
  return LEAD_FEEDS.find((f) => f.href === path);
}
