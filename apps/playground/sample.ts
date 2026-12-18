import type { Entry } from "h2-react-file-browser/core";
import hills from "./assets/0.jpg";
import arch from "./assets/1.jpg";
import wave from "./assets/2.jpg";
import chrome from "./assets/3.jpg";
import peaks from "./assets/4.jpg";
import bike from "./assets/5.jpg";
import hall from "./assets/6.jpg";
import pines from "./assets/7.jpg";
import poppy from "./assets/8.jpg";

// These are user content, so changing the interface language never renames files.
const collections: string[][] = [
  [
    "Brand studio",
    "blue",
    "Brand guide",
    "Place the logo on a light background. The primary color is cobalt blue.",
  ],
  [
    "Campaigns",
    "orange",
    "Autumn campaign",
    "Use contrasting greens and oranges. Choose three landscape images.",
  ],
  [
    "Photo archive",
    "violet",
    "Shot list",
    "Icelandic hills, a black sand beach, and mountains at sunset.",
  ],
  ["Shared", "green", "Handoff", "Send the images marked Approved."],
];
// Vite serves file URLs during Storybook development. Offline builds embed data URLs.
const sizes = [
  119377, 54480, 103585, 49524, 55707, 104209, 51325, 98938, 74595,
];
const pictures: [string, string, number][] = [
  ["Highlands", hills, 1],
  ["Casa Sol", arch, 2],
  ["Black Sand", wave, 0],
  ["Orbit", chrome, 2],
  ["Afterglow", peaks, 1],
  ["Sunday Ride", bike, 0],
  ["Atrium", hall, 2],
  ["Pine Valley", pines, 0],
  ["Papaver", poppy, 1],
];
export const initial: Entry[] = [
  ...collections.flatMap(([name, color, title, body], i) => [
    { id: "folder" + i, folder: true, color, name },
    {
      id: "note" + i,
      parent: "folder" + i,
      name: title + ".md",
      body,
      url: "data:text/plain;charset=utf-8," + encodeURIComponent(body),
      size: new Blob([body]).size,
    },
  ]),
  {
    id: "series",
    name: "Fieldwork",
    parent: "folder2",
    folder: true,
    color: "green",
  },
  {
    id: "north",
    name: "Iceland",
    parent: "series",
    folder: true,
    color: "blue",
  },
  ...pictures.map(([name, url, tag], i) => ({
    id: "photo" + i,
    name: name + ".jpg",
    image: true,
    url,
    tag,
    star: [0, 3, 7].includes(i),
    size: url.startsWith("data:") ? atob(url.split(",")[1]).length : sizes[i],
  })),
].map((item, i) => ({
  parent: "root",
  date: Date.UTC(2026, 11, 17, 8) - i * 18400000,
  ...item,
}));
