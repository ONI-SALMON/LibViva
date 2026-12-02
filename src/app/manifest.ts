import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Libreta Viva",
    short_name: "Libreta Viva",
    description: "La libreta de fiado de siempre, ahora cobra sola con CoDi.",
    start_url: "/",
    display: "standalone",
    background_color: "#fbf7ee",
    theme_color: "#3730a3",
    lang: "es-MX",
    // TODO: add 192/512 PNG icons in /public before the final demo for installability.
  };
}
