import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "LevelUp Universe",
    short_name: "LevelUp",
    start_url: "/",
    display: "standalone",
    background_color: "#080c18",
    theme_color: "#080c18",
    icons: [{ src: "/levelup.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
