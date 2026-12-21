import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicHeader } from "@/components/site-chrome";
import { getPolicy, policies } from "./content";

type Props = { params: Promise<{ policy: string }> };

export function generateStaticParams() {
  return Object.keys(policies).map(policy => ({ policy }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const page = getPolicy((await params).policy);
  return page ? { title: page.title, description: page.intro } : {};
}

export default async function PolicyPage({ params }: Props) {
  const { policy } = await params;
  const page = getPolicy(policy);
  if (!page) notFound();
  return (
    <>
      <PublicHeader current={policy === "contact" ? "contact" : undefined} />
      <main id="main-content" tabIndex={-1} className="policy-layout">
        <header>
          <p className="technical eyebrow">Project Change Desk / Trust centre</p>
          <h1>{page.title}</h1>
          <p className="lede">{page.intro}</p>
        </header>
        <div className="policy-body">
          <nav aria-label="On this page">
            {page.sections.map(([title], index) => <a key={title} href={`#section-${index + 1}`}>{title}</a>)}
          </nav>
          <div>
            {page.sections.map(([title, body], index) => (
              <section key={title} id={`section-${index + 1}`}>
                <h2>{title}</h2><p>{body}</p>
              </section>
            ))}
            <Link href={policy === "cookies" ? "/cookie-preferences" : "/contact"}>
              {policy === "cookies" ? "Cookie preferences" : "Contact and support"}
            </Link>
          </div>
        </div>
      </main>
    </>
  );
}
