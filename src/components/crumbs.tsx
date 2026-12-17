import type { Href } from "expo-router";
import { Fragment } from "react";

import { AppText } from "./app-text";
import { TextLink } from "./text-link";

/** "Início > Comunidades > Nome". O último é a página atual e não é link. */
export function Crumbs({ trail, current }: { trail: readonly { label: string; href: Href }[]; current: string }) {
  return (
    <AppText variant="footnote" color="secondaryLabel">
      {trail.map((step) => (
        <Fragment key={step.label}>
          <TextLink href={step.href} variant="footnote">
            {step.label}
          </TextLink>
          {" > "}
        </Fragment>
      ))}
      {current}
    </AppText>
  );
}
