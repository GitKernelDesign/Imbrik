#!/usr/bin/env node
// Rasterise icon.svg — unique source de vérité de l'identité visuelle
// d'Imbrik — vers les icônes attendues par les deux empaqueteurs.
//
//   node scripts/make-icons.mjs            (avec Node 18 ou plus)
//
//   electron/build/icon.png        1024×1024  (AppImage, macOS, fenêtre)
//   electron/build/1024x1024.png   1024×1024  (même fichier, nom explicite)
//   electron/build/icon.ico        16 → 256   (Windows : exe, raccourcis, NSIS)
//   src-tauri/icons/*.png          jeu complet Tauri 2
//   src-tauri/icons/icon.ico       16 → 256
//
// Le SVG est rendu par resvg (@resvg/resvg-js, dépendance de développement
// déclarée dans electron/package.json) : coins arrondis transparents, tracés
// exacts, aucune pixellisation intermédiaire. Les .ico embarquent des PNG
// (format Vista+), comme les icônes précédentes.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SVG = fs.readFileSync(path.join(ROOT, "icon.svg"), "utf8");

// resvg est installé dans electron/node_modules : un seul jeu de dépendances.
const require = createRequire(path.join(ROOT, "electron", "package.json"));
let Resvg;
try {
  ({ Resvg } = require("@resvg/resvg-js"));
} catch {
  console.error(
    "resvg manquant : lancez « npm install » dans electron/ avant de générer les icônes."
  );
  process.exit(1);
}

/** Rend icon.svg à la taille demandée et renvoie le PNG (Buffer). */
function png(taille) {
  return new Resvg(SVG, {
    fitTo: { mode: "width", value: taille },
    background: "rgba(0,0,0,0)"
  })
    .render()
    .asPng();
}

/** Assemble des PNG en une archive .ico (en-tête + entrées, PNG compressés). */
function ico(tailles) {
  const images = tailles.map((t) => ({ taille: t, data: png(t) }));
  const entetes = Buffer.alloc(6 + 16 * images.length);
  entetes.writeUInt16LE(0, 0); // réservé
  entetes.writeUInt16LE(1, 2); // type : icône
  entetes.writeUInt16LE(images.length, 4);

  let offset = entetes.length;
  images.forEach(({ taille, data }, i) => {
    const e = 6 + 16 * i;
    entetes.writeUInt8(taille >= 256 ? 0 : taille, e); // 0 signifie 256
    entetes.writeUInt8(taille >= 256 ? 0 : taille, e + 1);
    entetes.writeUInt8(0, e + 2); // couleurs de la palette
    entetes.writeUInt8(0, e + 3); // réservé
    entetes.writeUInt16LE(1, e + 4); // plans
    entetes.writeUInt16LE(32, e + 6); // bits par pixel
    entetes.writeUInt32LE(data.length, e + 8);
    entetes.writeUInt32LE(offset, e + 12);
    offset += data.length;
  });

  return Buffer.concat([entetes, ...images.map((i) => i.data)]);
}

const ECRITURES = [
  ["electron/build/icon.png", png(1024)],
  ["electron/build/1024x1024.png", png(1024)],
  ["electron/build/icon.ico", ico([16, 24, 32, 48, 64, 128, 256])],
  // Jeu multi-tailles pour le bureau Linux (entrée .desktop, barre des tâches,
  // menus) : sans lui, l'AppImage n'embarque que le 1024 px et les
  // environnements de bureau doivent le réduire eux-mêmes.
  ...[16, 24, 32, 48, 64, 128, 256, 512, 1024].map((n) => [
    `electron/build/icons/${n}x${n}.png`,
    png(n)
  ]),
  ["src-tauri/icons/icon.png", png(512)],
  ["src-tauri/icons/32x32.png", png(32)],
  ["src-tauri/icons/128x128.png", png(128)],
  ["src-tauri/icons/128x128@2x.png", png(256)],
  ["src-tauri/icons/icon.ico", ico([16, 24, 32, 48, 64, 128, 256])],
  ["src-tauri/icons/StoreLogo.png", png(50)],
  ["src-tauri/icons/Square30x30Logo.png", png(30)],
  ["src-tauri/icons/Square44x44Logo.png", png(44)],
  ["src-tauri/icons/Square71x71Logo.png", png(71)],
  ["src-tauri/icons/Square89x89Logo.png", png(89)],
  ["src-tauri/icons/Square142x142Logo.png", png(142)],
  ["src-tauri/icons/Square150x150Logo.png", png(150)],
  ["src-tauri/icons/Square284x284Logo.png", png(284)],
  ["src-tauri/icons/Square310x310Logo.png", png(310)]
];

for (const [relatif, data] of ECRITURES) {
  const cible = path.join(ROOT, relatif);
  fs.mkdirSync(path.dirname(cible), { recursive: true });
  fs.writeFileSync(cible, data);
  console.log(`  ${relatif.padEnd(40)} ${String(data.length).padStart(7)} octets`);
}
console.log(`Icônes générées depuis icon.svg (${ECRITURES.length} fichiers).`);
