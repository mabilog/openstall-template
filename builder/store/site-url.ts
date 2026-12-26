/** This site's own address. Without BETTER_AUTH_URL it is the one Vercel gives the project, and on a developer's computer it is localhost. */
export const siteUrl = (): string =>
  process.env.BETTER_AUTH_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
