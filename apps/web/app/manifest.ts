import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "LevelUp Universe AI",
    short_name: "LevelUp",
    start_url: "/",
    display: "standalone",
    background_color: "#080a18",
    theme_color: "#080a18",
    icons: [{ src: "/levelup.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
