import { createContext, type ReactNode, useContext, useState } from "react";

export type BlogCategory =
  | "Guidance"
  | "Traditions"
  | "Success stories"
  | "Safety"
  | "Wedding planning";

export type BlogStatus = "Published" | "Scheduled" | "Draft";

export interface BlogPostRecord {
  id: string;
  title: string;
  slug: string;
  category: BlogCategory;
  summary: string;
  contentHtml: string;
  metaTitle: string;
  metaDescription: string;
  status: BlogStatus;
  publishDate: string;
  publishTime: string;
  publishDateLabel: string;
  author: string;
  views30d: number;
  lastEditedLabel: string;
  updatedAtMs: number;
  coverImageUrl: string | null;
  coverGradient: string;
  tags: string[];
  showInHomeFeed: boolean;
}

export interface BlogPostInput {
  title: string;
  slug: string;
  category: BlogCategory;
  summary: string;
  contentHtml: string;
  metaTitle: string;
  metaDescription: string;
  status: BlogStatus;
  publishDate: string;
  publishTime: string;
  author: string;
  coverImageUrl: string | null;
  coverGradient: string;
  tags: string[];
  showInHomeFeed: boolean;
}

interface BlogsContextValue {
  posts: BlogPostRecord[];
  createPost: (input: BlogPostInput) => BlogPostRecord;
  updatePost: (id: string, input: BlogPostInput) => void;
  deletePost: (id: string) => void;
}

const BlogsContext = createContext<BlogsContextValue | null>(null);

export const BLOG_CATEGORIES: readonly BlogCategory[] = [
  "Guidance",
  "Traditions",
  "Success stories",
  "Safety",
  "Wedding planning",
];

export const BLOG_AUTHORS = [
  "Tanmay K.",
  "Sneha M.",
  "Rahul P.",
  "Poorva P.",
] as const;

export const DEFAULT_COVER_GRADIENTS = [
  "linear-gradient(135deg, #f97316 0%, #7c2d12 100%)",
  "linear-gradient(135deg, #d97706 0%, #78350f 100%)",
  "linear-gradient(135deg, #9a3412 0%, #450a0a 100%)",
  "linear-gradient(135deg, #f59e0b 0%, #b45309 100%)",
] as const;

