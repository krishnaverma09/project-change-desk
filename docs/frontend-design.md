# Frontend design and verification

## Direction

Project Change Desk is a protected working application with a product introduction. The editorial layout uses warm ivory `#f5f3e9`, paper `#fcfbf5`, forest `#273b2a`, graphite `#1c271e`, and terracotta `#91432e`. Tenant colours remain visible as a workspace marker. Georgia is used for display and section headings, system sans for reading and controls, and system mono for drawing labels and metadata. Titles use fluid sizing. The document history is a structured register, with the upload form beside it on wide screens and first on mobile.

The landing study depicts a schematic facade from the synthetic Cedar Heights example. Original and revised illustrations were rendered from the same scene and saved as WebP files of about 32 KB each. The 3D control loads Three.js and GSAP only on request. An orthographic camera and procedural geometry deliberately limit scene complexity. There is no continuous render loop. GSAP animates only the material transition, draws on tween updates and pauses offscreen. Geometry, materials, observers and WebGL are disposed when the study closes. Reduced motion and unavailable WebGL preserve the same HTML revision controls and static images.

## Pages and components

| Pages | Responsibility |
| --- | --- |
| `/`, `/login` | Introduction, facade example and sign-in |
| `/projects`, `/projects/[projectId]` | Tenant projects, upload, comparison status, and immutable document history |
| `/review`, `/review/[changeSetId]` | Review queue, evidence and recorded decisions |
| `/changes`, `/alerts` | Approved changes and department alerts |
| `/terms`, `/privacy`, `/cookies`, `/cookie-preferences`, `/copyright`, `/contact`, `/accessibility` | Draft terms and operational notices |
| Custom 404, access denied, error boundary | Recovery and restricted access |

`globals.css` contains shared functional tokens and page compositions. Site chrome, workspace identity and active navigation are separate from the facade components. The trust pages share a static, allowlisted route and content model. Application API routes, roles and database behaviour remain in their existing server modules.

The host has not provided a legal entity, final terms, retention schedule, effective date or dedicated support contact. The pages identify these gaps and direct users to their demo host. Cookie preferences accurately describe the required session cookie and the absence of optional tracking. There is no consent banner or opt-in that would have no effect. Metadata is page-specific and keeps the protected app out of search indexing.

## Evidence

- Production build, ESLint and TypeScript passed. All 16 PostgreSQL-backed and unit tests passed.
- Chrome checked the landing, sign-in and privacy layouts at 320, 375, 390, 768, 1024, 1280, 1440 and 1920 px. The browser also exercised the real 3D material transition, keyboard revision selection, the reduced-motion mode, static fallback with WebGL disabled, all seven trust routes, and account navigation, logout and tenant isolation.
- Axe reported no violations under the tested WCAG A and AA rule sets on eleven routes. This is a scoped automated scan, not a conformance certification or assistive-technology audit.
- Lighthouse 13.9.1 mobile lab run against the local production landing page measured performance **100**, accessibility **100**, best practices **100**, SEO **60**, LCP **1.06 s**, TBT **11 ms**, and CLS **0**. Performance was 85 with 575 ms TBT before moving WebGL to explicit activation. The SEO score includes the intentional noindex policy. Field LCP/INP/CLS and cross-browser performance were not measured.

## Design self-assessment

| Criterion | Score | Evidence and limits |
| --- | ---: | --- |
| Originality | 14/15 | The interactive facade illustrates a real fixture revision in an architectural drawing format. |
| Composition | 10/10 | Asymmetric introduction, editorial workflow list, structured project register and dedicated trust layout. |
| Typography | 9/10 | Fluid serif display, sans reading text and technical labels. System-font appearance can vary. |
| Colour | 5/5 | Documented forest, ivory and terracotta tokens with Axe contrast checks. |
| Three.js | 9/10 | Both revisions, WebGL-disabled and reduced-motion paths tested. Device-specific rendering budgets remain unmeasured. |
| Motion | 9/10 | GSAP interpolates the selected material without an ambient loop. Native CSS handles focus and hover. |
| Functionality | 10/10 | Existing APIs preserved, automated workflow suite and authenticated browser checks passed, including mobile uploads, original download, and failure/retry with both versions preserved. |
| Responsive design | 10/10 | Eight-width checks, with desktop, tablet and mobile screenshot inspection. |
| Performance | 5/5 | Landing lab scored 100 after deferring 3D; no field-score claim. |
| Accessibility | 4/5 | Automated rules and keyboard paths tested; manual assistive-technology and full conformance testing remain. |
| Legal and trust | 4/5 | All routes work. Formal owner review and operator details remain. |
| Maintainability | 5/5 | Isolated visual module, no backend substitutions, shared UI primitives and documented tokens. |
| Total | 94/100 | Subjective design scoring paired with the checks above. |

Run with the existing README setup. Use `npm run build` and the existing Vercel Preview workflow for deployment. No new runtime environment variables, migration, or seed change is required.
