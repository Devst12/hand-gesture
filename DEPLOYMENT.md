# HTTPS deployment

This app uses the browser camera and Web Audio APIs. Production must be opened from an HTTPS origin. Vercel supports Next.js projects directly and provides deployment URLs; Vercel manages deployment certificates.

## Deploy this repository with Vercel

1. Sign in to Vercel and import the GitHub repository connected to this workspace.
2. Keep the detected Next.js preset and deploy the project.
3. Open the deployment URL on the test laptop, allow camera access, and verify recording and hand tracking.
4. If a custom domain is added, finish the DNS steps in Vercel and use the HTTPS URL it provides.

For CLI deployment, install and authenticate the Vercel CLI, then run `vercel` in the project root. After the project is linked and a first deployment exists, run `vercel --prod` for later production deployments. Review the target project and environment before deploying.

Vercel's current Next.js instructions are in the [Next.js on Vercel documentation](https://vercel.com/docs/frameworks/full-stack/nextjs). Its [deployment documentation](https://vercel.com/docs/deployments) describes project deployment URLs and environments.
