Version 1.5.1 d'Imbrik, optimiseur de découpe de panneaux.

## Contenu

- `Imbrik-1.5.1-x64-setup.exe` — installateur Windows 64 bits
- `Imbrik-1.5.1-x64-portable.exe` — version portable Windows 64 bits
- `Imbrik-1.5.1-x86_64.AppImage` — AppImage Linux 64 bits
- `Imbrik-1.5.1-arm64.AppImage` — AppImage Linux ARM 64 bits (aarch64)
- `Imbrik-1.5.1-arm64-mac.zip` — application macOS pour Apple Silicon
- `Imbrik-1.5.1-x64-mac.zip` — application macOS pour Mac Intel

> macOS : décompressez l'archive, glissez `Imbrik.app` dans le dossier
> Applications, puis clic droit → **Ouvrir** au premier lancement (paquet signé
> ad hoc, non notarié).

## Correctifs

- **Icône d'application identique partout, rendue directement depuis
  `icon.svg`** : le rendu précédent était décalé et rognait le coin supérieur
  gauche (fond blanc visible), d'où une icône « cassée » dans les paquets. Les
  icônes sont désormais obtenues par `scripts/make-icons.mjs` à partir du SVG,
  sans pixellisation intermédiaire.
- **Icône dans le fichier HTML** : l'onglet du navigateur et le logo de l'en-tête
  utilisent `icon.svg` lui-même (plus de copie en `data:` qui pouvait diverger).
  `scripts/prepare-ui.sh` place le SVG à côté du document dans chaque paquet.
- **Icône de fenêtre** : elle est embarquée dans `app.asar` (elle pointait vers
  un dossier absent du paquet), donc la fenêtre et la barre des tâches ne
  retombent plus sur le logo Electron.
- **Jeu multi-tailles sous Linux** : l'AppImage embarque les icônes 16 → 1024 px
  (contre un seul 1024 px), et le `desktopName` est synchronisé avec le
  `StartupWMClass` de l'entrée `.desktop` : la fenêtre est enfin rattachée à son
  icône dans les menus et la barre des tâches.
- **Windows** : l'`.ico` contient 7 tailles (16, 24, 32, 48, 64, 128, 256), donc
  un raccourci net à toutes les échelles ; **macOS** : l'`.icns` est généré à
  partir du 1024 px.

Aucun changement de comportement de l'optimiseur : le moteur de découpe, les
étiquettes et les exports sont ceux de la 1.5.0.

## Technique

- `icon.svg` devient l'unique source de l'identité visuelle : icône de l'onglet,
  logo de l'en-tête, icônes Electron (AppImage, exe, `.app`) et Tauri
  (`src-tauri/icons/`).
- `scripts/make-icons.mjs` (Node + `@resvg/resvg-js`) régénère les 26 fichiers
  d'icônes ; il est appelé automatiquement par `scripts/build-electron.sh`,
  `scripts/build.sh` et `scripts/build-windows.sh`.
- Empaquetage **Electron 45** à partir de `Imbrik-v1.5.1.html` : l'interface est
  identique dans le navigateur et dans les applications de bureau.
- Le fichier `Imbrik-v1.5.1.html` reste utilisable seul : aucune donnée n'est
  envoyée, tout est local. Pour l'onglet, placez `icon.svg` à côté du fichier.

## Notes d'installation

- Windows : l'installateur crée les raccourcis menu Démarrer et bureau ; la version portable ne s'installe pas.
- Linux : `chmod +x Imbrik-1.5.1-x86_64.AppImage` puis exécution directe. Si le bac à sable SUID pose problème : `./Imbrik-1.5.1-x86_64.AppImage --no-sandbox`.
- Les binaires ne sont pas signés : un avertissement SmartScreen peut apparaître au premier lancement sous Windows.
