import { Fragment } from "react";

/**
 * A technical value (host name, address) that may wrap at its separators.
 *
 * `overflow-wrap: anywhere` alone cuts "…beispiel.te" / "st" in the middle of
 * a word, which is unreadable for something that is compared character by
 * character. A <wbr> after every dot and before an @ gives the browser the
 * places where it is allowed to break; a name without any of them can still
 * break anywhere through `break-words` on the parent (Codebook
 * product-standards.md, "Mobile Ansicht, Ergänzung", rule 4).
 */
export function BreakAtDots({ text }: { text: string }) {
  const parts = text.split(/(?<=\.)|(?=@)/);
  return (
    <>
      {parts.map((part, index) => (
        <Fragment key={index}>
          {index > 0 && <wbr />}
          {part}
        </Fragment>
      ))}
    </>
  );
}
