import { createCn } from "cn/config";

/**
 * Fusion de classes Tailwind (remplace clsx + tailwind-merge).
 * Les tailles de texte du thème CALI sont déclarées pour que `text-section`
 * (taille) ne soit pas confondue avec `text-navy` (couleur).
 */
export const cn = createCn({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "display",
            "section",
            "section-sm",
            "campus-hero",
            "page-title",
            "title",
            "title-sm",
            "card-title",
            "lead",
            "campus-name",
            "campus-name-fluid",
            "date",
            "link",
            "small",
            "caption",
          ],
        },
      ],
    },
  },
});
