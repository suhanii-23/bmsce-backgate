# BMSCE Back Gate in 3D

A walkable street around the back gate of BMS College of Engineering, Bengaluru.

Run it: `python3 -m http.server 8123` in this folder, then open http://localhost:8123 (opening index.html directly will not work).

| File | What it holds |
|---|---|
| `js/layout.js` | Roads, kerbs, place names and jump spots, in metres from the gate (x east, z south) |
| `js/buildings.js` | Every named shop and hostel: signs, colours, furniture |
| `js/neighbours.js` | Yellow house, SVC Bank, fronts around MK Dosa, NCP Tower, S.L.V Bakery corner, Lakshmi Prints, Panchamukhi Dairy, Classic corner, TeaDay, Santhosh Condiments, Neighbourhood Deli |
| `js/bsk.js` | Pink house beside Neighbourhood Deli: BSK Dum Biryani, dry cleaner's hatch, painted steps |
| `js/thirdcross.js` | The 3rd Cross crossing: back of TeaDay, the small shop beside it, the green house, Kumar Hotel, the temple |
| `js/ahead.js` | Past Toast Masters: the junction, both side roads, 2nd Cross Road up to Chats Point |
| `js/corner.js` | The corner with Bull Temple Road: big tree, Harish Fruits, the flats, Kamat Bugle Rock, the flagpole |
| `js/writings.js` | Painted quote and street board on K.P. Poornachandra Tejaswi Road, Classic's boards, Quality's shutters, 2nd Cross post |
| `js/land.js` | Height of the ground: a 5 m climb between x 107 and 147, followed by everything built or moving there |
| `js/hostels.js` | NGH-1, the boys' hostel, Apna Dhaba |
| `js/mountjoy.js` | Mount Joy Road behind Just Bake: shop fronts, painted hostel wall, crossing signs, Richitha Foot Wear |
| `js/cars.js` | Rounded car bodies, windows, lamps, seats |
| `js/vehicles.js` | All vehicle models, wheels, number plates, ground shade |
| `js/film.js` | Contact shadows, colour and grain (Full detail only) |
| `js/hostel.js` | What shows through the closed back gate: hostel blocks, lawn, start of the drive |
| `js/outfit.js` | The player's crop top, cargos, Sambas, ponytail and hoops |
| `js/moves.js` | Jumping and waving |
| `js/lod.js` | Detail levels, and drawing only what is in view |
| `js/shack.js` | The blue tarpaulin shack and street cabinets beside the momo stall |
| `js/bougainvillea.js` | The pink trees at the back gate and their falling petals |
| `js/people.js` | The people, and `Walker`, the woman you control |
| `js/street.js` | Ground, railings, gates, poles, barricades |
| `js/world.js` | Where everything stands: trees, parked bikes, edges of the walk |
| `js/life.js` | Traffic and people |
| `js/sky.js` | Morning, afternoon, evening and night light |

## Look
The gate, railings, hostels, trees and daylight follow Google Street View of 1st Cross Rd (January 2026), used only to look at: no Google images are in this project. What shows of the hostels behind the gate follows a public 360 photo of the inner road (March 2018), looked at in the same way.

## Guesses to replace with photos
The height of the climb past Toast Masters (judged by eye), the distance to the fruit corner (shortened on purpose), the background blocks along Bull Temple Road, the hidden end of the red-wall quote, what stands behind the closed back gate after 2018, the momo stall, what is under the blue tarpaulins next to it, everything behind the NGH-1 gate and the boys' hostel yard that the street photos do not show, the back and sides of Sagar Xerox and the white house beside it, the wording of the Kannada quote on the Mount Joy Road wall and the upper floors there, the 2nd Cross side of the Classic corner past its first shop windows, the upper floors above S.L.V Bakery, the houses on 3rd Cross beyond the photos, both side roads at the Toast Masters junction past their first houses, the buildings past Chats Point, all menus and interiors, building heights, and the ground, which is flat here.

## Credits
Map: © OpenStreetMap contributors (ODbL). Textures, sky, leaves: Poly Haven (CC0). People: Microsoft Rocketbox (MIT). Main walk: Stride by jakey, Motion Lab by blendi (MIT). Sounds: Freesound (CC0). Licence texts are in `assets/licences`.
The prepared asset files come from https://github.com/vedantsomwanshi2712-stack/sda-market-3d. That repository has no licence for its own code or vehicle models, so none of those are used here; the code and vehicles in this folder were written new.
