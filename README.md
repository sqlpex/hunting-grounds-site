# Hunting Grounds website

The website for Hunting Grounds, an offline hunting map app for iPhone and Android, in Bulgarian and English.

Plain HTML, CSS and JavaScript: no build step and no dependencies. GitHub Pages serves the `main` branch as it is.

- `index.html`: all text. Bulgarian is in the page, English is beside it in `data-en`.
- `styles.css`: colours and layout.
- `scene.js`: the 3D landscape behind the page (WebGL2, no library): imaginary terrain, trees, light, mist and the map that loads tile by tile.
- `main.js`: the hunting day (`SCENES`: time, camera and light for each section), the sighting demo, the wind dial, red light and the language switch.
- `img/still.webp`: shown behind the page when a browser has no WebGL2. `img/og.jpg`: the picture in link previews.

Visitors who ask their device for less motion get still views, one per section. To try the page on your computer, run `python -m http.server` in this folder and open http://localhost:8000.

## Credits

- Map data in the screenshots © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL), tiles from [OpenFreeMap](https://openfreemap.org).
- Animal icons: [game-icons.net](https://game-icons.net) by Caro Asercion, Lorc and Delapouite, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), recoloured.
- Font: Sofia Sans, SIL Open Font License 1.1.