export function getBlogTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatBlogDateDisplay(isoDate: string): string {
  if (!isoDate) return "Not set";
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatNowEditedLabel(): string {
  const now = new Date();
  const day = now.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
  const time = now
    .toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
    .toUpperCase();
  return `${day}, ${time}`;
}

function buildInitialPosts(): BlogPostRecord[] {
  return [
    {
      id: "blg-1001",
      title: "10 questions to ask before a first meeting",
      slug: "/blog/first-meeting-questions",
      category: "Guidance",
      summary:
        "Meeting a match for the first time feels big. These ten questions help you and your family start an honest, relaxed conversation.",
      contentHtml: `<h2>Why the first meeting matters</h2>
<p>A first meeting is not an interview. It is a chance to see whether you feel comfortable, and whether your values and plans for family life line up.</p>
<h2>Questions about daily life</h2>
<ol><li>What does a normal weekday look like for you?</li><li>How close are you to your family, and how often do you meet them?</li><li>What do you enjoy on weekends?</li></ol>
<h2>Questions about the future</h2>
<ol><li>Where do you see yourself living in five years?</li><li>How do you feel about work after marriage?</li><li>What role should both families play in big decisions?</li></ol>`,
      metaTitle: "10 questions to ask before a first meeting | Maratha Saathi",
      metaDescription:
        "Ten easy, respectful questions for a first matrimony meeting, from daily life to family plans.",
      status: "Published",
      publishDate: "2026-12-14",
      publishTime: "09:00",
      publishDateLabel: "14 Dec 2026",
      author: "Tanmay K.",
      views30d: 3240,
      lastEditedLabel: "16 Dec, 2:15 PM",
      updatedAtMs: Date.parse("2026-12-16T08:45:00Z"),
      coverImageUrl: null,
      coverGradient: DEFAULT_COVER_GRADIENTS[0],
      tags: ["first meeting", "families", "guidance"],
      showInHomeFeed: true,
    },
    {
      id: "blg-1002",
      title: "Kundali and Guna Milan: what really matters",
      slug: "/blog/guna-milan-explained",
      category: "Traditions",
      summary:
        "A practical breakdown of Ashtakoota matching, Manglik dosha, and how families balance tradition with real compatibility.",
      contentHtml: `<h2>Understanding the 36 Gunas</h2>
<p>Guna Milan looks at eight compatibility factors. Most families treat it as a starting conversation rather than the sole deciding factor.</p>
<h2>Beyond the score</h2>
<p>Shared expectations around lifestyle, communication, and financial planning matter just as much over a lifetime together.</p>`,
      metaTitle: "Kundali and Guna Milan explained | Maratha Saathi",
      metaDescription:
        "Learn how Guna Milan works in Marathi matrimony and how to balance horoscope scores with personal compatibility.",
      status: "Published",
      publishDate: "2026-12-08",
      publishTime: "10:00",
      publishDateLabel: "8 Dec 2026",
      author: "Sneha M.",
      views30d: 5810,
      lastEditedLabel: "9 Dec, 11:20 AM",
      updatedAtMs: Date.parse("2026-12-09T05:50:00Z"),
      coverImageUrl: null,
      coverGradient: DEFAULT_COVER_GRADIENTS[1],
      tags: ["kundali", "traditions"],
      showInHomeFeed: true,
    },
    {
      id: "blg-1003",
      title: "Success story: Aishwarya and Prathamesh",
      slug: "/blog/story-aishwarya-prathamesh",
      category: "Success stories",
      summary:
        "How a family-managed profile in Pune turned into a first coffee meeting and a joyful winter wedding.",
      contentHtml: `<h2>From first request to wedding bells</h2>
<p>Aishwarya's parents connected with Prathamesh's profile on Maratha Saathi after noticing shared roots in Satara and careers in Pune.</p>
<blockquote>“Having verified profiles and clear family details saved us months of awkward follow-ups.”</blockquote>`,
      metaTitle: "Aishwarya & Prathamesh Success Story | Maratha Saathi",
      metaDescription:
        "Read how Aishwarya and Prathamesh met through Maratha Saathi and built a strong match with both families involved.",
      status: "Published",
      publishDate: "2026-11-28",
      publishTime: "11:00",
      publishDateLabel: "28 Nov 2026",
      author: "Tanmay K.",
      views30d: 7120,
      lastEditedLabel: "28 Nov, 11:05 AM",
      updatedAtMs: Date.parse("2026-11-28T05:35:00Z"),
      coverImageUrl: null,
      coverGradient: DEFAULT_COVER_GRADIENTS[2],
      tags: ["success story", "pune"],
      showInHomeFeed: true,
    },
    {
      id: "blg-1004",
      title: "Spot a fake profile: 7 warning signs",
      slug: "/blog/spot-fake-profiles",
      category: "Safety",
      summary:
        "Simple red flags to look for before sharing your phone number or meeting someone offline.",
      contentHtml: `<h2>Key warning signs</h2>
<ul><li>Avoiding video calls or family introductions repeatedly.</li><li>Asking for urgent transfers, gifts, or OTP codes.</li><li>Inconsistent workplace, city, or education details.</li></ul>
<p>Use the Report button if anything feels suspicious so our team can investigate quickly.</p>`,
      metaTitle: "7 warning signs of a fake profile | Maratha Saathi",
      metaDescription:
        "Protect yourself while looking for a match by spotting common fake-profile red flags early.",
      status: "Scheduled",
      publishDate: "2026-12-29",
      publishTime: "10:00",
      publishDateLabel: "29 Dec 2026",
      author: "Sneha M.",
      views30d: 0,
      lastEditedLabel: "23 Dec, 4:10 PM",
      updatedAtMs: Date.parse("2026-12-23T10:40:00Z"),
      coverImageUrl: null,
      coverGradient: DEFAULT_COVER_GRADIENTS[2],
      tags: ["safety", "verification"],
      showInHomeFeed: false,
    },
    {
      id: "blg-1005",
      title: "Wedding budget planning in Maharashtra",
      slug: "/blog/wedding-budget-maharashtra",
      category: "Wedding planning",
      summary:
        "Practical cost buckets for venues, catering, photography, and rituals across Pune, Mumbai, and Kolhapur.",
      contentHtml: `<h2>Start with clear priorities</h2>
<p>Divide the wedding budget early between hall &amp; catering, attire &amp; jewellery, photography, and contingency reserves (about 10%).</p>`,
      metaTitle: "Maharashtra Wedding Budget Guide | Maratha Saathi",
      metaDescription:
        "A realistic budgeting checklist for Marathi weddings across Pune, Mumbai, Kolhapur, and Nashik.",
      status: "Published",
      publishDate: "2026-11-18",
      publishTime: "09:30",
      publishDateLabel: "18 Nov 2026",
      author: "Rahul P.",
      views30d: 4460,
      lastEditedLabel: "19 Nov, 1:45 PM",
      updatedAtMs: Date.parse("2026-11-19T08:15:00Z"),
      coverImageUrl: null,
      coverGradient: DEFAULT_COVER_GRADIENTS[3],
      tags: ["wedding planning", "budget"],
      showInHomeFeed: false,
    },
    {
      id: "blg-1006",
      title: "How to write a profile that gets requests",
      slug: "/blog/write-a-great-profile",
      category: "Guidance",
      summary:
        "Tips on picking 3 clear photos, completing family details, and writing an authentic About section.",
      contentHtml: `<h2>Be clear and warm</h2>
<p>Profiles with 3 well-lit photos and verified PAN badges generally receive more meaningful requests than incomplete biodatas.</p>`,
      metaTitle: "Write a Great Matrimony Profile | Maratha Saathi",
      metaDescription:
        "Simple tips to complete your matrimony bio and select photos that attract genuine family requests.",
      status: "Draft",
      publishDate: "",
      publishTime: "09:00",
      publishDateLabel: "Not set",
      author: "Tanmay K.",
      views30d: 0,
      lastEditedLabel: "12 Dec, 6:00 PM",
      updatedAtMs: Date.parse("2026-12-12T12:30:00Z"),
      coverImageUrl: null,
      coverGradient: DEFAULT_COVER_GRADIENTS[0],
      tags: ["profile tips", "guidance"],
      showInHomeFeed: false,
    },
    {
      id: "blg-1007",
      title: "Involving families: a respectful first conversation",
      slug: "/blog/involving-families",
      category: "Guidance",
      summary:
        "How both parents and candidates can keep early phone calls structured, open, and pressure-free.",
      contentHtml: `<h2>Setting the tone early</h2>
<p>Agree ahead of time on who will join the first call and give both candidates space to speak directly.</p>`,
      metaTitle: "Involving Families in First Calls | Maratha Saathi",
      metaDescription:
        "Practical guidance for parents and candidates preparing for their first introductory family conversation.",
      status: "Draft",
      publishDate: "",
      publishTime: "10:00",
      publishDateLabel: "Not set",
      author: "Rahul P.",
      views30d: 0,
      lastEditedLabel: "5 Dec, 3:25 PM",
      updatedAtMs: Date.parse("2026-12-05T09:55:00Z"),
      coverImageUrl: null,
      coverGradient: DEFAULT_COVER_GRADIENTS[1],
      tags: ["families", "guidance"],
      showInHomeFeed: false,
    },
  ];
}

export function BlogsProvider({ children }: { children: ReactNode }) {
  const [posts, setPosts] = useState<BlogPostRecord[]>(() =>
    buildInitialPosts()
  );

  const createPost = (input: BlogPostInput): BlogPostRecord => {
    const publishDate =
      input.status === "Draft"
        ? input.publishDate
        : input.publishDate || getBlogTodayIso();
    const record: BlogPostRecord = {
      ...input,
      id: `blg-${Date.now().toString().slice(-5)}-${Math.random().toString(36).slice(2, 4)}`,
      publishDate,
      publishDateLabel:
        input.status === "Draft" && !publishDate
          ? "Not set"
          : formatBlogDateDisplay(publishDate),
      views30d: 0,
      lastEditedLabel: formatNowEditedLabel(),
      updatedAtMs: Date.now(),
    };
    setPosts((prev) => [record, ...prev]);
    return record;
  };

  const updatePost = (id: string, input: BlogPostInput) => {
    const publishDate =
      input.status === "Draft"
        ? input.publishDate
        : input.publishDate || getBlogTodayIso();
    setPosts((prev) =>
      prev.map((post) =>
        post.id === id
          ? {
              ...post,
              ...input,
              publishDate,
              publishDateLabel:
                input.status === "Draft" && !publishDate
                  ? "Not set"
                  : formatBlogDateDisplay(publishDate),
              lastEditedLabel: formatNowEditedLabel(),
              updatedAtMs: Date.now(),
            }
          : post
      )
    );
  };

  const deletePost = (id: string) => {
    setPosts((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <BlogsContext.Provider value={{ posts, createPost, updatePost, deletePost }}>
      {children}
    </BlogsContext.Provider>
  );
}

export function useBlogs() {
  const ctx = useContext(BlogsContext);
  if (!ctx) {
    throw new Error("useBlogs must be used within BlogsProvider");
  }
  return ctx;
}