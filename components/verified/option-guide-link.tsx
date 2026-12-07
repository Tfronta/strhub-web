import Link from "next/link";
import { Button } from "@/components/ui/button";

/**
 * The guide link at the foot of a "What can you do now?" option card. Its
 * label is a sentence, longer in Spanish and Portuguese than in English, so it
 * wraps inside the card instead of running past its edge as a one-line button.
 */
export function OptionGuideLink({ href, label }: { href: string; label: string }) {
  return (
    <Button
      asChild
      variant="outline"
      size="sm"
      className="h-auto min-h-8 max-w-full shrink whitespace-normal py-1.5 text-left leading-snug"
    >
      <Link href={href}>{label}</Link>
    </Button>
  );
}
