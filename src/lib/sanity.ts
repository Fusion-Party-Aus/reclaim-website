import { DEPLOYMENT } from './deployment'
import { createClient } from '@sanity/client'
import imageUrlBuilder from '@sanity/image-url'
import type { SanityImageSource } from '@sanity/image-url/lib/types/types'
import type {
  Policy,
  Electorate,
  FAQ,
  Page,
  HomePage,
  ResearchResource,
  SanityImageAsset,
} from '../types/sanity'

const visualEditingEnabled = import.meta.env.PUBLIC_SANITY_VISUAL_EDITING_ENABLED === 'true'

export const client = createClient({
  projectId: DEPLOYMENT.projectId,
  dataset: DEPLOYMENT.dataset,
  apiVersion: '2024-01-29',
  // Published reads use the CDN to protect the direct API quota. Newly published
  // content may take time to appear; draft previews still use the live API.
  useCdn: !visualEditingEnabled,
  perspective: visualEditingEnabled ? 'drafts' : 'published',
  stega: { enabled: visualEditingEnabled },
  ...(visualEditingEnabled ? { token: import.meta.env.SANITY_API_READ_TOKEN } : {}),
})

/**
 * Image URL builder for Sanity images
 */
const builder = imageUrlBuilder(client as any)

export function urlFor(source: SanityImageSource) {
  return builder.image(source)
}

/**
 * Helper to fetch all documents of a type
 * @deprecated Use typed functions like getPolicies() instead
 */
export async function getDocuments<T = unknown>(type: string): Promise<T[]> {
  const query = `*[_type == "${type}"] | order(_updatedAt desc)`
  return await client.fetch(query)
}

/**
 * Helper to fetch a single document by slug
 * @deprecated Use typed functions like getPolicyBySlug() instead
 */
export async function getDocumentBySlug<T = unknown>(
  type: string,
  slug: string
): Promise<T | null> {
  const query = `*[_type == $type && slug.current == $slug][0]`
  return await client.fetch(query, { type, slug })
}

/**
 * Helper to fetch documents filtered by a field
 * @deprecated Use typed functions or create specific queries
 */
export async function getDocumentsByField<T = unknown>(
  type: string,
  field: string,
  value: string | number
): Promise<T[]> {
  const query = `*[_type == "${type}" && ${field} == "${value}"]`
  return await client.fetch(query)
}

/**
 * Typed Sanity Query Functions
 * These provide better type safety and are the recommended way to fetch data
 */

export async function getPolicies(options?: {
  thisTerm?: boolean
  adoptedOnly?: boolean
}): Promise<Policy[]> {
  let filter = '_type == "policy"'
  if (options && options.thisTerm !== undefined) {
    filter += ` && thisTerm == ${options.thisTerm}`
  }
  if (options?.adoptedOnly) {
    filter += ` && coalesce(status, 'adopted') == 'adopted'`
  }
  const query = `*[${filter}] | order(_createdAt desc)`
  return await client.fetch(query)
}

export async function getPolicyBySlug(slug: string): Promise<Policy | null> {
  const query = `*[_type == "policy" && slug.current == $slug][0]`
  return await client.fetch(query, { slug })
}

export async function getAdoptedPolicyBySlug(slug: string): Promise<Policy | null> {
  const query = `*[_type == "policy" && coalesce(status, 'adopted') == 'adopted' && slug.current == $slug][0]`
  return await client.fetch(query, { slug })
}

export async function getElectorates(): Promise<Electorate[]> {
  const query = `*[_type == "electorate" && coalesce(isArchived, false) != true] | order(_createdAt desc)`
  return await client.fetch(query)
}

export async function getArchivedElectorates(): Promise<Electorate[]> {
  const query = `*[_type == "electorate" && isArchived == true] | order(_createdAt desc)`
  return await client.fetch(query)
}

export async function getElectorateBySlug(slug: string): Promise<Electorate | null> {
  const query = `*[_type == "electorate" && slug.current == $slug][0]`
  return await client.fetch(query, { slug })
}

export async function getFAQs(): Promise<FAQ[]> {
  const query = `*[_type == "faq"] | order(order asc, _createdAt desc)`
  return await client.fetch(query)
}

export async function getFAQBySlug(slug: string): Promise<FAQ | null> {
  const query = `*[_type == "faq" && slug.current == $slug][0]`
  return await client.fetch(query, { slug })
}

export async function getFAQsByCategory(category: string): Promise<FAQ[]> {
  const query = `*[_type == "faq" && category == $category] | order(order asc, _createdAt desc)`
  return await client.fetch(query, { category })
}

export async function getPages(): Promise<any[]> {
  const query = `*[_type == "page"] {
    ...,
    profileImage,
    role,
    "parent": parent->{
      slug,
      "parent": parent->{
        slug,
        "parent": parent->{
          slug
        }
      }
    }
  }`
  return await client.fetch(query)
}

export async function getPageBySlug(slug: string): Promise<Page | null> {
  const query = `*[_type == "page" && slug.current == $slug][0]`
  return await client.fetch(query, { slug })
}

// ... (existing exports)

