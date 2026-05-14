# CyberPoster FX

CyberPoster FX je statická multimediálna webová aplikácia, ktorá z nahratého obrázka alebo plagátu vytvorí animovaný cyberpunk / neon / glitch plagát priamo vo webovom prehliadači.

## Použité technológie

- HTML5
- CSS3
- čistý JavaScript bez frameworkov
- HTML5 Canvas API
- Web APIs: `File`, `URL.createObjectURL`, `requestAnimationFrame`, `MediaRecorder`, `Web Share`

## Spustenie

Projekt nevyužíva backend ani externý server. Stačí otvoriť súbor `index.html` v prehliadači.

Odporúčané umiestnenie:

```text
Projects/CyberPoster_FX/
```

## Input a output

INPUT: používateľ nahrá obrázok cez **upload tlačidlo alebo drag & drop zónu**.

OUTPUT: aplikácia zobrazí animovaný plagát priamo na stránke v HTML5 Canvase. Aktuálny frame je možné exportovať ako PNG/JPG vo viacerých rozlíšeniach, krátky animovaný loop ako WebM, alebo zdieľať priamo cez systémový Share dialóg.

## Funkcie

- upload obrázka cez tlačidlo alebo drag & drop
- zobrazenie názvu, rozmerov, veľkosti a typu nahratého súboru
- prepínač pôvodného obrázka bez efektov
- interaktívny Before / After slider priamo cez výstupný plagát (myš + klávesnica)
- jemný 3D tilt a svetelný odlesk pri pohybe myšou nad plagátom
- presety Cyberpunk, Retro, Hologram a Thermal
- náhodné generovanie efektu, intenzity, textu a farby
- automatická paleta farieb vytiahnutá z nahratého obrázka
- úprava farby, veľkosti a pozície nadpisu + počítadlo znakov
- maskovaný nadpis, ktorý sa schováva za svetlé časti obrázka
- animovaný (rozpadnutý na partikuly) nadpis
- generovanie 3 vizuálnych variantov s náhľadmi
- klávesové skratky pre všetky hlavné akcie
- toast notifikácie pri exporte a chybách
- live spinner s odpočítavaním pri WebM nahrávaní
- Web Share API – zdieľanie posledného exportu (ak prehliadač podporuje)
- export do PNG/JPG v rozlíšení 1080 × 1350, 1000 × 1000 alebo 2160 × 2700
- export 4-sekundového animovaného loopu cez MediaRecorder

## Klávesové skratky

| Klávesa | Akcia |
| --- | --- |
| `R` | náhodný efekt |
| `E` | export PNG/JPG |
| `Space` | reset |
| `V` | Before / After slider |
| `O` | pôvodný obrázok |
| `1`–`9`, `0`, `-` | výber efektu |
| `↑` / `↓` | intenzita ±5% |
| `←` / `→` | posun compare slidera (vo V móde) |

## Efekty

- Neon Pulse
- Glitch
- Cyberpunk Scanlines
- Particle Rain
- Cinematic Zoom
- Duotone Pop
- Hologram Drift
- Pixel Mosaic
- Thermal Vision
- Edge Aura
- Particles From Image
- ASCII Art
- Halftone Comic
- CRT / VHS

## Poznámka

Celá logika beží v prehliadači používateľa. Projekt nepoužíva Flask, Django, Java Spring, Node.js Express ani žiadny backend. Žiadne externé API – pracuje výlučne s lokálne nahratými súbormi.
