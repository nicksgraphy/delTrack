import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DelTrack — Package Tracking",
    short_name: "DelTrack",
    description: "Every package, right on schedule. Personal package radar with live route maps.",
    start_url: "/",
    display: "standalone",
    background_color: "#0b0b0d",
    theme_color: "#fbbf24",
    orientation: "portrait",
    icons: [
      {
        src: "/icon",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
