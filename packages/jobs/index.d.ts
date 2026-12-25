export declare const DEFAULT_BASE_URL: "https://uniq.team";
export type Family = "product-marketing" | "marketing" | "growth" | "product" | "sales" | "partnerships" | "customer-success" | "finance" | "accounting" | "operations" | "people" | "data" | "design" | "engineering" | "legal";
export type City = "tel-aviv" | "herzliya" | "ramat-gan" | "petah-tikva" | "raanana" | "jerusalem" | "haifa" | "netanya" | "rehovot" | "beer-sheva" | "hod-hasharon" | "kfar-saba" | "rosh-haayin" | "yokneam" | "bnei-brak" | "holon" | "rishon-lezion" | "remote";
export type Level = "junior" | "mid" | "senior" | "director" | "executive";
export declare const FAMILIES: Family[];
export declare const CITIES: City[];
export declare const LEVELS: Level[];

export interface Job {
  id: string; title: string; company: string; companySlug: string;
  family: Family | null; familyLabel: string | null; city: City | null; cityLabel: string | null;
  workModel: "onsite" | "hybrid" | "remote" | null; level: Level | null; postedAt: string;
  /** The role's page on uniq.team. */
  url: string; companyUrl: string; howToApply: string;
  [key: string]: unknown;
}
export interface Page<T> { data: T[]; total: number; nextCursor: string | null; updatedAt: string; }
export interface JobFilters { family?: Family; city?: City; level?: Level; company?: string; q?: string; limit?: number; cursor?: string; }
export interface CompanyFilters { family?: Family; city?: City; q?: string; limit?: number; cursor?: string; }
export interface MarketFilters { family?: Family; city?: City; level?: Level; }
export interface Company { slug: string; name: string; openRoles: number; newLast7Days: number; url: string; [key: string]: unknown; }
export interface Market { updatedAt: string; scope: string; totals: Record<string, number>; segments: Array<Record<string, unknown>>; weeks: Array<Record<string, unknown>>; [key: string]: unknown; }
export interface AskAnswer { _meta: Record<string, unknown>; results?: Array<Record<string, unknown>>; error?: { code: string; message: string }; }

export declare class UniqApiError extends Error {
  status: number; code: string | null; hint: string | null; retryAfter: number | null; problem: Record<string, unknown>;
}
export interface ClientOptions { baseUrl?: string; fetch?: typeof fetch; userAgent?: string; }
export interface UniqJobsClient {
  searchJobs(filters?: JobFilters): Promise<Page<Job>>;
  getJob(id: string): Promise<Job>;
  allJobs(filters?: Omit<JobFilters, "limit" | "cursor">, options?: { max?: number }): AsyncGenerator<Job>;
  getCompanies(filters?: CompanyFilters): Promise<Page<Company>>;
  getMarket(filters?: MarketFilters): Promise<Market>;
  ask(text: string): Promise<AskAnswer>;
}
export declare function createClient(options?: ClientOptions): UniqJobsClient;
export declare const searchJobs: UniqJobsClient["searchJobs"];
export declare const getJob: UniqJobsClient["getJob"];
export declare const allJobs: UniqJobsClient["allJobs"];
export declare const getCompanies: UniqJobsClient["getCompanies"];
export declare const getMarket: UniqJobsClient["getMarket"];
export declare const ask: UniqJobsClient["ask"];
export declare const MCP_SERVER: { name: "uniq"; type: "streamable-http"; url: "https://uniq.team/mcp" };
