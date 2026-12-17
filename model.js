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
const collections = [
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
const pictures = [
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
export const initial = [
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
  ...pictures.map(([name, url, tag], i) => ({
    id: "photo" + i,
    name: name + ".jpg",
    image: true,
    url,
    tag,
    star: [0, 3, 7].includes(i),
    size: atob(url.split(",")[1]).length,
  })),
].map((item, i) => ({
  parent: "root",
  date: Date.UTC(2026, 11, 17, 8) - i * 18400000,
  ...item,
}));

export function unique(name, used) {
  const dot = name.lastIndexOf(".");
  const stem = dot > 0 ? name.slice(0, dot) : name;
  let next = name;
  for (let i = 2; used.has(next); i++)
    next = stem + " (" + i + ")" + name.slice(stem.length);
  used.add(next);
  return next;
}
export function imported(files, parent, used) {
  return Array.from(files, (file) => ({
    id: crypto.randomUUID(),
    parent,
    name: unique(file.name, used),
    date: Date.now(),
    size: file.size,
    url: URL.createObjectURL(file),
    image: /^image\/(png|jpeg|webp|gif|avif|bmp)$/i.test(file.type),
  }));
}
export function palette(img) {
  const canvas = document.createElement("canvas");
  canvas.width = 48;
  canvas.height = 32;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, 48, 32);
  const pixels = ctx.getImageData(0, 0, 48, 32).data;
  const bins = new Map();
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 120) continue;
    const rgb = Array.from(pixels.slice(i, i + 3));
    const bin = rgb.map((v) => v >> 5).join("");
    if (!bins.has(bin)) bins.set(bin, { rgb, count: 0 });
    bins.get(bin).count++;
  }
  const picked = [];
  for (const { rgb } of [...bins.values()].sort((a, b) => b.count - a.count)) {
    if (picked.every((c) => Math.hypot(...rgb.map((v, i) => v - c[i])) > 48))
      picked.push(rgb);
    if (picked.length === 5) break;
  }
  return picked
    .sort((a, b) => a[1] - b[1])
    .map(
      (c) =>
        "#" +
        c
          .map((v) => v.toString(16).padStart(2, "0"))
          .join("")
          .toUpperCase(),
    );
}