export async function getHomePage(): Promise<HomePage | null> {
  const query = `*[_type == "homePage"][0]{
    ...,
    theftSection {
      ...,
      featuredPolicies[]->
    }
  }`
  return await client.fetch(query)
}

// ...
export async function getConvinceYourFriendsPage(): Promise<any | null> {
  const query = `*[_type == "convinceYourFriends"][0]`
  return await client.fetch(query)
}

export async function getPoliciesPage(): Promise<any | null> {
  const query = `*[_type == "policiesPage"][0]`
  return await client.fetch(query)
}

export async function getElectoratesPage(): Promise<any | null> {
  const query = `*[_type == "electoratesPage"][0]`
  return await client.fetch(query)
}

export async function getBlogPage(): Promise<any | null> {
  const query = `*[_type == "blogPage"][0]`
  return await client.fetch(query)
}

export async function getSiteConfig(): Promise<any | null> {
  const query = `*[_type == "siteConfig"] | order(_updatedAt desc)[0]`
  return await client.fetch(query)
}

export async function getVisionPage(): Promise<any | null> {
  const query = `*[_type == "visionPage"][0]`
  return await client.fetch(query)
}

export async function getManifestoPage(): Promise<any | null> {
  const query = `*[_type == "manifestoPage"][0]`
  return await client.fetch(query)
}

export async function getResearchResources(): Promise<ResearchResource[]> {
  const query = `*[_type == "researchResource"] | order(featured desc, publishedAt desc) {
    ...,
    "downloads": downloads[]{
      ...,
      "fileUrl": file.asset->url
    },
    "relatedPolicies": relatedPolicies[]->{
      _id,
      title,
      slug,
      summary
    },
    "relatedResearch": (relatedResearch[]->)[_type == "researchResource" && slug.current match "*" && title match "*"]{
      _id,
      title,
      slug,
      abstract,
      researchArea,
      resourceType
    }
  }`
  return await client.fetch(query)
}

export async function getResearchResourceBySlug(slug: string): Promise<ResearchResource | null> {
  const query = `*[_type == "researchResource" && slug.current == $slug][0] {
    ...,
    "downloads": downloads[]{
      ...,
      "fileUrl": file.asset->url
    },
    "relatedPolicies": relatedPolicies[]->{
      _id,
      title,
      slug,
      summary
    },
    "relatedResearch": (relatedResearch[]->)[_type == "researchResource" && slug.current match "*" && title match "*"]{
      _id,
      title,
      slug,
      abstract,
      researchArea,
      resourceType
    }
  }`
  return await client.fetch(query, { slug })
}

export async function getResearchForPolicy(policyId: string): Promise<ResearchResource[]> {
  const query = `*[_type == "researchResource" && references($policyId)] | order(featured desc, publishedAt desc) {
    ...,
    "downloads": downloads[]{
      ...,
      "fileUrl": file.asset->url
    },
    "relatedPolicies": relatedPolicies[]->{
      _id,
      title,
      slug,
      summary
    },
    "relatedResearch": (relatedResearch[]->)[_type == "researchResource" && slug.current match "*" && title match "*"]{
      _id,
      title,
      slug,
      abstract,
      researchArea,
      resourceType
    }
  }`
  return await client.fetch(query, { policyId })
}

export interface HomepagePost {
  _id: string
  title: string
  slug: { current: string }
  excerpt?: string
  publishedAt: string
  category?: string
  featuredImage?: SanityImageAsset & { alt?: string }
}
export async function getLatestPosts(): Promise<HomepagePost[]> {
  return client.fetch(
    `*[_type == "blogPost" && !(_id in path("drafts.**")) && defined(slug.current) && publishedAt <= now()] | order(publishedAt desc)[0...3]{_id,title,slug,excerpt,publishedAt,category,featuredImage}`
  )
}
export interface ElectionGuide {
  _id: string
  title: string
  slug: { current: string }
  electorateId: string
  electorateName: string
  house: 'lower' | 'upper'
  electionYear: number
  publishedAt: string
  updatedAt?: string
  summary?: string
  recommendation?: import('./portableText').PortableTextBlock[]
  sources?: { title: string; url: string; accessedAt?: string }[]
}
export async function getElectionGuides(): Promise<ElectionGuide[]> {
  return client.fetch(
    `*[_type == "electionGuide" && !(_id in path("drafts.**")) && status == "published" && electionYear == 2026 && defined(slug.current) && defined(electorateId) && defined(electorateName) && count(recommendation) > 0 && count(sources) > 0 && house in ["lower","upper"] && publishedAt <= now()] | order(house asc, electorateName asc){_id,title,slug,electorateId,electorateName,house,electionYear,publishedAt,updatedAt,summary,recommendation,sources}`
  )
}
export async function getElectionArticles(): Promise<HomepagePost[]> {
  return client.fetch(
    `*[_type == "blogPost" && !(_id in path("drafts.**")) && ((electionCoverage == true && electionYear == 2026) || (!defined(electionCoverage) && "election" in tags && publishedAt >= "2026-01-01T00:00:00Z" && publishedAt < "2027-01-01T00:00:00Z")) && defined(slug.current) && publishedAt <= now()] | order(publishedAt desc){_id,title,slug,excerpt,publishedAt,category,featuredImage}`
  )
}
