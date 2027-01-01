# JKCAD V6.32 | 3D CAD for STEAM education

[日本語](./README.md)　｜　**English**

> [!IMPORTANT]
> **License change starting with V6**
>
> Starting with V6, the license for **the JKCAD application HTML only** changed from CC BY 4.0 to **Apache License 2.0**. The application through V5 and the manuals, READMEs and sample projects for all versions remain under **CC BY 4.0**. [License scope and redistribution terms](./LICENSE.md)

JKCAD is a free browser-based 3D CAD application for the classroom. Sketch a profile, turn it into a solid and inspect the result from several angles. You can start without installing software or creating an account. Save the application as a single HTML file to design, edit and save projects offline.

[**Launch JKCAD**](https://jkawamata.github.io/JKCAD/) · [Offline HTML](https://github.com/jkawamata/JKCAD/blob/main/JK_CAD.html) · [Official site](https://sites.google.com/view/jkcad/english) · [Download all 13 sample projects (ZIP)](https://github.com/jkawamata/JKCAD/releases/download/v5.40/JKCAD_samples_JA_EN.zip)

## User guides

Click the JKCAD logo to open the guide or official website in your display language. Both guides cover **V6.32** and share the same 62-page layout. Their filenames keep `V6.00` so links can stay the same across updates. See pages 59–60 for the work plane exercises.

- English · [Read online](https://jkawamata.github.io/JKCAD/docs/JKCAD_Manual_V6.00_en.html) · [Printable PDF](./docs/JKCAD_Manual_V6.00_en.pdf)
- Japanese · [Read online](https://jkawamata.github.io/JKCAD/docs/JKCAD_Manual_V6.00.html) · [Printable PDF](./docs/JKCAD_Manual_V6.00.pdf)
- Previous Japanese guide · [V5.82 HTML](./docs/JKCAD_Manual_V5.00.html) · [V5.82 PDF](./docs/JKCAD_Manual_V5.00.pdf)

Save the guide and sample projects before an offline lesson. The HTML guides include full-text search and images you can enlarge.

![A hardwood nameplate with an 8 mm hole and the name SORA engraved in JKCAD V5.05](docs/JKCAD-example.png)

## Getting started

> [!NOTE]
> The browser keeps one recovery copy of your latest project. Save important work separately as a `.jkcad` file. Before class, try drawing, saving and reopening a project on the devices students will use.

1. [Launch JKCAD](https://jkawamata.github.io/JKCAD/) online or visit [JK_CAD.html on GitHub](https://github.com/jkawamata/JKCAD/blob/main/JK_CAD.html) and choose **Download raw file**.
2. Open the saved HTML file in a browser that supports WebGL 2. Teachers can distribute a copy of the file to each student.
3. Click the logo at the upper left to find the guide and **Privacy & license**.

Choose **Auto**, **日本語** or **English** below the logo. Auto uses the first supported language in your browser’s preference list and falls back to English. The browser remembers your choice when local storage is available. Changing the interface language leaves project names and text in your sketches unchanged.

## Draw with touch or a pen

1. **Sketch a shape.** Tap opposite corners of a rectangle. Use **Confirm** or **Cancel** at the lower right. Drag the title to move the panel out of the way.
2. **Set dimensions.** Tap a number field with a finger or pen to open the movable keypad. Watch the value change in the field. For a square, enter the same value for both sides. With a mouse, click the field and type on your keyboard.
3. **Enclose a region.** Draw a freehand stroke between two points on an ellipse. The stroke ignores the grid. Release at the orange snap marker, then select the shaded region to extrude it.

Touch and pen input hide Shift and Space hints. External keyboards still work. See pages 32 and 44 of the user guide.

## Full screen and exit

The upper-left buttons are **Full screen, Files, Export and Exit**, from top to bottom. If you exit in full screen, JKCAD asks whether to use it again at the next launch.

Select the **Exit JKCAD icon**. If you have unsaved changes, choose **Save and exit**, **Exit without saving** or **Cancel**. If the browser downloads a copy, wait for the download to finish before choosing **Exit**.

If the tab stays open, JKCAD leaves full screen and replaces the drawing area with “JKCAD has closed.” Select **Restart JKCAD** to work in the same tab again.

**On shared devices**, even **Exit without saving** leaves recovery data in the browser. To keep your work from reopening for the next person, save your .jkcad file and choose **New** in the Files menu before exiting.

## Make your first nameplate

1. Use **Rectangle** to place two opposite corners. Set the width to **80 mm** and the height to **40 mm**.
2. Use **Fillet** to round all four corners to a **6 mm** radius. Choose **Extrude** and set the thickness to **5 mm**.
3. Select the top face and turn on **Sketch**. Draw a circle **8 mm** in diameter with its center **10 mm** from the left edge and halfway up the plate. Choose **Cut** and enable **Through all**.
4. Select the top face again. Place a name with **Text**, choose **Cut**, turn off **Through all** and set a **1 mm** engraving depth.
5. Right-click the plate. Choose **Material & color**, then **Hardwood** and **Use material color**. Open the camera at the upper right to preview the result and choose **Save PNG**.
6. Choose **Back to design**. In the file menu, use **Save As…** to keep an editable `.jkcad` copy.

[Watch the silent nameplate demonstration (4 min 57 sec)](https://jkawamata.github.io/JKCAD/JKCAD_5.05_Silent.mp4)

## Cut from a work plane

Try cutting matching holes through two plates separated by a gap. The front plate provides the reference face for both holes.

1. **Choose which parts to cut.** In **Bodies**, use the eye icons to hide any parts you want to protect. A plate behind another plate is still a target if its eye icon shows it as visible.
2. **Place the plane.** Enable **Face**, select one flat face on the front plate and choose **Work plane**. A parallel plane appears **20 mm** outside the selected face.
3. **Adjust the distance.** Drag the dimension line or orange grip. Hold Shift for free movement. You can also edit the number on the line, enter an **Offset distance** or move the slider. Positive values move outward, zero places the plane on the face and negative values move inward.
4. **Draw and cut.** Choose **Sketch here**, draw a circle and select **Cut**. **Through all** cuts on both sides of a work plane. For a one-sided cut, turn it off and enter a depth. A negative depth reverses the direction.
5. **Check four views.** Confirm the preview once the hole passes through the intended visible bodies. Hidden bodies are excluded from the through-depth calculation as well as the cut.

**The work plane turns off when you confirm an extrusion or cut, or finish sketching.** To keep a draft and choose another plane, click **Work plane** while sketching.

## 13 sample projects

Click a project name to download an editable `.jkcad` file. To browse all 13 thumbnails, extract the [sample ZIP](https://github.com/jkawamata/JKCAD/releases/download/v5.40/JKCAD_samples_JA_EN.zip). In **Projects…**, click **Choose folder** and select the folder named **作例**. If your browser lacks folder selection, use **Open…** for individual files. Pages 20–24 of the guide include the gallery and a short activity for each model.

- **Stationery**　[Pencil](https://github.com/jkawamata/JKCAD/raw/refs/heads/main/作例/鉛筆_Pencil.jkcad) · [Mechanical Pencil](https://github.com/jkawamata/JKCAD/raw/refs/heads/main/作例/シャープペン_Mechanical-Pencil.jkcad) · [Eraser](https://github.com/jkawamata/JKCAD/raw/refs/heads/main/作例/消しゴム_Eraser.jkcad) · [Compass](https://github.com/jkawamata/JKCAD/raw/refs/heads/main/作例/コンパス_Compass.jkcad) · [Folding Ruler](https://github.com/jkawamata/JKCAD/raw/refs/heads/main/作例/折りたたみ定規_Folding-Ruler.jkcad)
- **Digital devices**　[Laptop](https://github.com/jkawamata/JKCAD/raw/refs/heads/main/作例/ノートPC_Laptop.jkcad) · [Keyboard](https://github.com/jkawamata/JKCAD/raw/refs/heads/main/作例/キーボード_Keyboard.jkcad) · [Smartphone](https://github.com/jkawamata/JKCAD/raw/refs/heads/main/作例/スマートフォン_Smartphone.jkcad)
- **Furniture and household items**　[Dining Chair](https://github.com/jkawamata/JKCAD/raw/refs/heads/main/作例/ダイニングの椅子_Dining-Chair.jkcad) · [Round Stool](https://github.com/jkawamata/JKCAD/raw/refs/heads/main/作例/丸椅子_Round-Stool.jkcad) · [Book Stand with 8 Books](https://github.com/jkawamata/JKCAD/raw/refs/heads/main/作例/本立て小説8冊_Book-Stand-with-8-Books.jkcad) · [Coffee Cup](https://github.com/jkawamata/JKCAD/raw/refs/heads/main/作例/コーヒーカップ_Coffee-Cup.jkcad)
- **Aircraft**　[Zero Fighter](https://github.com/jkawamata/JKCAD/raw/refs/heads/main/作例/零式艦上戦闘機_Zero-Fighter.jkcad)

## Subtract one body from another

To drill a hole with a cylindrical tool, position the cylinder so it passes through a plate.

1. Overlap the two bodies. If movement stops at contact, temporarily turn **Collision** off.
2. Choose **Subtract**. Select the material to keep under **① Target** and the cutting shape under **② Tool**. Add bodies in the workspace or the body list. Targets appear blue and tools orange. Use **Swap** if they are reversed.
3. Enable **Keep tool bodies** to reuse the cutting shapes. Otherwise JKCAD removes them after the operation.
4. Confirm the operation. If you kept the cylinder, move it aside to inspect the hole.

The lower-right indicator tells you whether you are drawing on the ground, a body face or a work plane. A light blue grid marks an active ground sketch.

## Sketching and modeling tips

- **Dimensions** — After rotating a sketch, edit width and height along its own axes. If the existing fillet radius will no longer fit, JKCAD keeps the original shape and alerts you.
- **Individual holes** — Draw several circles on a face. Select just one and choose **Cut**. Check the highlighted region before setting the depth. The other circles remain available.
- **Spheres** — Finish drawing a sketch that contains a circle. Open the sphere menu for **Sphere**, **Hemisphere** or **Sphere cut**. With several circles, select the ones to use directly in the sketch. To create a sphere extending below ground, turn **Collision** off and try again.
- **Sweep** — A single closed profile is selected automatically. With multiple profiles, choose one and then define the path.
- **Fillet and Chamfer** — Select edges or outside vertices. During preview, right-drag to pan, use the wheel to zoom, or switch between single and four views.
- **Other work planes** — Rotate about a straight edge or define a plane using an edge and an off-edge point, or three non-collinear points. Ctrl-click to toggle a reference or pick the midpoint of a straight edge.
- **Grid and trimming** — Hold Space while drawing to release grid snapping. Hold Space and drag over a segment to trim it.

## Main tools

| Task | Options |
| --- | --- |
| Sketch | Rectangles, polygons, circles, ellipses, lines, curves, text and freehand strokes |
| Build | Extrude, Revolve, Sweep, Loft, spheres and hemispheres |
| Shape | Cut, Chamfer, Fillet, Tilt face and Split body |
| Assemble | Move, rotate, copy, join, subtract, undo a join, group, ungroup and check collisions |
| Inspect | Measure, view cross-sections, choose from 12 materials, set colors and photograph the model against a background |

Right-click a body to edit its material or color. Right-click or long-press a sketch shape for editing options. Copy and paste shapes or bodies within the same tab.

| Action | Windows | Mac |
| --- | --- | --- |
| Cut | Ctrl+X | ⌘X |
| Copy | Ctrl+C | ⌘C |
| Paste | Ctrl+V | ⌘V |
| Undo | Ctrl+Z | ⌘Z |

## Saving and exchanging files

Use **Save** to update the current project and **Save As…** for a variation. If a duplicate-name warning appears, choose a different name. Some browsers download a new file each time.

### Compression and older projects

JKCAD uses gzip compression when available and keeps the `.jkcad` extension. **Open…** and drag-and-drop recognize compressed and uncompressed files. Older uncompressed designs can be opened and edited. Save a separate copy before switching versions because older versions may lose newer features.

- The active session supports up to 80 undo steps. Saving includes up to 40 recent undo steps without shortening the active history.
- A browser without compression support saves uncompressed data. Opening compressed files requires decompression support.

### Automatic recovery

After edits settle, JKCAD stores the latest project locally in the browser. Recovery waits for active operations to finish. The same browser profile can restore one design and up to 40 combined undo and redo steps, subject to storage limits. The online and downloaded applications may use different storage locations.

Check the file menu for recovery status. Automatic recovery does not update a manually saved file. On shared devices, verify your saved copy and choose **New** before handing over the computer. Clearing browser data may erase recovery information.

### File formats

| File | Purpose |
| --- | --- |
| `JK_CAD.html` | The application itself, without a project |
| `.jkcad` | Editable project to reopen in a later session |
| `.stl`, `.3mf` | Exchange models with other applications or prepare for 3D printing |
| `.svg` | Export full-scale profiles and sections, or bring outlines into a sketch |
| `.png` | Save a 1920 × 1080 perspective image with **Save PNG** |

Drop one `.jkcad`, `.stl` or `.3mf` file onto the workspace to open it. You can save before replacing your current work, open without saving or cancel. To add geometry to an existing project, use **Import…**. STL and 3MF models that cannot be converted into editable bodies appear as pale pink references, excluded from editing and export.

## Classroom use in Japan

Japan’s Central Council for Education discusses the proposed Information and Technology subject in its [December 2026 report](https://www.mext.go.jp/b_menu/shingi/chukyo/chukyo0/toushin/1420275_00019.htm). The report describes [the proposed curriculum change](https://www.mext.go.jp/content/20261224-mxt_kyoiku01-000054339_01.pdf#page=77) and [classroom uses of 3D CAD and printing](https://www.mext.go.jp/content/20261224-mxt_kyoiku01-000054339_01.pdf#page=265).

For a short design study, move the hole in the nameplate. Compare the material left near the edge in four views. Export an STL or 3MF, print a prototype and use your observations to revise the design.

## Privacy and shared devices

JKCAD is designed for Category B, local processing, under the [educational app guidelines](https://gijyutu.com/main/app_guide) from Gijyutu.com.

- No personal name is required. JKCAD processes text, filenames and designs locally without sending them to the developer or external services.
- The browser stores recent colors and your display language. Follow school policy when saving projects. Cloud synchronization and sharing depend on your device and storage settings.
- JKCAD has no advertising, analytics or activity logging. Downloads and external links require internet access.
- Generative AI assisted development and the creation of icons and perspective backgrounds. JKCAD does not contact an AI service or evaluate student work with AI.

## Report a problem

Open a [GitHub issue](https://github.com/jkawamata/JKCAD/issues) with your JKCAD version, operating system, browser, reproduction steps, expected result and actual result. Remove personal and school information from public screenshots and files.

## Author and licenses

Developed by **Jun Kawamata**.

| Material | License |
| --- | --- |
| [Application HTML](./JK_CAD.html) from V6 onward, including offline copies | [Apache License 2.0](./LICENSES/Apache-2.0.txt) |
| Application through V5 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| HTML and PDF manuals for all versions, both READMEs and sample projects | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |

[Redistribution and attribution information](./LICENSE.md)

<details>
<summary>Developer tests</summary>

Run `node tests/regression.cjs` with Node.js, or use `tests/JKCAD-tests.command` on Mac. Open `tests/small-screen.html` in a browser and select the application HTML to check screen layouts. Running JKCAD itself requires no Node.js installation.

Individual checks can be run with `node tests/NAME.cjs`.

| Test | Coverage |
| --- | --- |
| `3mf-colors` and `stl-bodies` | Mesh colors, dimensions, volumes and separate body exports |
| `carve-split` and `section-start` | Split pieces, retained tools, work planes and draft resumption |
| `history-render` and `zero-thickness` | Restoring geometry from history and detecting zero-thickness cuts |
| `rotated-dimensions` and `rotated-drafts` | Rotation pivots, dimensions and draft placement |
| `raise-selection` | Extrusion previews and selected regions |

</details>

## V6 release history

### V6.29–V6.32 updates

- **V6.32 · Exit and restart** — If the browser keeps the tab open, JKCAD closes the editor and offers a restart button.
- **V6.31 · Device fonts** — Choose **Text → Add device fonts** and allow access if prompted. Open the font menu and choose a family under **Device fonts**. Browsers without font listing support check a shortlist of common fonts. The six standard choices remain available even if you decline access.
- **V6.30 · View controls while moving a body** — Between drags, use the view cube to change the viewing angle without losing your selection or offsets. Zoom with +/−, the mouse wheel or a pinch. Pan with a right-button drag or a two-finger drag.
- **V6.29 · Fillet radius** — Each session starts at 1 mm. JKCAD reuses the last confirmed radius until you reopen the app.

### V6.09–V6.28 interaction updates

- Full screen moved above Files. JKCAD offers to save changes on exit and to reopen in full screen when applicable.
- Sketches gained Confirm and Cancel controls, a touch and pen keypad, and smoother freehand endpoint snapping. Regions enclosed by strokes and shapes now appear even in sketches containing text.
- Cycle ground visibility and dimension detail with one button each. Press the wireframe button again to toggle hidden lines.

### Logo and official website in V6.07–V6.08

- **V6.08**　The English logo now reads “For STEAM Education”.
- **V6.07**　Click the JKCAD logo, then choose **Official website** to open the site in your display language.

### Work planes in V6.03–V6.06

| Version | Work plane controls |
| --- | --- |
| V6.03 | Offset a parallel plane from a selected face |
| V6.04 | Adjust the offset using the on-screen dimension |
| V6.05 | Cut through multiple visible bodies while protecting hidden ones |
| V6.06 | Close the work plane automatically after modeling or sketching |

### Changes in V6.02

- **Language** — JKCAD selects English or Japanese from your browser preferences. You can also switch languages manually, even offline.
- **Licensing** — Apache License 2.0 applies only to the application HTML from V6 onward. The application through V5, manuals, READMEs and sample projects remain under CC BY 4.0. [Check which license applies](./LICENSE.md)

<details>
<summary>Earlier releases through V5.88</summary>

V5 added improvements to section cuts, duplicate-name warnings, navigation during fillets and chamfers, full-screen controls, sweep profile selection and vertex finishing. The [Japanese README](./README.md#history-v5) preserves the detailed historical notes.

</details>
