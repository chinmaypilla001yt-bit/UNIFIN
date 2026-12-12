import { ButtonLink, PageHero } from "@/components/ui";

export default function NotFound() {
  return (
    <PageHero eyebrow="404" title="This page does not exist."
      actions={<><ButtonLink href="/">Return home</ButtonLink><ButtonLink href="/products" variant="ghost">Explore products</ButtonLink></>}>
      The address may have changed, or the page may never have existed.
    </PageHero>
  );
}
