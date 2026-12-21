export const policies = {
  terms: {
    title: "Terms and conditions",
    intro: "Draft terms for the restricted Project Change Desk assessment demo.",
    sections: [
      ["Demo access", "Use the workspace and role assigned by the demo host. Keep account details private and use only the supplied fictional project briefs. Do not upload personal, confidential, or production documents."],
      ["Review decisions", "AI comparisons can miss changes and misinterpret evidence. Reviewers should check the original documents before approving. The demo is not a source of project instructions or professional advice."],
      ["Owner review", "The operator has not supplied formal terms, a governing jurisdiction, or an effective date. The owner must review these terms before public or production use."],
    ],
  },
  privacy: {
    title: "Privacy policy",
    intro: "What the restricted assessment demo processes and where.",
    sections: [
      ["Accounts and project records", "The application stores assigned account names, email addresses, password hashes and session data. It also stores uploaded files, extracted text, decisions, comments, and alert read timestamps in PostgreSQL on Neon."],
      ["Comparison service", "When a revised brief is compared, the server sends the extracted text of both versions to Groq. The app runs on Vercel. Additional processing by these providers is governed by their own terms and privacy policies."],
      ["Contact and retention", "The demo does not offer account deletion or retention settings. Ask the demo host about access, correction, deletion or retention. The operator, retention schedule and effective date require owner review."],
    ],
  },
  cookies: {
    title: "Cookie policy",
    intro: "Cookies used in the assessment workspace.",
    sections: [
      ["Session cookie", "The app sets a session cookie after successful sign-in. It is HttpOnly, is sent securely on HTTPS in production, and expires after eight hours or is cleared when you sign out."],
      ["Hosting protection", "The restricted Vercel deployment may set its own access cookie when you authenticate or open an access link. That cookie is managed by the hosting platform."],
      ["Optional cookies", "The app does not load analytics or advertising scripts. See Cookie preferences for the settings available in this version."],
    ],
  },
  "cookie-preferences": {
    title: "Cookie preferences",
    intro: "This version uses cookies for access and sign-in. There are no optional cookie categories to turn on or off.",
    sections: [
      ["Required for access", "Session and hosting protection cookies enable the restricted workspace. Sign out to clear the app session. Your browser can clear cookies for this site, which may also remove hosting access."],
      ["Optional tracking", "No analytics or advertising cookies are set by the application. There is no consent switch to save because no optional scripts are loaded."],
    ],
  },
  copyright: {
    title: "Copyright and licensing",
    intro: "Attribution for the assessment demo and its dependencies.",
    sections: [
      ["Demo content", "The bundled project briefs use the fictional assessment examples. The facade illustration is a schematic visualization of a material revision. It does not depict a real property."],
      ["Third-party libraries", "Next.js, React, Three.js, GSAP and other libraries are used under their respective licences. Consult the distributed packages and lockfile for current versions and notices."],
      ["Reuse", "No separate licence for redistribution of the application or assessment materials has been supplied. Confirm permission with the owner before reuse."],
    ],
  },
  contact: {
    title: "Contact and support",
    intro: "For access or support, reply to the person who issued your demo invitation.",
    sections: [
      ["Sign-in or access", "Tell the demo host which role was assigned to you and what happened. If the host did not grant Vercel access, request it from the same person. Do not send your password or API keys."],
      ["Upload or review", "Include the project name, document version and error message. Retry a failed comparison from the project page without re-uploading the same document."],
      ["Support contact", "A dedicated support address and response hours have not been provided for this demo."],
    ],
  },
  accessibility: {
    title: "Accessibility statement",
    intro: "The assessment workspace is designed for keyboard, touch and reduced-motion use.",
    sections: [
      ["Navigation and controls", "Tab through the interface to access links, forms and the two revision controls. A skip link leads to the page content. Status messages and revision labels are provided in text."],
      ["Motion and graphics", "The revision illustration has a static elevation when WebGL is unavailable or reduced motion is requested. Upload, review and alerts work independently of it."],
      ["Report a barrier", "Contact the demo host with the page, browser, and actions leading to the issue. This demo has not been independently audited for accessibility conformance."],
    ],
  },
} as const;

export type Policy = keyof typeof policies;
export function getPolicy(slug: string) {
  return Object.hasOwn(policies, slug) ? policies[slug as Policy] : null;
}
